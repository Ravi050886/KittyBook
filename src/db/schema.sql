-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Automated updated_at function
create or replace function update_modified_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

-- 1. ORGANISERS TABLE
create table public.organisers (
    id uuid references auth.users on delete cascade primary key,
    name text not null,
    phone text not null unique,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create trigger update_organisers_modtime
before update on public.organisers
for each row execute function update_modified_column();

-- 2. GROUPS TABLE
create table public.groups (
    id uuid default gen_random_uuid() primary key,
    organiser_id uuid references public.organisers(id) on delete cascade not null,
    name text not null,
    monthly_amount numeric(12, 2) not null check (monthly_amount > 0),
    duration integer not null check (duration > 0),
    commission_rate numeric(5, 2) not null default 5.00 check (commission_rate >= 0 and commission_rate <= 100),
    status text not null default 'active' check (status in ('active', 'completed', 'archived')),
    start_date date not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone
);

create trigger update_groups_modtime
before update on public.groups
for each row execute function update_modified_column();

-- 3. MEMBERS TABLE (global to organiser, not per-group)
create table public.members (
    id uuid default gen_random_uuid() primary key,
    organiser_id uuid references public.organisers(id) on delete cascade not null,
    name text not null,
    phone text,
    share_token uuid default gen_random_uuid() unique not null,
    active boolean default true not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone
);

create trigger update_members_modtime
before update on public.members
for each row execute function update_modified_column();

-- 4. GROUP MEMBERS (join table — one row per slot, same member can have multiple slots)
--    slot_number: 1 for first chit, 2 for second chit held by same member in same group
create table public.group_members (
    id uuid default gen_random_uuid() primary key,
    group_id uuid references public.groups(id) on delete cascade not null,
    member_id uuid references public.members(id) on delete cascade not null,
    slot_number integer not null default 1 check (slot_number > 0),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone,

    constraint unique_group_member_slot unique(group_id, member_id, slot_number)
);

create trigger update_group_members_modtime
before update on public.group_members
for each row execute function update_modified_column();

-- 5. GROUP CYCLES TABLE
--    Stores auction results per cycle. Computed values (dividend_per_member, net_contribution)
--    are stored at record time to provide an immutable audit trail of what each member was told to pay.
create table public.group_cycles (
    id uuid default gen_random_uuid() primary key,
    group_id uuid references public.groups(id) on delete cascade not null,
    cycle_number integer not null check (cycle_number > 0),
    auction_date date not null,
    winning_member_id uuid references public.members(id) on delete set null,
    winning_bid_discount numeric(12, 2) not null check (winning_bid_discount >= 0),
    organiser_commission numeric(12, 2) not null check (organiser_commission >= 0),
    dividend_per_member numeric(12, 2) not null default 0 check (dividend_per_member >= 0),
    net_contribution numeric(12, 2) not null default 0 check (net_contribution >= 0),
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone,

    constraint unique_group_cycle_number unique(group_id, cycle_number)
);

create trigger update_group_cycles_modtime
before update on public.group_cycles
for each row execute function update_modified_column();

-- 6. CYCLE PAYMENTS TABLE
--    Tracks payment per slot (group_members row) per cycle.
--    Using group_member_id (not member_id) so a member with 2 slots has 2 payment records per cycle.
create table public.cycle_payments (
    id uuid default gen_random_uuid() primary key,
    group_id uuid references public.groups(id) on delete cascade not null,
    cycle_number integer not null check (cycle_number > 0),
    group_member_id uuid references public.group_members(id) on delete cascade not null,
    amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
    status text not null default 'pending' check (status in ('pending', 'paid')),
    payment_date date,
    payment_mode text check (payment_mode in ('upi', 'cash', 'bank_transfer', 'other')),
    notes text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone,

    constraint unique_cycle_slot_payment unique(group_id, cycle_number, group_member_id)
);

create trigger update_cycle_payments_modtime
before update on public.cycle_payments
for each row execute function update_modified_column();

-- ==========================================
-- INDEXES
-- ==========================================
create index idx_groups_organiser_active on public.groups(organiser_id) where (deleted_at is null);
create index idx_members_organiser_active on public.members(organiser_id) where (deleted_at is null);
create index idx_group_members_group_active on public.group_members(group_id) where (deleted_at is null);
create index idx_group_cycles_group_active on public.group_cycles(group_id) where (deleted_at is null);
create index idx_cycle_payments_group_active on public.cycle_payments(group_id) where (deleted_at is null);
create index idx_cycle_payments_group_member on public.cycle_payments(group_member_id) where (deleted_at is null);

-- ==========================================
-- ROW LEVEL SECURITY
-- ==========================================

alter table public.organisers enable row level security;
create policy "Organisers can view their own profile" on public.organisers for select using (auth.uid() = id);
create policy "Organisers can insert their own profile" on public.organisers for insert with check (auth.uid() = id);
create policy "Organisers can update their own profile" on public.organisers for update using (auth.uid() = id);

alter table public.groups enable row level security;
create policy "Organisers can select their groups" on public.groups for select using (auth.uid() = organiser_id);
create policy "Organisers can insert groups" on public.groups for insert with check (auth.uid() = organiser_id);
create policy "Organisers can update their groups" on public.groups for update using (auth.uid() = organiser_id and deleted_at is null) with check (auth.uid() = organiser_id);
create policy "Organisers can delete their groups" on public.groups for delete using (auth.uid() = organiser_id);

alter table public.members enable row level security;
create policy "Organisers can select their members" on public.members for select using (auth.uid() = organiser_id);
create policy "Organisers can insert members" on public.members for insert with check (auth.uid() = organiser_id);
create policy "Organisers can update their members" on public.members for update using (auth.uid() = organiser_id and deleted_at is null) with check (auth.uid() = organiser_id);
create policy "Organisers can delete their members" on public.members for delete using (auth.uid() = organiser_id);

alter table public.group_members enable row level security;
create policy "Organisers can select their group slots" on public.group_members for select
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()) and deleted_at is null);
create policy "Organisers can insert group slots" on public.group_members for insert
with check (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));
create policy "Organisers can update group slots" on public.group_members for update
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()) and deleted_at is null)
with check (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));
create policy "Organisers can delete group slots" on public.group_members for delete
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));

alter table public.group_cycles enable row level security;
create policy "Organisers can select their cycles" on public.group_cycles for select
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()) and deleted_at is null);
create policy "Organisers can insert cycles" on public.group_cycles for insert
with check (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));
create policy "Organisers can update their cycles" on public.group_cycles for update
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()) and deleted_at is null)
with check (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));
create policy "Organisers can delete their cycles" on public.group_cycles for delete
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()));

alter table public.cycle_payments enable row level security;
create policy "Organisers can manage payments in their groups" on public.cycle_payments for all
using (exists (select 1 from public.groups where id = group_id and organiser_id = auth.uid()) and deleted_at is null);

-- ==========================================
-- AUTH TRIGGER — create organiser profile on signup
-- ==========================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.organisers (id, name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Organiser'),
    coalesce(new.raw_user_meta_data->>'phone', '')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- MEMBER PASSBOOK RPC
-- Returns a read-only passbook payload for a member via their share_token.
-- Payments are joined through group_members so multi-slot is handled correctly.
-- ==========================================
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
