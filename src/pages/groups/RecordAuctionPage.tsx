import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useGetGroup } from '../../hooks/useGroups';
import { useGetGroupMembers } from '../../hooks/useMembers';
import { useGetGroupCycles, useRecordAuction, useDeleteAuction } from '../../hooks/useCycles';
import { ChevronLeft, AlertCircle, Calendar, Percent, Landmark } from 'lucide-react';

const auctionSchema = z.object({
  auction_date: z.string().nonempty('Auction date is required'),
  winning_member_id: z.string().nonempty('Winning member is required'),
  winning_bid_discount: z.coerce.number().min(0, 'Discount cannot be negative'),
  organiser_commission: z.coerce.number().min(0, 'Commission cannot be negative'),
});

type AuctionFormValues = z.infer<typeof auctionSchema>;

export const RecordAuctionPage: React.FC = () => {
  const { id: groupId, cycleNumber: cycleNumStr } = useParams<{ id: string; cycleNumber: string }>();
  const cycleNumber = parseInt(cycleNumStr || '1', 10);
  const navigate = useNavigate();

  const { data: group, isLoading: isGroupLoading } = useGetGroup(groupId);
  const { data: slots, isLoading: isMembersLoading } = useGetGroupMembers(groupId);
  const { data: cycles, isLoading: isCyclesLoading } = useGetGroupCycles(groupId);

  const recordAuctionMutation = useRecordAuction();
  const deleteAuctionMutation = useDeleteAuction();

  const existingCycle = cycles?.find((c) => c.cycle_number === cycleNumber);
  const isEditMode = !!existingCycle;

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<AuctionFormValues>({
    resolver: zodResolver(auctionSchema) as any,
    defaultValues: {
      auction_date: new Date().toISOString().split('T')[0],
      winning_member_id: '',
      winning_bid_discount: 0,
      organiser_commission: 0,
    },
  });

  const watchedDiscount = watch('winning_bid_discount') || 0;
  const watchedCommission = watch('organiser_commission') || 0;

  // Total slots count (including multi-slot members) determines pool size
  const slotsCount = slots?.length || group?.duration || 1;
  const monthlyAmount = group?.monthly_amount || 0;
  const totalPoolValue = monthlyAmount * slotsCount;

  // Pre-fill commission from group's commission_rate when creating a new auction
  useEffect(() => {
    if (group && !isEditMode && totalPoolValue > 0) {
      const defaultCommission = Math.round(totalPoolValue * (group.commission_rate / 100));
      setValue('organiser_commission', defaultCommission);
    }
  }, [group, slotsCount, totalPoolValue, isEditMode, setValue]);

  useEffect(() => {
    if (existingCycle) {
      reset({
        auction_date: existingCycle.auction_date,
        winning_member_id: existingCycle.winning_member_id || '',
        winning_bid_discount: existingCycle.winning_bid_discount,
        organiser_commission: existingCycle.organiser_commission,
      });
    }
  }, [existingCycle, reset]);

  // Computed values (shown live and stored on save)
  const dividendPool = Math.max(0, watchedDiscount - watchedCommission);
  const dividendPerMember = Math.round(dividendPool / slotsCount);
  const netContribution = Math.max(0, monthlyAmount - dividendPerMember);
  const netPrizeMoney = Math.max(0, totalPoolValue - watchedDiscount);

  // Track which members have already won in other cycles (for dropdown hint)
  const wonCyclesMap = new Map<string, number>();
  cycles?.forEach((c) => {
    if (c.cycle_number !== cycleNumber && c.winning_member_id) {
      wonCyclesMap.set(c.winning_member_id, c.cycle_number);
    }
  });

  // Unique members for winner dropdown (deduplicated — a member can only be selected once per cycle)
  const uniqueMembers = slots
    ? Array.from(new Map(slots.map((s) => [s.member_id, s])).values())
    : [];

  const handleReset = async () => {
    if (!existingCycle || !groupId) return;
    if (confirm('Reset this cycle? The recorded auction will be deleted and set back to pending.')) {
      try {
        await deleteAuctionMutation.mutateAsync({ id: existingCycle.id, groupId });
        navigate(`/groups/${groupId}`);
      } catch (err) {
        console.error('Failed to reset auction:', err);
      }
    }
  };

  const onSubmit = async (data: AuctionFormValues) => {
    if (!groupId) return;
    try {
      await recordAuctionMutation.mutateAsync({
        group_id: groupId,
        cycle_number: cycleNumber,
        auction_date: data.auction_date,
        winning_member_id: data.winning_member_id,
        winning_bid_discount: data.winning_bid_discount,
        organiser_commission: data.organiser_commission,
        dividend_per_member: dividendPerMember,
        net_contribution: netContribution,
      });
      navigate(`/groups/${groupId}`);
    } catch (err) {
      console.error('Failed to record auction:', err);
    }
  };

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const isLoading = isGroupLoading || isMembersLoading || isCyclesLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-9 h-9 border-3 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-xs font-medium">Loading auction details...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/groups/${groupId}`)}
            className="p-1 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition touch-target"
          >
            <ChevronLeft size={22} />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">
              {isEditMode ? 'Edit Auction' : 'Record Auction'}
            </h2>
            <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
              {group?.name} • Month {cycleNumber} of {group?.duration}
            </p>
          </div>
        </div>

        {isEditMode && (
          <button
            onClick={handleReset}
            disabled={deleteAuctionMutation.isPending}
            className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-100 px-3 py-1.5 rounded-xl transition touch-target flex items-center gap-1"
          >
            {deleteAuctionMutation.isPending ? (
              <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Landmark size={13} />
                <span>Reset Cycle</span>
              </>
            )}
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">

          {/* Winner selection */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Winning Member
            </label>
            <select
              className={`block w-full px-4 py-3 border rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target bg-white ${
                errors.winning_member_id ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
              }`}
              {...register('winning_member_id')}
            >
              <option value="">Select the winner...</option>
              {uniqueMembers.map((m) => {
                const wonCycleNum = wonCyclesMap.get(m.member_id);
                return (
                  <option key={m.member_id} value={m.member_id}>
                    {m.name}{m.phone ? ` (${m.phone})` : ''}{wonCycleNum ? ` [Won Month ${wonCycleNum}]` : ''}
                  </option>
                );
              })}
            </select>
            {errors.winning_member_id && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.winning_member_id.message}
              </p>
            )}
          </div>

          {/* Date & Discount */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Calendar size={13} />
                <span>Auction Date</span>
              </label>
              <input
                type="date"
                className={`block w-full px-4 py-3 border rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target bg-white ${
                  errors.auction_date ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
                }`}
                {...register('auction_date')}
              />
              {errors.auction_date && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} /> {errors.auction_date.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Landmark size={13} />
                <span>Winning Bid (Discount)</span>
              </label>
              <input
                type="number"
                placeholder="e.g. 10000"
                className={`block w-full px-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                  errors.winning_bid_discount ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
                }`}
                {...register('winning_bid_discount')}
              />
              {errors.winning_bid_discount && (
                <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} /> {errors.winning_bid_discount.message}
                </p>
              )}
            </div>
          </div>

          {/* Commission */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Percent size={13} />
              <span>Organiser Commission</span>
            </label>
            <input
              type="number"
              placeholder="e.g. 2500"
              className={`block w-full px-4 py-3 border rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target ${
                errors.organiser_commission ? 'border-red-300 ring-2 ring-red-50' : 'border-slate-200'
              }`}
              {...register('organiser_commission')}
            />
            {errors.organiser_commission && (
              <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={12} /> {errors.organiser_commission.message}
              </p>
            )}
            {group && (
              <p className="text-[10px] text-slate-400 mt-1 font-semibold">
                Default based on {group.commission_rate}% group rate: {formatINR(Math.round(totalPoolValue * group.commission_rate / 100))}
              </p>
            )}
          </div>
        </div>

        {/* Live Calculation Preview */}
        <div className="bg-brand-indigo text-white rounded-3xl p-5 shadow-lg space-y-4">
          <h3 className="text-xs font-bold text-brand-gold uppercase tracking-wider flex items-center gap-1.5 border-b border-white/10 pb-2">
            <Landmark size={14} />
            <span>Cycle Calculations Preview</span>
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] text-indigo-200 font-bold uppercase tracking-wider block">Total Pool</span>
              <span className="text-lg font-black block leading-none">{formatINR(totalPoolValue)}</span>
              <span className="text-[9px] text-indigo-200 block font-medium">({slotsCount} slots × {formatINR(monthlyAmount)})</span>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-indigo-200 font-bold uppercase tracking-wider block">Winner Prize Money</span>
              <span className="text-lg font-black text-brand-gold-light block leading-none">{formatINR(netPrizeMoney)}</span>
              <span className="text-[9px] text-indigo-200 block font-medium">(Pool − Discount)</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
            <div className="flex flex-col">
              <span className="text-[9px] text-indigo-200 font-semibold uppercase">Dividend Pool</span>
              <span className="font-bold text-sm mt-0.5">{formatINR(dividendPool)}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] text-indigo-200 font-semibold uppercase">Per Slot</span>
              <span className="font-bold text-sm mt-0.5">{formatINR(dividendPerMember)}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] text-indigo-200 font-semibold uppercase">Net Due</span>
              <span className="font-bold text-sm mt-0.5 text-green-300">{formatINR(netContribution)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate(`/groups/${groupId}`)}
            className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target text-base bg-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={recordAuctionMutation.isPending}
            className="flex-1 py-3 px-4 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target text-base flex justify-center items-center"
          >
            {recordAuctionMutation.isPending ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : isEditMode ? (
              'Save Changes'
            ) : (
              'Record Auction'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
