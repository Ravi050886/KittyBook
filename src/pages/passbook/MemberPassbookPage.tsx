import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useGetMemberPassbook } from '../../hooks/usePassbook';
import { 
  Trophy, 
  CalendarDays, 
  Users, 
  CreditCard,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  Phone,
  Bookmark
} from 'lucide-react';

export const MemberPassbookPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { data: passbook, isLoading } = useGetMemberPassbook(token);

  // Accordion state to track which groups are expanded
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

  // Format currency helper
  const formatINR = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
            Loading secure passbook...
          </p>
        </div>
      </div>
    );
  }

  if (!passbook || !passbook.member) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 max-w-md mx-auto border-x border-slate-100 shadow-xl">
        <div className="text-center bg-white rounded-3xl border border-slate-100 p-8 space-y-5 shadow-sm">
          <AlertTriangle size={54} className="mx-auto text-amber-500 animate-pulse" />
          <h3 className="text-slate-800 font-extrabold text-lg tracking-tight">Passbook Not Found</h3>
          <p className="text-slate-400 text-xs leading-relaxed max-w-[260px] mx-auto">
            The secure sharing link you used is invalid, expired, or may have been reset by your group organizer.
          </p>
          <p className="text-[10px] text-slate-300 font-medium bg-slate-50 py-2 px-3 rounded-xl border border-slate-100">
            Please ask your organizer for a fresh passbook URL.
          </p>
        </div>
      </div>
    );
  }

  const { member, groups, cycles, payments } = passbook;

  // Derivations & Calculations
  // 1. Total Saved (Paid Dues)
  const paidPayments = payments.filter(p => p.status === 'paid');
  const totalSaved = paidPayments.reduce((sum, p) => sum + Number(p.amount_paid), 0);

  // 2. Dividends Earned & 3. Pending Dues — use stored values per cycle
  let totalDividends = 0;
  let totalPendingDues = 0;

  groups.forEach(group => {
    const groupCycles = cycles.filter(c => c.group_id === group.id);

    groupCycles.forEach(cycle => {
      // Use stored values recorded at auction time
      const dividendPerMember = cycle.dividend_per_member ?? 0;
      const netContribution = cycle.net_contribution ?? group.monthly_amount;
      totalDividends += dividendPerMember;

      // A member with multiple slots may have multiple payments for this cycle
      const cyclePayments = payments.filter(
        p => p.group_id === group.id && p.cycle_number === cycle.cycle_number
      );
      const allPaid = cyclePayments.length > 0 && cyclePayments.every(p => p.status === 'paid');
      if (!allPaid) {
        // Count unpaid slots (or 1 if no payment record yet)
        const unpaidSlotCount = cyclePayments.length > 0
          ? cyclePayments.filter(p => p.status !== 'paid').length
          : 1;
        totalPendingDues += netContribution * unpaidSlotCount;
      }
    });
  });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto shadow-2xl relative border-x border-slate-100 pb-10">
      
      {/* Premium Header Banner */}
      <header className="bg-brand-indigo text-white px-5 pt-6 pb-7 rounded-b-[2.5rem] shadow-lg relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute right-0 top-0 w-24 h-24 bg-brand-gold/10 blur-2xl rounded-full"></div>
        <div className="absolute left-1/3 bottom-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full"></div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-gold flex items-center justify-center font-bold text-lg text-brand-indigo shadow-md">
              K
            </div>
            <h1 className="text-lg font-bold tracking-tight">KittyBook Passbook</h1>
          </div>
          <span className="text-[9px] bg-brand-gold/15 border border-brand-gold/30 text-brand-gold-light px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1">
            <Sparkles size={8} /> Read Only
          </span>
        </div>

        {/* Member Title Profile */}
        <div className="mt-5 space-y-1">
          <p className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">Member Savings Dashboard</p>
          <h2 className="text-2xl font-black text-white tracking-tight">{member.name}</h2>
          {member.phone && (
            <p className="text-xs text-slate-300 font-medium flex items-center gap-1.5 pt-0.5">
              <Phone size={12} className="text-slate-400" /> {member.phone}
            </p>
          )}
        </div>
      </header>

      {/* Content Area */}
      <main className="flex-1 px-4 -mt-4 space-y-4">
        
        {/* Financial Summary Cards */}
        <div className="grid grid-cols-3 gap-2">
          {/* Total Saved */}
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm text-center flex flex-col justify-between">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Total Saved</span>
            <span className="font-black text-slate-800 text-sm mt-1.5 block">{formatINR(totalSaved)}</span>
            <span className="text-[8px] text-green-600 font-bold bg-green-50 rounded-md py-0.5 mt-2 block">Active</span>
          </div>

          {/* Dividends */}
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm text-center flex flex-col justify-between">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Total Dividends</span>
            <span className="font-black text-brand-indigo text-sm mt-1.5 block">{formatINR(totalDividends)}</span>
            <span className="text-[8px] text-slate-400 font-semibold mt-2 block">Accumulated</span>
          </div>

          {/* Pending Dues */}
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm text-center flex flex-col justify-between">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Pending Dues</span>
            <span className="font-black text-red-600 text-sm mt-1.5 block">{formatINR(totalPendingDues)}</span>
            <span className={`text-[8px] font-bold py-0.5 mt-2 rounded-md block ${
              totalPendingDues > 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
            }`}>
              {totalPendingDues > 0 ? 'Due' : 'Cleared'}
            </span>
          </div>
        </div>

        {/* Section Title */}
        <div className="pt-2 px-1 flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wider">
          <span>My Savings Circles ({groups.length})</span>
          <Bookmark size={14} />
        </div>

        {/* Groups Accordion List */}
        {groups.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-slate-100 p-6">
            <Users size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-500 font-medium text-sm">No Active Groups</p>
            <p className="text-slate-400 text-xs mt-1 leading-relaxed max-w-[200px] mx-auto">
              You are not added to any chit fund groups under this organizer.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => {
              const isExpanded = expandedGroupId === group.id;
              const groupCycles = cycles.filter(c => c.group_id === group.id);

              // Local group metrics
              const groupPayments = payments.filter(p => p.group_id === group.id && p.status === 'paid');
              const groupSaved = groupPayments.reduce((sum, p) => sum + Number(p.amount_paid), 0);

              return (
                <div 
                  key={group.id}
                  className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden transition duration-200"
                >
                  {/* Accordion Trigger Header */}
                  <div 
                    onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                    className="p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/50 transition active:bg-slate-50 touch-target"
                  >
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-slate-800 text-sm truncate">{group.name}</h4>
                      <div className="flex gap-2 items-center mt-1 text-[10px] text-slate-400 font-semibold">
                        <span>Contribution: {formatINR(group.monthly_amount)}/mo</span>
                        <span>•</span>
                        <span className="text-brand-indigo">Saved: {formatINR(groupSaved)}</span>
                      </div>
                    </div>
                    <div className="p-1 text-slate-400 rounded-lg shrink-0">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </div>

                  {/* Accordion Expandable Content */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/30 p-4 space-y-4 animate-none">
                      
                      {/* Specifications Summary Card */}
                      <div className="grid grid-cols-3 gap-1 text-center bg-white rounded-xl border border-slate-100 p-2 text-xs">
                        <div className="flex flex-col items-center justify-center p-1 border-r border-slate-50">
                          <Clock size={14} className="text-slate-400 mb-0.5" />
                          <span className="text-[8px] text-slate-400 font-bold uppercase">Duration</span>
                          <span className="font-bold text-slate-700 text-xs mt-0.5">{group.duration} Mo</span>
                        </div>
                        <div className="flex flex-col items-center justify-center p-1 border-r border-slate-50">
                          <Users size={14} className="text-slate-400 mb-0.5" />
                          <span className="text-[8px] text-slate-400 font-bold uppercase">Members</span>
                          <span className="font-bold text-slate-700 text-xs mt-0.5">{group.members_count ?? group.duration}</span>
                        </div>
                        <div className="flex flex-col items-center justify-center p-1">
                          <CreditCard size={14} className="text-slate-400 mb-0.5" />
                          <span className="text-[8px] text-slate-400 font-bold uppercase">Commission</span>
                          <span className="font-bold text-slate-700 text-xs mt-0.5">{group.commission_rate ?? '—'}%</span>
                        </div>
                      </div>

                      {/* Completed Auction Ledger */}
                      <div className="space-y-3">
                        <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 pb-1">
                          Monthly Ledgers
                        </h5>

                        {groupCycles.length === 0 ? (
                          <p className="text-center py-4 text-xs text-slate-400 font-medium">
                            No monthly cycles recorded yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {groupCycles.map((cycle) => {
                              // Use stored values recorded at auction time
                              const dividendPerMember = cycle.dividend_per_member ?? 0;
                              const netContribution = cycle.net_contribution ?? group.monthly_amount;

                              // Member may have multiple slots — find their slot payments for this cycle
                              const cyclePayments = payments.filter(
                                p => p.group_id === group.id && p.cycle_number === cycle.cycle_number
                              );
                              const payment = cyclePayments[0]; // Use first slot for display
                              const isPaid = cyclePayments.length > 0 && cyclePayments.every(p => p.status === 'paid');

                              return (
                                <div 
                                  key={cycle.id}
                                  className={`bg-white rounded-xl border p-3.5 space-y-2.5 shadow-sm transition ${
                                    isPaid ? 'border-green-100 success-pulse' : 'border-red-100'
                                  }`}
                                >
                                  {/* Cycle header */}
                                  <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-bold text-slate-800">Month #{cycle.cycle_number}</span>
                                      {cycle.auction_date && (
                                        <span className="text-[9px] text-slate-400 flex items-center gap-0.5">
                                          <CalendarDays size={10} />
                                          {new Date(cycle.auction_date).toLocaleDateString('en-IN', {
                                            day: '2-digit',
                                            month: 'short'
                                          })}
                                        </span>
                                      )}
                                    </div>
                                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                      isPaid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
                                    }`}>
                                      {isPaid ? 'Paid' : 'Pending'}
                                    </span>
                                  </div>

                                  {/* Calculation tokens */}
                                  <div className="grid grid-cols-2 gap-2 bg-slate-50/50 rounded-lg p-2.5 text-xs border border-slate-100">
                                    <div>
                                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Auction Winner</span>
                                      <span className="font-bold text-slate-700 text-xs flex items-center gap-1 mt-0.5">
                                        <Trophy size={11} className="text-brand-gold shrink-0" />
                                        <span className="truncate max-w-[100px]">{cycle.winner_name || 'Winner'}</span>
                                      </span>
                                    </div>

                                    <div>
                                      <span className="text-[9px] text-slate-400 font-bold uppercase block">Dividends Earned</span>
                                      <span className="font-extrabold text-brand-indigo text-xs block mt-0.5">
                                        +{formatINR(dividendPerMember)}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Payment Details Footer */}
                                  <div className="flex justify-between items-center text-xs border-t border-slate-50 pt-2 font-semibold">
                                    <div>
                                      <span className="text-[9px] text-slate-400 font-semibold block uppercase">
                                        {isPaid ? 'Amount Paid' : 'Net Dues to Pay'}
                                      </span>
                                      <span className={`font-extrabold text-sm ${isPaid ? 'text-green-600' : 'text-red-600'}`}>
                                        {formatINR(isPaid ? Number(payment.amount_paid) : netContribution)}
                                      </span>
                                    </div>

                                    {isPaid && payment && (
                                      <div className="text-right">
                                        <span className="text-[8px] bg-slate-100 text-slate-500 uppercase px-1.5 py-0.5 rounded font-bold">
                                          {payment.payment_mode || 'other'}
                                        </span>
                                        {payment.payment_date && (
                                          <span className="block text-[8px] text-slate-400 mt-0.5">
                                            {new Date(payment.payment_date).toLocaleDateString('en-IN', {
                                              day: 'numeric',
                                              month: 'short'
                                            })}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>

                                  {isPaid && payment?.notes && (
                                    <div className="bg-slate-50 rounded-lg p-2 text-[9px] text-slate-500 leading-normal border border-slate-100 flex items-start gap-1 font-medium">
                                      <span className="font-bold text-slate-700 shrink-0">Note:</span>
                                      <span>{payment.notes}</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer copyright */}
      <footer className="text-center pt-8 pb-4 text-[9px] text-slate-300 font-medium">
        Secure Passbook Ledger • Powered by KittyBook 📚🐾
      </footer>

    </div>
  );
};
