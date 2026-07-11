import React, { useState } from 'react';
import {
  X,
  Check,
  Landmark,
  Users,
  ChevronDown,
  ChevronUp,
  Save,
  Calendar,
  TrendingUp,
  FileText,
} from 'lucide-react';
import { useGetGroupPayments, useUpdatePayment, useBulkMarkPayments } from '../../hooks/usePayments';
import type { Group, GroupCycle, GroupMemberSlot, PaymentMode } from '../../types';

interface TrackPaymentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  cycleNumber: number;
  cycle: GroupCycle;
  slots: GroupMemberSlot[];
}

export const TrackPaymentsModal: React.FC<TrackPaymentsModalProps> = ({
  isOpen,
  onClose,
  group,
  cycleNumber,
  cycle,
  slots,
}) => {
  const { data: payments = [], isLoading: isPaymentsLoading } = useGetGroupPayments(group.id);
  const updatePaymentMutation = useUpdatePayment();
  const bulkMarkPaymentsMutation = useBulkMarkPayments();

  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editDate, setEditDate] = useState<string>('');
  const [editMode, setEditMode] = useState<PaymentMode>('upi');
  const [editNotes, setEditNotes] = useState<string>('');

  if (!isOpen) return null;

  // Use stored values from the cycle record
  const netContribution = cycle.net_contribution;
  const slotsCount = slots.length;

  // Payments for this cycle, keyed by group_member_id
  const cyclePayments = payments.filter((p) => p.cycle_number === cycleNumber && !p.deleted_at);
  const paidCount = cyclePayments.filter((p) => p.status === 'paid').length;

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const handleToggleStatus = async (slotId: string) => {
    const existing = cyclePayments.find((p) => p.group_member_id === slotId);
    const isCurrentlyPaid = existing?.status === 'paid';

    try {
      await updatePaymentMutation.mutateAsync({
        group_id: group.id,
        cycle_number: cycleNumber,
        group_member_id: slotId,
        amount_paid: isCurrentlyPaid ? 0 : netContribution,
        status: isCurrentlyPaid ? 'pending' : 'paid',
        payment_date: isCurrentlyPaid ? null : new Date().toISOString().split('T')[0],
        payment_mode: isCurrentlyPaid ? null : 'upi',
        notes: existing?.notes || null,
      });
    } catch (err) {
      console.error('Failed to update payment:', err);
    }
  };

  const handleToggleExpand = (slotId: string) => {
    if (expandedSlotId === slotId) {
      setExpandedSlotId(null);
    } else {
      const existing = cyclePayments.find((p) => p.group_member_id === slotId);
      setEditAmount(existing?.amount_paid ?? netContribution);
      setEditDate(existing?.payment_date ?? new Date().toISOString().split('T')[0]);
      setEditMode(existing?.payment_mode ?? 'upi');
      setEditNotes(existing?.notes ?? '');
      setExpandedSlotId(slotId);
    }
  };

  const handleSaveDetails = async (slotId: string) => {
    try {
      await updatePaymentMutation.mutateAsync({
        group_id: group.id,
        cycle_number: cycleNumber,
        group_member_id: slotId,
        amount_paid: editAmount,
        status: editAmount > 0 ? 'paid' : 'pending',
        payment_date: editAmount > 0 ? editDate : null,
        payment_mode: editAmount > 0 ? editMode : null,
        notes: editNotes || null,
      });
      setExpandedSlotId(null);
    } catch (err) {
      console.error('Failed to save payment details:', err);
    }
  };

  const handleMarkAllPaid = async () => {
    const unpaidSlotIds = slots
      .filter((s) => !cyclePayments.some((p) => p.group_member_id === s.slot_id && p.status === 'paid'))
      .map((s) => s.slot_id);

    if (unpaidSlotIds.length === 0) return;

    try {
      await bulkMarkPaymentsMutation.mutateAsync({
        groupId: group.id,
        cycleNumber,
        slotIds: unpaidSlotIds,
        amount: netContribution,
        status: 'paid',
      });
    } catch (err) {
      console.error('Failed bulk marking payments:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center sm:items-center p-0 sm:p-4">
      <div className="bg-slate-50 w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col h-[90vh] overflow-hidden border border-slate-100 animate-slide-up">

        {/* Header */}
        <div className="bg-brand-indigo text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-1.5 leading-tight">
              <Landmark size={20} />
              <span>Track Payments</span>
            </h3>
            <p className="text-[10px] text-slate-200 mt-0.5 font-medium uppercase tracking-wide">
              {group.name} • Month {cycleNumber}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-brand-indigo-light text-slate-200 hover:text-white rounded-full transition touch-target"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-4 no-scrollbar">

          {/* Summary */}
          <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-sm grid grid-cols-2 gap-2 text-center">
            <div className="flex flex-col items-center p-2 border-r border-slate-50">
              <Users size={16} className="text-slate-400 mb-1" />
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Collected</span>
              <span className="font-extrabold text-slate-800 text-sm mt-1">{paidCount} / {slotsCount} Paid</span>
            </div>
            <div className="flex flex-col items-center p-2">
              <TrendingUp size={16} className="text-slate-400 mb-1" />
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Net Due / Slot</span>
              <span className="font-extrabold text-brand-indigo text-sm mt-1">{formatINR(netContribution)}</span>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex justify-between items-center px-1">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Members Ledger</h4>
            {paidCount < slotsCount && (
              <button
                onClick={handleMarkAllPaid}
                disabled={bulkMarkPaymentsMutation.isPending}
                className="text-xs font-bold text-brand-indigo hover:text-brand-indigo-light transition touch-target"
              >
                {bulkMarkPaymentsMutation.isPending ? 'Processing...' : 'Mark All Paid'}
              </button>
            )}
          </div>

          {/* Slots List */}
          {isPaymentsLoading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <div className="w-8 h-8 border-2 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-slate-400 font-semibold">Loading ledger...</p>
            </div>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => {
                const payment = cyclePayments.find((p) => p.group_member_id === slot.slot_id);
                const isPaid = payment?.status === 'paid';
                const isExpanded = expandedSlotId === slot.slot_id;

                return (
                  <div
                    key={slot.slot_id}
                    className={`bg-white rounded-2xl border transition duration-200 overflow-hidden shadow-sm ${
                      isPaid ? 'border-green-100 bg-green-50/5' : 'border-slate-150'
                    }`}
                  >
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          onClick={() => handleToggleStatus(slot.slot_id)}
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center transition active:scale-90 touch-target shrink-0 ${
                            isPaid
                              ? 'bg-green-500 border-green-500 text-white shadow-sm'
                              : 'border-slate-300 hover:border-brand-indigo bg-slate-50'
                          }`}
                        >
                          {isPaid && <Check size={14} strokeWidth={3} />}
                        </button>

                        <div className="min-w-0">
                          <span className={`block text-sm font-bold text-slate-800 truncate ${isPaid ? 'line-through text-slate-400 font-semibold' : ''}`}>
                            {slot.name}
                            {slot.slot_number > 1 && (
                              <span className="ml-1.5 text-[9px] bg-amber-50 text-amber-600 border border-amber-200 px-1 py-0.5 rounded-full font-bold">
                                S{slot.slot_number}
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5">
                            {payment && payment.amount_paid !== netContribution ? (
                              <span className="text-amber-600 font-bold">Paid: {formatINR(payment.amount_paid)}</span>
                            ) : (
                              <span>Due: {formatINR(netContribution)}</span>
                            )}
                            {payment?.payment_mode && (
                              <span className="uppercase text-[8px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded font-bold">
                                {payment.payment_mode}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleToggleExpand(slot.slot_id)}
                        className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition touch-target"
                      >
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1 border-t border-slate-50 bg-slate-50/50 space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Amount Paid (₹)</label>
                            <input
                              type="number"
                              className="block w-full px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition"
                              value={editAmount}
                              onChange={(e) => setEditAmount(Number(e.target.value))}
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-0.5">
                              <Calendar size={10} /> Date
                            </label>
                            <input
                              type="date"
                              className="block w-full px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition"
                              value={editDate}
                              onChange={(e) => setEditDate(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div className="col-span-1">
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Mode</label>
                            <select
                              className="block w-full px-2 py-2 border border-slate-200 bg-white rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition"
                              value={editMode}
                              onChange={(e) => setEditMode(e.target.value as PaymentMode)}
                            >
                              <option value="upi">UPI</option>
                              <option value="cash">Cash</option>
                              <option value="bank_transfer">Bank</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                          <div className="col-span-2">
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-0.5">
                              <FileText size={10} /> Notes
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Paid via GPay..."
                              className="block w-full px-3 py-2 border border-slate-200 bg-white rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition"
                              value={editNotes}
                              onChange={(e) => setEditNotes(e.target.value)}
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => handleSaveDetails(slot.slot_id)}
                          disabled={updatePaymentMutation.isPending}
                          className="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow transition active:scale-98 disabled:opacity-50"
                        >
                          <Save size={12} />
                          <span>Save Payment Details</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
