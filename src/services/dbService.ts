import { supabase } from '../config/supabaseClient';
import type {
  Group,
  Member,
  GroupMemberSlot,
  DashboardMetrics,
  ActivityLog,
  GroupCycle,
  CyclePayment,
  PaymentStatus,
  PassbookData,
} from '../types';


class SupabaseDbService {
  // ==========================================
  // GROUPS
  // ==========================================

  async getGroups(): Promise<Group[]> {
    const { data, error } = await supabase
      .from('groups')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async getGroup(id: string): Promise<Group | null> {
    const { data, error } = await supabase
      .from('groups')
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data;
  }

  async createGroup(
    group: Omit<Group, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>
  ): Promise<Group> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) throw new Error('No active session.');

    const { data, error } = await supabase
      .from('groups')
      .insert({ ...group, organiser_id: session.session.user.id })
      .select()
      .single();

    if (error) throw new Error(error.message);
    await this.logActivity(`Group "${group.name}" was created.`);
    return data;
  }

  async updateGroup(
    id: string,
    group: Partial<Omit<Group, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>>
  ): Promise<Group> {
    const { data, error } = await supabase
      .from('groups')
      .update(group)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    await this.logActivity(`Group "${data.name}" details updated.`);
    return data;
  }

  async deleteGroup(id: string): Promise<void> {
    const { data: group } = await supabase
      .from('groups')
      .select('name')
      .eq('id', id)
      .single();

    const { error } = await supabase
      .from('groups')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);

    const { error: gmError } = await supabase
      .from('group_members')
      .update({ deleted_at: new Date().toISOString() })
      .eq('group_id', id);

    if (gmError) throw new Error(gmError.message);

    if (group) await this.logActivity(`Group "${group.name}" was deleted.`);
  }

  // ==========================================
  // MEMBERS
  // ==========================================

  async getMembers(): Promise<Member[]> {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .is('deleted_at', null)
      .order('name', { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async createMember(
    member: Omit<Member, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>
  ): Promise<Member> {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) throw new Error('No active session.');

    const { data, error } = await supabase
      .from('members')
      .insert({ ...member, organiser_id: session.session.user.id })
      .select()
      .single();

    if (error) throw new Error(error.message);
    await this.logActivity(`Member "${member.name}" was created.`);
    return data;
  }

  async updateMember(
    id: string,
    member: Partial<Omit<Member, 'id' | 'organiser_id' | 'created_at' | 'updated_at' | 'deleted_at'>>
  ): Promise<Member> {
    const { data, error } = await supabase
      .from('members')
      .update(member)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    await this.logActivity(`Member "${data.name}" profile was updated.`);
    return data;
  }

  async deleteMember(id: string): Promise<void> {
    const { data: member } = await supabase
      .from('members')
      .select('name')
      .eq('id', id)
      .single();

    const { error } = await supabase
      .from('members')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);

    const { error: gmError } = await supabase
      .from('group_members')
      .update({ deleted_at: new Date().toISOString() })
      .eq('member_id', id);

    if (gmError) throw new Error(gmError.message);

    if (member) await this.logActivity(`Member "${member.name}" was deleted.`);
  }

  // ==========================================
  // GROUP MEMBERS (SLOTS)
  // ==========================================

  // Returns all active slots in a group, including multiple slots for the same member.
  async getGroupMembers(groupId: string): Promise<GroupMemberSlot[]> {
    const { data, error } = await supabase
      .from('group_members')
      .select(`
        id,
        group_id,
        member_id,
        slot_number,
        members!inner (
          id,
          name,
          phone,
          active,
          share_token,
          deleted_at
        )
      `)
      .eq('group_id', groupId)
      .is('deleted_at', null)
      .is('members.deleted_at', null)
      .order('slot_number', { ascending: true });

    if (error) throw new Error(error.message);

    return (data || []).map((row: any): GroupMemberSlot => ({
      slot_id: row.id,
      slot_number: row.slot_number,
      group_id: row.group_id,
      member_id: row.members.id,
      name: row.members.name,
      phone: row.members.phone,
      share_token: row.members.share_token,
      active: row.members.active,
    }));
  }

  // Adds a new slot for a member in a group.
  // Finds the next available slot_number for that member in that group.
  async addMemberToGroup(groupId: string, memberId: string): Promise<void> {
    // Find the highest existing slot_number for this member in this group (including soft-deleted)
    const { data: existing } = await supabase
      .from('group_members')
      .select('slot_number')
      .eq('group_id', groupId)
      .eq('member_id', memberId)
      .order('slot_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextSlot = existing ? existing.slot_number + 1 : 1;

    const { error } = await supabase
      .from('group_members')
      .insert({ group_id: groupId, member_id: memberId, slot_number: nextSlot });

    if (error) throw new Error(error.message);

    const { data: member } = await supabase.from('members').select('name').eq('id', memberId).single();
    const { data: group } = await supabase.from('groups').select('name').eq('id', groupId).single();
    if (member && group) {
      const slotLabel = nextSlot > 1 ? ` (Slot ${nextSlot})` : '';
      await this.logActivity(`Member "${member.name}"${slotLabel} added to group "${group.name}".`);
    }
  }

  // Removes a specific slot by its group_members row id.
  async removeSlotFromGroup(slotId: string): Promise<void> {
    const { data: slot } = await supabase
      .from('group_members')
      .select('group_id, member_id, slot_number')
      .eq('id', slotId)
      .single();

    const { error } = await supabase
      .from('group_members')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', slotId);

    if (error) throw new Error(error.message);

    if (slot) {
      const { data: member } = await supabase.from('members').select('name').eq('id', slot.member_id).single();
      const { data: group } = await supabase.from('groups').select('name').eq('id', slot.group_id).single();
      if (member && group) {
        const slotLabel = slot.slot_number > 1 ? ` (Slot ${slot.slot_number})` : '';
        await this.logActivity(`Member "${member.name}"${slotLabel} removed from group "${group.name}".`);
      }
    }
  }

  // ==========================================
  // DASHBOARD & ACTIVITY
  // ==========================================

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const { data: groups, error: groupsError } = await supabase
      .from('groups')
      .select('status')
      .is('deleted_at', null);

    if (groupsError) throw new Error(groupsError.message);

    const { data: members, error: membersError } = await supabase
      .from('members')
      .select('id')
      .eq('active', true)
      .is('deleted_at', null);

    if (membersError) throw new Error(membersError.message);

    return {
      activeGroups: groups?.filter((g) => g.status === 'active').length || 0,
      completedGroups: groups?.filter((g) => g.status === 'completed').length || 0,
      totalMembers: members?.length || 0,
    };
  }

  private async logActivity(message: string): Promise<void> {
    try {
      const logsJson = localStorage.getItem('kittybook_activity_logs') || '[]';
      const logs = JSON.parse(logsJson) as ActivityLog[];
      const newLog: ActivityLog = {
        id: Math.random().toString(36).substring(2, 9),
        message,
        timestamp: new Date().toISOString(),
      };
      localStorage.setItem(
        'kittybook_activity_logs',
        JSON.stringify([newLog, ...logs].slice(0, 20))
      );
      window.dispatchEvent(new Event('kittybook_activity_updated'));
    } catch {
      // Non-critical — activity log failure should not surface to the user
    }
  }

  async getRecentActivity(): Promise<ActivityLog[]> {
    try {
      const logsJson = localStorage.getItem('kittybook_activity_logs') || '[]';
      return JSON.parse(logsJson) as ActivityLog[];
    } catch {
      return [];
    }
  }

  // ==========================================
  // CYCLES
  // ==========================================

  async getGroupCycles(groupId: string): Promise<GroupCycle[]> {
    const { data, error } = await supabase
      .from('group_cycles')
      .select(`
        *,
        winner:members (
          id,
          name,
          phone,
          active
        )
      `)
      .eq('group_id', groupId)
      .is('deleted_at', null)
      .order('cycle_number', { ascending: true });

    if (error) throw new Error(error.message);

    return (data || []).map((row: any): GroupCycle => ({
      ...row,
      winner: row.winner
        ? { id: row.winner.id, name: row.winner.name, phone: row.winner.phone, active: row.winner.active }
        : undefined,
    }));
  }

  async createOrUpdateGroupCycle(
    cycle: Omit<GroupCycle, 'id' | 'created_at' | 'updated_at' | 'deleted_at' | 'winner'>
  ): Promise<GroupCycle> {
    const { data: existing } = await supabase
      .from('group_cycles')
      .select('id')
      .eq('group_id', cycle.group_id)
      .eq('cycle_number', cycle.cycle_number)
      .maybeSingle();

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('group_cycles')
        .update({ ...cycle, deleted_at: null })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      result = data;
    } else {
      const { data, error } = await supabase
        .from('group_cycles')
        .insert(cycle)
        .select()
        .single();

      if (error) throw new Error(error.message);
      result = data;
    }

    const { data: group } = await supabase.from('groups').select('name').eq('id', cycle.group_id).maybeSingle();
    const { data: member } = cycle.winning_member_id
      ? await supabase.from('members').select('name').eq('id', cycle.winning_member_id).maybeSingle()
      : { data: null };

    await this.logActivity(
      `Recorded auction for cycle ${cycle.cycle_number} of "${group?.name || 'Group'}"${member ? ` (Winner: ${member.name})` : ''}.`
    );

    return result;
  }

  async deleteGroupCycle(id: string): Promise<void> {
    const { data: cycle } = await supabase
      .from('group_cycles')
      .select('group_id, cycle_number')
      .eq('id', id)
      .single();

    const { error } = await supabase
      .from('group_cycles')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw new Error(error.message);

    if (cycle) {
      const { data: group } = await supabase.from('groups').select('name').eq('id', cycle.group_id).maybeSingle();
      await this.logActivity(`Reset auction for cycle ${cycle.cycle_number} of group "${group?.name || 'Group'}".`);
    }
  }

  // ==========================================
  // PAYMENTS
  // ==========================================

  async getGroupPayments(groupId: string): Promise<CyclePayment[]> {
    const { data, error } = await supabase
      .from('cycle_payments')
      .select('*')
      .eq('group_id', groupId)
      .is('deleted_at', null);

    if (error) throw new Error(error.message);
    return data || [];
  }

  async updatePayment(
    payment: Omit<CyclePayment, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>
  ): Promise<CyclePayment> {
    const { data: existing } = await supabase
      .from('cycle_payments')
      .select('id')
      .eq('group_id', payment.group_id)
      .eq('cycle_number', payment.cycle_number)
      .eq('group_member_id', payment.group_member_id)
      .maybeSingle();

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('cycle_payments')
        .update({ ...payment, deleted_at: null })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(error.message);
      result = data;
    } else {
      const { data, error } = await supabase
        .from('cycle_payments')
        .insert(payment)
        .select()
        .single();

      if (error) throw new Error(error.message);
      result = data;
    }

    const { data: gm } = await supabase
      .from('group_members')
      .select('member_id, slot_number, members(name)')
      .eq('id', payment.group_member_id)
      .maybeSingle();
    const { data: group } = await supabase.from('groups').select('name').eq('id', payment.group_id).maybeSingle();
    const memberName = (gm?.members as any)?.name || 'Member';
    const slotLabel = gm && gm.slot_number > 1 ? ` (Slot ${gm.slot_number})` : '';

    await this.logActivity(
      `Payment of ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(payment.amount_paid)} recorded for ${memberName}${slotLabel} in "${group?.name || 'Group'}" (Month ${payment.cycle_number}).`
    );

    return result;
  }

  async bulkMarkPayments(
    groupId: string,
    cycleNumber: number,
    slotIds: string[],
    amount: number,
    status: PaymentStatus
  ): Promise<void> {
    const upserts = slotIds.map((groupMemberId) => ({
      group_id: groupId,
      cycle_number: cycleNumber,
      group_member_id: groupMemberId,
      amount_paid: status === 'paid' ? amount : 0,
      status,
      payment_date: status === 'paid' ? new Date().toISOString().split('T')[0] : null,
      payment_mode: status === 'paid' ? ('other' as const) : null,
      deleted_at: null,
    }));

    const { error } = await supabase
      .from('cycle_payments')
      .upsert(upserts, { onConflict: 'group_id,cycle_number,group_member_id' });

    if (error) throw new Error(error.message);

    const { data: group } = await supabase.from('groups').select('name').eq('id', groupId).maybeSingle();
    await this.logActivity(
      `Bulk marked ${slotIds.length} slots as ${status} for "${group?.name || 'Group'}" (Month ${cycleNumber}).`
    );
  }

  // ==========================================
  // PASSBOOK
  // ==========================================

  async getMemberPassbook(token: string): Promise<PassbookData | null> {
    const { data, error } = await supabase.rpc('get_member_passbook', { token });
    if (error) throw new Error(error.message);
    return data;
  }
}

export const dbService = new SupabaseDbService();
