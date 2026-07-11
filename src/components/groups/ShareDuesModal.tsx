import React, { useState, useEffect } from 'react';
import { X, Copy, Check, MessageSquare, Send, Landmark } from 'lucide-react';
import type { Group, GroupCycle, GroupMemberSlot } from '../../types';

interface ShareDuesModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: Group;
  cycle: GroupCycle;
  slots: GroupMemberSlot[];
}

export const ShareDuesModal: React.FC<ShareDuesModalProps> = ({
  isOpen,
  onClose,
  group,
  cycle,
  slots,
}) => {
  const [upiId, setUpiId] = useState(() => localStorage.getItem('kittybook_organiser_upi') || '');
  const [customNote, setCustomNote] = useState(() => localStorage.getItem('kittybook_custom_note') || '');
  const [dueDate, setDueDate] = useState('');
  const [activeTab, setActiveTab] = useState<'group' | 'individual'>('group');
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => { localStorage.setItem('kittybook_organiser_upi', upiId); }, [upiId]);
  useEffect(() => { localStorage.setItem('kittybook_custom_note', customNote); }, [customNote]);

  if (!isOpen) return null;

  // Use stored values from the cycle — no recalculation needed
  const netContribution = cycle.net_contribution;
  const dividendPerMember = cycle.dividend_per_member;
  const prizeMoney = group.monthly_amount * slots.length - cycle.winning_bid_discount;

  const formatINR = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const getGroupMessage = () =>
    `*KittyBook Update: ${group.name}* 📚\n` +
    `*Month ${cycle.cycle_number} Auction Completed*\n\n` +
    `🏆 *Winner:* ${cycle.winner?.name || 'Unknown'}\n` +
    `💰 *Prize Money:* ${formatINR(prizeMoney)}\n` +
    `✨ *Dividend Earned:* ${formatINR(dividendPerMember)} per slot\n\n` +
    `💳 *Amount Due This Month:* *${formatINR(netContribution)}*\n` +
    (dueDate ? `📅 *Due Date:* ${dueDate}\n` : '') +
    (upiId ? `📌 *Payment UPI:* ${upiId}\n` : '') +
    (customNote ? `📝 *Note:* ${customNote}\n` : '') +
    `\nGenerated via KittyBook`;

  const getIndividualMessage = (memberName: string) =>
    `Hi *${memberName}*,\n\n` +
    `Your dues for *${group.name}* (Month ${cycle.cycle_number}):\n\n` +
    `✨ *Dividend Earned:* ${formatINR(dividendPerMember)}\n` +
    `💳 *Net Amount to Pay:* *${formatINR(netContribution)}*\n\n` +
    (dueDate ? `📅 *Due Date:* ${dueDate}\n` : '') +
    (upiId ? `📌 *UPI ID:* ${upiId}\n` : '') +
    (customNote ? `📝 *Note:* ${customNote}\n` : '') +
    `\nPlease share a screenshot once paid. Thank you!`;

  const handleCopy = () => {
    navigator.clipboard.writeText(getGroupMessage()).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const triggerWhatsApp = (phone: string, message: string) => {
    const cleanPhone = phone.replace(/[^\d]/g, '');
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  // Unique members for individual tab (deduplicated — same person may have multiple slots)
  const uniqueMembers = Array.from(
    new Map(slots.map((s) => [s.member_id, s])).values()
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center sm:items-center p-0 sm:p-4">
      <div className="bg-slate-50 w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-100 animate-slide-up">

        {/* Header */}
        <div className="bg-brand-indigo text-white px-5 py-4 flex items-center justify-between shadow-md">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-1.5 leading-tight">
              <MessageSquare size={20} />
              <span>Send Dues Notification</span>
            </h3>
            <p className="text-[10px] text-slate-200 mt-0.5 font-medium uppercase tracking-wide">
              {group.name} • Month {cycle.cycle_number}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-brand-indigo-light text-slate-200 hover:text-white rounded-full transition touch-target">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-5 no-scrollbar">

          {/* Settings */}
          <div className="bg-white rounded-2xl border border-slate-150 p-4 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Landmark size={14} />
              <span>Payment Reminder Setup</span>
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">UPI ID (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. self@upi"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition bg-slate-50/50"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Due Date (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 15th July"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition bg-slate-50/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Custom Note (Optional)</label>
              <textarea
                placeholder="e.g. Please clear immediately..."
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                rows={2}
                className="block w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-indigo transition bg-slate-50/50 resize-none"
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('group')}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition ${
                activeTab === 'group' ? 'border-brand-indigo text-brand-indigo' : 'border-transparent text-slate-400'
              }`}
            >
              Group Chat Summary
            </button>
            <button
              onClick={() => setActiveTab('individual')}
              className={`flex-1 pb-2.5 text-xs font-bold border-b-2 transition ${
                activeTab === 'individual' ? 'border-brand-indigo text-brand-indigo' : 'border-transparent text-slate-400'
              }`}
            >
              Send Individual ({uniqueMembers.length})
            </button>
          </div>

          {activeTab === 'group' ? (
            <div className="space-y-3">
              <div className="bg-slate-900 text-slate-200 rounded-2xl p-4 font-mono text-[11px] leading-relaxed whitespace-pre-wrap select-all border border-slate-950 max-h-56 overflow-y-auto shadow-inner">
                {getGroupMessage()}
              </div>
              <button
                onClick={handleCopy}
                className={`w-full flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl font-bold transition text-xs shadow active:scale-98 touch-target ${
                  isCopied ? 'bg-green-600 text-white' : 'bg-brand-indigo hover:bg-brand-indigo-light text-white'
                }`}
              >
                {isCopied ? <><Check size={15} /><span>Copied!</span></> : <><Copy size={15} /><span>Copy Message</span></>}
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {uniqueMembers.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400 font-medium">No members in this group yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 bg-white border border-slate-150 rounded-2xl shadow-sm overflow-hidden max-h-64 overflow-y-auto no-scrollbar">
                  {uniqueMembers.map((member) => (
                    <div key={member.member_id} className="p-3 flex items-center justify-between hover:bg-slate-50/50 transition">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-brand-indigo flex items-center justify-center font-bold text-xs">
                          {member.name.charAt(0)}
                        </div>
                        <div>
                          <span className="block text-xs font-semibold text-slate-700 leading-tight">{member.name}</span>
                          <span className="text-[10px] text-slate-400 mt-0.5 block">Due: {formatINR(netContribution)}</span>
                        </div>
                      </div>

                      {member.phone ? (
                        <button
                          onClick={() => triggerWhatsApp(member.phone!, getIndividualMessage(member.name))}
                          className="flex items-center gap-1 bg-green-500 hover:bg-green-600 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-sm transition active:scale-95 touch-target"
                        >
                          <Send size={10} />
                          <span>WhatsApp</span>
                        </button>
                      ) : (
                        <span className="text-[9px] bg-slate-100 text-slate-400 font-semibold px-2 py-1 rounded-lg">No Phone</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
