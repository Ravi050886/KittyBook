-- ============================================================
-- KittyBook — Migration v2
-- Run this against an existing KittyBook database.
-- Safe to run on a clean install too (uses IF NOT EXISTS / IF EXISTS).
-- ============================================================

-- ============================================================
-- 1. GROUPS — add commission_rate column
-- ============================================================
alter table public.groups
  add column if not exists commission_rate numeric(5, 2) not null default 5.00
  check (commission_rate >= 0 and commission_rate <= 100);

-- Remove group_type column if it still exists (was removed from the model)
alter table public.groups drop column if exists group_type;

-- ============================================================
-- 2. MEMBERS — add share_token column
-- ============================================================
alter table public.members
  add column if not exists share_token uuid default gen_random_uuid() unique;

-- Backfill any existing rows that have a null share_token
update public.members set share_token = gen_random_uuid() where share_token is null;

-- Now enforce not null
alter table public.members alter column share_token set not null;

-- ============================================================
-- 3. GROUP MEMBERS — add slot_number, replace unique constraint
-- ============================================================
alter table public.group_members
  add column if not exists slot_number integer not null default 1;

do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'group_members'
      and constraint_name = 'check_slot_positive'
  ) then
    alter table public.group_members
      add constraint check_slot_positive check (slot_number > 0) not valid;
  end if;
end $$;

-- Drop old unique constraint that prevented multi-slot (name may vary — try both)
alter table public.group_members drop constraint if exists unique_group_member;
alter table public.group_members drop constraint if exists group_members_group_id_member_id_key;

-- Add new constraint that allows same member multiple slots
alter table public.group_members
  drop constraint if exists unique_group_member_slot;

alter table public.group_members
  add constraint unique_group_member_slot unique (group_id, member_id, slot_number);

-- ============================================================
-- 4. GROUP CYCLES — add stored computation columns
-- ============================================================
alter table public.group_cycles
  add column if not exists dividend_per_member numeric(12, 2) not null default 0;

alter table public.group_cycles
  add column if not exists net_contribution numeric(12, 2) not null default 0;

do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'group_cycles'
      and constraint_name = 'check_dividend_non_negative'
  ) then
    alter table public.group_cycles
      add constraint check_dividend_non_negative check (dividend_per_member >= 0);
  end if;

  if not exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'group_cycles'
      and constraint_name = 'check_net_contribution_non_negative'
  ) then
    alter table public.group_cycles
      add constraint check_net_contribution_non_negative check (net_contribution >= 0);
  end if;
end $$;

-- ============================================================
-- 5. CYCLE PAYMENTS — rename member_id → group_member_id
--    and change the foreign key target from members to group_members
-- ============================================================

-- Step 5a: add new column group_member_id if not already present
alter table public.cycle_payments
  add column if not exists group_member_id uuid;

-- Step 5b: if old member_id column exists, try to migrate data
--   (maps member_id → first group_members slot for that member/group/cycle)
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'cycle_payments'
      and column_name = 'member_id'
  ) then
    update public.cycle_payments cp
    set group_member_id = (
      select gm.id
      from public.group_members gm
      where gm.member_id = cp.member_id
        and gm.group_id = cp.group_id
        and gm.deleted_at is null
      order by gm.slot_number asc
      limit 1
    )
    where cp.group_member_id is null;
  end if;
end $$;

-- Step 5c: drop old foreign key on member_id if it exists
alter table public.cycle_payments drop constraint if exists cycle_payments_member_id_fkey;

-- Step 5d: drop old member_id column
alter table public.cycle_payments drop column if exists member_id;

-- Step 5e: add FK from group_member_id → group_members(id)
--   Only add if not already a FK
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints tc
    join information_schema.constraint_column_usage ccu
      on tc.constraint_name = ccu.constraint_name
    where tc.table_schema = 'public'
      and tc.table_name = 'cycle_payments'
      and tc.constraint_type = 'FOREIGN KEY'
      and ccu.column_name = 'group_member_id'
  ) then
    alter table public.cycle_payments
      add constraint cycle_payments_group_member_id_fkey
      foreign key (group_member_id) references public.group_members(id) on delete cascade;
  end if;
end $$;

-- Step 5f: make group_member_id not null now that it's populated
alter table public.cycle_payments alter column group_member_id set not null;

-- Step 5g: replace unique constraint
alter table public.cycle_payments drop constraint if exists unique_cycle_member_payment;
alter table public.cycle_payments drop constraint if exists cycle_payments_group_id_cycle_number_member_id_key;
alter table public.cycle_payments drop constraint if exists unique_cycle_slot_payment;

alter table public.cycle_payments
  add constraint unique_cycle_slot_payment unique (group_id, cycle_number, group_member_id);

-- ============================================================
-- 6. NEW INDEX — cycle_payments by group_member
-- ============================================================
create index if not exists idx_cycle_payments_group_member
  on public.cycle_payments(group_member_id)
  where (deleted_at is null);

-- ============================================================
-- 7. UPDATED PASSBOOK RPC
-- ============================================================
create or replace function public.get_member_passbook(token uuid)
returns json as $$
declare
    member_rec record;
    groups_data json;
    payments_data json;
    cycles_data json;
begin
    select * into member_rec
    from public.members
    where share_token = token and deleted_at is null;

    if not found then
        return null;
    end if;

    -- Groups this member belongs to (via any slot)
    select json_agg(json_build_object(
        'id', g.id,
        'name', g.name,
        'monthly_amount', g.monthly_amount,
        'duration', g.duration,
        'commission_rate', g.commission_rate,
        'status', g.status,
        'start_date', g.start_date,
        'members_count', (select count(*)::int from public.group_members where group_id = g.id and deleted_at is null)
    )) into groups_data
    from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.member_id = member_rec.id
      and gm.deleted_at is null
      and g.deleted_at is null;

    -- Cycles for those groups
    select json_agg(json_build_object(
        'id', gc.id,
        'group_id', gc.group_id,
        'cycle_number', gc.cycle_number,
        'auction_date', gc.auction_date,
        'winning_bid_discount', gc.winning_bid_discount,
        'organiser_commission', gc.organiser_commission,
        'dividend_per_member', gc.dividend_per_member,
        'net_contribution', gc.net_contribution,
        'winning_member_id', gc.winning_member_id,
        'winner_name', m.name
    )) into cycles_data
    from public.group_cycles gc
    left join public.members m on m.id = gc.winning_member_id
    where gc.group_id in (
        select group_id from public.group_members
        where member_id = member_rec.id and deleted_at is null
    )
    and gc.deleted_at is null;

    -- Payments via group_members slots belonging to this member
    select json_agg(json_build_object(
        'id', cp.id,
        'group_id', cp.group_id,
        'cycle_number', cp.cycle_number,
        'group_member_id', cp.group_member_id,
        'slot_number', gm.slot_number,
        'amount_paid', cp.amount_paid,
        'status', cp.status,
        'payment_date', cp.payment_date,
        'payment_mode', cp.payment_mode,
        'notes', cp.notes
    )) into payments_data
    from public.cycle_payments cp
    join public.group_members gm on gm.id = cp.group_member_id
    where gm.member_id = member_rec.id
      and cp.deleted_at is null;

    return json_build_object(
        'member', json_build_object(
            'id', member_rec.id,
            'name', member_rec.name,
            'phone', member_rec.phone
        ),
        'groups', coalesce(groups_data, '[]'::json),
        'cycles', coalesce(cycles_data, '[]'::json),
        'payments', coalesce(payments_data, '[]'::json)
    );
end;
$$ language plpgsql security definer;

-- ============================================================
-- PASSBOOK RPC — public access policy (no auth needed)
-- ============================================================
grant execute on function public.get_member_passbook(uuid) to anon, authenticated;
