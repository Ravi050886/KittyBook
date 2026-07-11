import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  useGetMembers, 
  useCreateMember, 
  useAddMemberToGroup, 
  useGetGroupMembers 
} from '../../hooks/useMembers';
import { useGetGroup } from '../../hooks/useGroups';
import { ChevronLeft, AlertCircle, Plus, Search, UserPlus, Users, Phone } from 'lucide-react';
import { normalizePhoneNumber } from '../../utils/phone';

const memberSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long').max(50),
  phone: z.string().optional().or(z.literal('')),
});

type MemberFormValues = z.infer<typeof memberSchema>;

export const MemberFormPage: React.FC = () => {
  const { id: groupId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Queries
  const { data: group } = useGetGroup(groupId);
  const { data: allMembers, isLoading: isAllMembersLoading } = useGetMembers();
  const { data: groupMembers, isLoading: isGroupMembersLoading } = useGetGroupMembers(groupId);

  // Mutations
  const createMemberMutation = useCreateMember();
  const addMemberToGroupMutation = useAddMemberToGroup();

  // Local State
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema),
  });

  // Count existing slots per member in this group (multi-slot support)
  const memberSlotCounts = new Map<string, number>();
  (groupMembers || []).forEach(slot => {
    memberSlotCounts.set(slot.member_id, (memberSlotCounts.get(slot.member_id) || 0) + 1);
  });

  // Show ALL members — same person can be added again for a 2nd slot
  const filteredAvailableMembers = (allMembers || []).filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.phone && m.phone.includes(searchQuery))
  );

  const handleLinkExisting = async (memberId: string) => {
    if (!groupId) return;
    setError(null);
    try {
      await addMemberToGroupMutation.mutateAsync({
        groupId,
        memberId
      });
    } catch (err: any) {
      setError(err.message || 'Failed to add member to group.');
    }
  };

  const onSubmit = async (data: MemberFormValues) => {
    if (!groupId) return;
    setError(null);
    try {
      const normalizedPhone = data.phone?.trim() 
        ? normalizePhoneNumber(data.phone) 
        : null;

      // 1. Create member globally
      const newMember = await createMemberMutation.mutateAsync({
        name: data.name.trim(),
        phone: normalizedPhone,
        active: true
      });

      // 2. Link member to group
      await addMemberToGroupMutation.mutateAsync({
        groupId,
        memberId: newMember.id
      });

      // 3. Reset form and return
      reset();
    } catch (err: any) {
      setError(err.message || 'Failed to create and add member.');
    }
  };

  const isSubmitting = createMemberMutation.isPending || addMemberToGroupMutation.isPending;
  const isLoading = isAllMembersLoading || isGroupMembersLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate(`/groups/${groupId}`)}
          className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition touch-target"
        >
          <ChevronLeft size={22} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Add Group Member</h2>
          <p className="text-xs text-slate-500 font-medium">
            Adding members to <strong className="text-slate-700">"{group?.name || 'Group'}"</strong>
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 flex items-start gap-2.5 text-sm animate-pulse">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Mode A: Select Existing Members */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1 flex items-center gap-1.5">
          <Users size={14} />
          <span>Select Existing Members</span>
        </h3>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-3">
          {/* Search bar inside list */}
          <div className="relative rounded-xl shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search size={14} />
            </div>
            <input
              type="text"
              placeholder="Search existing members list..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="block w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-indigo focus:border-transparent transition"
            />
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-6">
              <div className="w-5 h-5 border-2 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : filteredAvailableMembers.length === 0 ? (
            <p className="text-center py-4 text-xs text-slate-400 font-medium">
              {(allMembers || []).length === 0
                ? 'No members created yet.'
                : 'No match found.'}
            </p>
          ) : (
            <div className="max-h-48 overflow-y-auto divide-y divide-slate-50 no-scrollbar pr-1">
              {filteredAvailableMembers.map(member => {
                const existingSlots = memberSlotCounts.get(member.id) || 0;
                return (
                  <div
                    key={member.id}
                    onClick={() => !isSubmitting && handleLinkExisting(member.id)}
                    className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-2 rounded-xl transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 text-brand-indigo flex items-center justify-center font-bold text-xs">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <span className="block text-sm font-semibold text-slate-700">
                          {member.name}
                          {existingSlots > 0 && (
                            <span className="ml-1.5 text-[9px] bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded-full font-bold">
                              {existingSlots} Slot{existingSlots > 1 ? 's' : ''}
                            </span>
                          )}
                        </span>
                        {member.phone && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                            <Phone size={9} /> {member.phone}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      disabled={isSubmitting}
                      className="text-[10px] bg-brand-indigo/10 text-brand-indigo px-2.5 py-1 rounded-lg font-bold hover:bg-brand-indigo hover:text-white transition flex items-center gap-0.5"
                    >
                      <Plus size={10} /> {existingSlots > 0 ? '+Slot' : 'Add'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mode B: Create New Member Form */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1 flex items-center gap-1.5">
          <UserPlus size={14} />
          <span>Or Create New Member</span>
        </h3>

        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="e.g. Anand Sharma"
                className={`block w-full px-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                  errors.name ? 'border-red-300 ring-2 ring-red-50 focus:ring-red-500' : 'border-slate-200'
                }`}
                {...register('name')}
                disabled={isSubmitting}
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} /> {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Phone Number (Optional)
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="e.g. 9876543210"
                className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                {...register('phone')}
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center items-center py-3 px-4 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target text-base"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Create & Link'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
