import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGetGroup, useDeleteGroup } from '../../hooks/useGroups';
import { useGetGroupMembers, useRemoveSlotFromGroup } from '../../hooks/useMembers';
import { useGetGroupCycles } from '../../hooks/useCycles';
import { useGetGroupPayments } from '../../hooks/usePayments';
import { ShareDuesModal } from '../../components/groups/ShareDuesModal';
import { TrackPaymentsModal } from '../../components/groups/TrackPaymentsModal';
import {
  ChevronLeft,
  Edit,
  Trash2,
  UserPlus,
  Calendar,
  Clock,
  CreditCard,
  Users,
  AlertTriangle,
  X,
  Phone,
  UserX,
  Gavel,
  Trophy,
  CalendarDays,
  MessageSquare,
  Landmark,
  Check,
  Link as LinkIcon,
  Percent,
} from 'lucide-react';

export const GroupDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: group, isLoading: isGroupLoading } = useGetGroup(id);
  const { data: slots, isLoading: isMembersLoading } = useGetGroupMembers(id);
  const { data: cycles, isLoading: isCyclesLoading } = useGetGroupCycles(id);
  const { data: payments = [] } = useGetGroupPayments(id);

  const [activeTab, setActiveTab] = useState<'members' | 'cycles'>('members');
  const deleteGroupMutation = useDeleteGroup();
  const removeSlotMutation = useRemoveSlotFromGroup();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isRemoveSlotModalOpen, setIsRemoveSlotModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ slotId: string; name: string; slotNumber: number } | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedShareCycle, setSelectedShareCycle] = useState<any | null>(null);
  const [trackPaymentsCycleNumber, setTrackPaymentsCycleNumber] = useState<number | null>(null);
  const [copiedMemberId, setCopiedMemberId] = useState<string | null>(null);

  const handleCopyPassbookLink = (shareToken: string, memberId: string) => {
    const link = `${window.location.origin}/m/${shareToken}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedMemberId(memberId);
      setTimeout(() => setCopiedMemberId(null), 2000);
    });
  };

  const handleDeleteGroup = async () => {
    if (!id) return;
    try {
      await deleteGroupMutation.mutateAsync(id);
      setIsDeleteModalOpen(false);
      navigate('/groups');
    } catch (err) {
      console.error('Failed to delete group:', err);
    }
  };

  const handleRemoveSlot = async () => {
    if (!id || !selectedSlot) return;
    try {
      await removeSlotMutation.mutateAsync({ slotId: selectedSlot.slotId, groupId: id });
      setIsRemoveSlotModalOpen(false);
      setSelectedSlot(null);
    } catch (err) {
      console.error('Failed to remove slot:', err);
    }
  };

  if (isGroupLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-9 h-9 border-3 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs font-medium">Loading group details...</p>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <AlertTriangle size={48} className="mx-auto text-amber-500" />
        <h3 className="text-slate-700 font-bold">Group Not Found</h3>
        <p className="text-slate-400 text-xs max-w-[240px] mx-auto leading-relaxed">
          This group doesn't exist or has been deleted.
        </p>
        <button
          onClick={() => navigate('/groups')}
          className="px-4 py-2 bg-brand-indigo text-white text-xs font-bold rounded-xl shadow transition active:scale-95 touch-target inline-flex items-center gap-1"
        >
          <ChevronLeft size={14} />
          <span>Back to Groups</span>
        </button>
      </div>
    );
  }

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const slotsCount = slots?.length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/groups')}
            className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition touch-target"
          >
            <ChevronLeft size={22} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight leading-tight max-w-[200px] truncate">
              {group.name}
            </h2>
            <span className={`inline-block text-[9px] px-2 py-0.5 rounded-full font-bold uppercase mt-1 ${
              group.status === 'active'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : group.status === 'completed'
                ? 'bg-indigo-50 text-brand-indigo border border-indigo-200'
                : 'bg-slate-50 text-slate-500 border border-slate-200'
            }`}>
              {group.status}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/groups/${group.id}/edit`)}
            className="p-2.5 bg-white border border-slate-200 hover:border-brand-indigo text-slate-600 hover:text-brand-indigo rounded-xl shadow-sm transition active:scale-95 touch-target"
            title="Edit Group"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => setIsDeleteModalOpen(true)}
            className="p-2.5 bg-white border border-slate-200 hover:border-red-600 text-slate-600 hover:text-red-600 rounded-xl shadow-sm transition active:scale-95 touch-target"
            title="Delete Group"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Specs Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm grid grid-cols-4 gap-2 text-center">
        <div className="flex flex-col items-center justify-center p-2 border-r border-slate-50">
          <CreditCard size={15} className="text-slate-400 mb-1" />
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Contribution</span>
          <span className="font-extrabold text-slate-800 text-sm mt-1">{formatINR(group.monthly_amount)}</span>
        </div>
        <div className="flex flex-col items-center justify-center p-2 border-r border-slate-50">
          <Clock size={15} className="text-slate-400 mb-1" />
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Duration</span>
          <span className="font-extrabold text-slate-800 text-sm mt-1">{group.duration} Mo</span>
        </div>
        <div className="flex flex-col items-center justify-center p-2 border-r border-slate-50">
          <Users size={15} className="text-slate-400 mb-1" />
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Slots</span>
          <span className="font-extrabold text-slate-800 text-sm mt-1">{slotsCount}/{group.duration}</span>
        </div>
        <div className="flex flex-col items-center justify-center p-2">
          <Percent size={15} className="text-slate-400 mb-1" />
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Commission</span>
          <span className="font-extrabold text-slate-800 text-sm mt-1">{group.commission_rate}%</span>
        </div>

        <div className="col-span-4 border-t border-slate-50 pt-3 mt-1 flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
          <span className="flex items-center gap-1.5">
            <Calendar size={14} /> Start Date
          </span>
          <span>
            {new Date(group.start_date).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('members')}
          className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
            activeTab === 'members' ? 'border-brand-indigo text-brand-indigo' : 'border-transparent text-slate-400'
          }`}
        >
          Members / Slots ({slotsCount})
        </button>
        <button
          onClick={() => setActiveTab('cycles')}
          className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
            activeTab === 'cycles' ? 'border-brand-indigo text-brand-indigo' : 'border-transparent text-slate-400'
          }`}
        >
          Auctions ({cycles?.length || 0}/{group.duration})
        </button>
      </div>

      {activeTab === 'members' ? (
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Users size={15} />
              <span>Slots ({slotsCount}/{group.duration})</span>
            </h3>
            <button
              onClick={() => navigate(`/groups/${group.id}/members/new`)}
              className="flex items-center gap-1 text-xs font-bold text-brand-indigo hover:text-brand-indigo-light transition touch-target"
            >
              <UserPlus size={15} />
              <span>Add Slot</span>
            </button>
          </div>

          {isMembersLoading ? (
            <div className="flex items-center justify-center py-10">
              <div className="w-6 h-6 border-2 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : !slots || slots.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-2xl border border-slate-100 p-6">
              <UserX size={36} className="mx-auto text-slate-300 mb-2" />
              <p className="text-slate-500 font-medium text-sm">No slots filled yet</p>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed max-w-[200px] mx-auto">
                Add members to fill the {group.duration} slots in this group.
              </p>
              <button
                onClick={() => navigate(`/groups/${group.id}/members/new`)}
                className="mt-3.5 px-3 py-1.5 bg-brand-indigo text-white text-xs font-bold rounded-xl shadow transition active:scale-95 touch-target inline-flex items-center gap-1"
              >
                <UserPlus size={12} />
                <span>Add First Member</span>
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
              {slots.map((slot) => (
                <div key={slot.slot_id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center font-bold text-slate-600">
                      {slot.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800 text-sm">
                        {slot.name}
                        {slot.slot_number > 1 && (
                          <span className="ml-1.5 text-[9px] bg-amber-50 text-amber-600 border border-amber-200 px-1.5 py-0.5 rounded-full font-bold uppercase">
                            Slot {slot.slot_number}
                          </span>
                        )}
                      </h4>
                      {slot.phone && (
                        <span className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                          <Phone size={11} /> {slot.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    {slot.share_token && (
                      <button
                        onClick={() => handleCopyPassbookLink(slot.share_token!, slot.slot_id)}
                        className={`p-2 rounded-xl transition touch-target ${
                          copiedMemberId === slot.slot_id
                            ? 'text-green-600 bg-green-50'
                            : 'text-slate-400 hover:text-brand-indigo hover:bg-indigo-50/50'
                        }`}
                        title="Copy passbook link"
                      >
                        {copiedMemberId === slot.slot_id ? <Check size={16} /> : <LinkIcon size={16} />}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setSelectedSlot({ slotId: slot.slot_id, name: slot.name, slotNumber: slot.slot_number });
                        setIsRemoveSlotModalOpen(true);
                      }}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50/50 rounded-xl transition touch-target"
                      title="Remove slot"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Cycles Tab */
        <div className="space-y-4">
          {slots && slots.length === 0 && (
            <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 leading-relaxed font-semibold">
              Add members to this group before recording auctions — slot count determines the pool size and dividend calculations.
            </div>
          )}

          {isCyclesLoading ? (
            <div className="flex items-center justify-center py-10">
              <div className="w-6 h-6 border-2 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-3">
              {Array.from({ length: group.duration }).map((_, index) => {
                const cycleNumber = index + 1;
                const cycle = cycles?.find((c) => c.cycle_number === cycleNumber);
                const isCompleted = !!cycle;

                const cyclePaidCount = isCompleted
                  ? payments.filter((p) => p.cycle_number === cycleNumber && p.status === 'paid').length
                  : 0;

                return (
                  <div
                    key={cycleNumber}
                    className={`bg-white rounded-2xl border p-4 shadow-sm transition space-y-3 ${
                      isCompleted ? 'border-green-100 success-pulse' : 'border-slate-100'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isCompleted ? 'bg-green-50 text-green-700' : 'bg-slate-50 text-slate-500'
                        }`}>
                          #{cycleNumber}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-sm">Month {cycleNumber}</h4>
                          {isCompleted && cycle.auction_date && (
                            <span className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-0.5">
                              <CalendarDays size={10} />
                              {new Date(cycle.auction_date).toLocaleDateString('en-IN', {
                                day: '2-digit', month: 'short', year: 'numeric',
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        isCompleted
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-slate-50 text-slate-500 border border-slate-200'
                      }`}>
                        {isCompleted ? 'Completed' : 'Pending'}
                      </span>
                    </div>

                    {isCompleted ? (
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-2 gap-2 bg-slate-50/50 rounded-xl p-3 border border-slate-100">
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Winner</span>
                            <span className="font-bold text-slate-700 text-xs flex items-center gap-1 mt-0.5">
                              <Trophy size={11} className="text-brand-gold" />
                              <span className="truncate max-w-[120px]">{cycle.winner?.name || 'Unknown'}</span>
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Prize Money</span>
                            <span className="font-extrabold text-slate-800 text-xs block mt-0.5">
                              {formatINR(group.monthly_amount * slotsCount - cycle.winning_bid_discount)}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1 pt-1 text-center">
                          <div className="flex flex-col items-center p-1 bg-white border border-slate-50 rounded-lg">
                            <span className="text-[9px] text-slate-400 font-bold uppercase">Net Due</span>
                            <span className="font-extrabold text-slate-700 text-xs mt-0.5">{formatINR(cycle.net_contribution)}</span>
                          </div>
                          <div className="flex flex-col items-center p-1 bg-white border border-slate-50 rounded-lg">
                            <span className="text-[9px] text-slate-400 font-bold uppercase">Dividend</span>
                            <span className="font-extrabold text-slate-700 text-xs mt-0.5">{formatINR(cycle.dividend_per_member)}</span>
                          </div>
                          <div className="flex flex-col items-center p-1 bg-white border border-slate-50 rounded-lg">
                            <span className="text-[9px] text-slate-400 font-bold uppercase">Discount</span>
                            <span className="font-extrabold text-slate-700 text-xs mt-0.5">{formatINR(cycle.winning_bid_discount)}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 pt-1">
                          <button
                            onClick={() => setTrackPaymentsCycleNumber(cycleNumber)}
                            className="flex items-center gap-1 text-xs font-bold text-brand-indigo hover:text-brand-indigo-light bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 rounded-lg px-3 py-1.5 transition touch-target shadow-sm"
                          >
                            <Landmark size={12} />
                            <span>Payments ({cyclePaidCount}/{slotsCount})</span>
                          </button>
                          <button
                            onClick={() => { setSelectedShareCycle(cycle); setIsShareModalOpen(true); }}
                            className="flex items-center gap-1 text-xs font-bold text-green-600 hover:text-green-700 bg-green-50 hover:bg-green-100 border border-green-150 rounded-lg px-3 py-1.5 transition touch-target shadow-sm"
                          >
                            <MessageSquare size={12} />
                            <span>Send Dues</span>
                          </button>
                          <button
                            onClick={() => navigate(`/groups/${group.id}/cycles/${cycleNumber}/auction`)}
                            className="flex items-center gap-0.5 text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 border border-slate-150 rounded-lg px-2.5 py-1.5 transition touch-target shadow-sm"
                          >
                            <Edit size={12} />
                            <span>Edit</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                        <p className="text-xs text-slate-400 font-medium">Auction not recorded yet</p>
                        <button
                          onClick={() => navigate(`/groups/${group.id}/cycles/${cycleNumber}/auction`)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-brand-indigo text-white text-xs font-bold rounded-xl shadow transition active:scale-95 touch-target"
                        >
                          <Gavel size={12} />
                          <span>Record Auction</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Delete Group Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="bg-red-600 px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-bold text-lg flex items-center gap-1.5">
                <AlertTriangle size={20} />
                <span>Delete Group</span>
              </h3>
              <button onClick={() => setIsDeleteModalOpen(false)} className="p-1 text-red-200 hover:text-white rounded-full hover:bg-red-700 transition touch-target">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-800">"{group.name}"</strong>?
              </p>
              <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 leading-relaxed font-semibold">
                This soft-deletes the group. Members remain in your global directory.
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setIsDeleteModalOpen(false)} className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target">
                  Cancel
                </button>
                <button
                  onClick={handleDeleteGroup}
                  disabled={deleteGroupMutation.isPending}
                  className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center"
                >
                  {deleteGroupMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : 'Confirm Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remove Slot Modal */}
      {isRemoveSlotModalOpen && selectedSlot && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="bg-brand-indigo px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-bold text-lg">Remove Slot</h3>
              <button onClick={() => { setIsRemoveSlotModalOpen(false); setSelectedSlot(null); }} className="p-1 text-slate-200 hover:text-white rounded-full hover:bg-indigo-800 transition touch-target">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Remove <strong className="text-slate-800">"{selectedSlot.name}"</strong>
                {selectedSlot.slotNumber > 1 && ` (Slot ${selectedSlot.slotNumber})`} from this group?
              </p>
              <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs text-brand-indigo leading-relaxed font-semibold">
                Their global member profile is not deleted — only this group slot is removed.
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => { setIsRemoveSlotModalOpen(false); setSelectedSlot(null); }} className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target">
                  Cancel
                </button>
                <button
                  onClick={handleRemoveSlot}
                  disabled={removeSlotMutation.isPending}
                  className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center"
                >
                  {removeSlotMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : 'Remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isShareModalOpen && selectedShareCycle && (
        <ShareDuesModal
          isOpen={isShareModalOpen}
          onClose={() => { setIsShareModalOpen(false); setSelectedShareCycle(null); }}
          group={group}
          cycle={selectedShareCycle}
          slots={slots || []}
        />
      )}

      {trackPaymentsCycleNumber !== null && (
        <TrackPaymentsModal
          isOpen={trackPaymentsCycleNumber !== null}
          onClose={() => setTrackPaymentsCycleNumber(null)}
          group={group}
          cycleNumber={trackPaymentsCycleNumber}
          cycle={cycles!.find((c) => c.cycle_number === trackPaymentsCycleNumber)!}
          slots={slots || []}
        />
      )}
    </div>
  );
};
