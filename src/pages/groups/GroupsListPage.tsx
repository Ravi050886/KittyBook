import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useGetGroups } from '../../hooks/useGroups';
import { Plus, FolderHeart, Calendar, CreditCard, Clock, ChevronRight, Award, Archive, FolderMinus } from 'lucide-react';
import type { GroupStatus } from '../../types';

export const GroupsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Queries
  const { data: groups, isLoading } = useGetGroups();

  // Active status tab (sync with URL params if present)
  const initialTab = (searchParams.get('filter') as GroupStatus) || 'active';
  const [activeTab, setActiveTab] = useState<GroupStatus>(initialTab);

  useEffect(() => {
    const filterParam = searchParams.get('filter') as GroupStatus;
    if (filterParam && ['active', 'completed', 'archived'].includes(filterParam)) {
      setActiveTab(filterParam);
    }
  }, [searchParams]);

  const handleTabChange = (tab: GroupStatus) => {
    setActiveTab(tab);
    setSearchParams({ filter: tab });
  };

  // Filter groups locally based on selected tab status
  const filteredGroups = (groups || []).filter(g => g.status === activeTab);

  // Format currency
  const formatINR = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">My Groups</h2>
          <p className="text-sm text-slate-500">View and manage savings circles</p>
        </div>
        <button
          onClick={() => navigate('/groups/new')}
          className="flex items-center gap-1 bg-brand-indigo hover:bg-brand-indigo-light text-white text-sm font-bold px-3 py-2 rounded-xl shadow-md transition active:scale-95 touch-target"
        >
          <Plus size={16} />
          <span>New Group</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => handleTabChange('active')}
          className={`flex-1 text-center py-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'active'
              ? 'bg-white text-brand-indigo shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FolderHeart size={14} />
          <span>Active</span>
        </button>
        <button
          onClick={() => handleTabChange('completed')}
          className={`flex-1 text-center py-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'completed'
              ? 'bg-white text-green-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Award size={14} />
          <span>Completed</span>
        </button>
        <button
          onClick={() => handleTabChange('archived')}
          className={`flex-1 text-center py-2.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            activeTab === 'archived'
              ? 'bg-white text-amber-600 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Archive size={14} />
          <span>Archived</span>
        </button>
      </div>

      {/* Group List Container */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-9 h-9 border-3 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-xs font-medium">Fetching groups...</p>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 p-6">
          <FolderMinus size={48} className="mx-auto text-slate-300 mb-2" />
          <h3 className="text-slate-700 font-bold">No {activeTab} groups</h3>
          <p className="text-slate-400 text-xs mt-1 max-w-[240px] mx-auto leading-relaxed">
            Create your first chit group to start tracking collections and members.
          </p>
          {activeTab === 'active' && (
            <button
              onClick={() => navigate('/groups/new')}
              className="mt-4 px-4 py-2 bg-brand-indigo hover:bg-brand-indigo-light text-white text-xs font-bold rounded-xl shadow transition active:scale-95 touch-target inline-flex items-center gap-1"
            >
              <Plus size={14} />
              <span>Create Group</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map(group => (
            <div
              key={group.id}
              onClick={() => navigate(`/groups/${group.id}`)}
              className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm hover:border-brand-indigo transition active:scale-99 cursor-pointer relative flex justify-between items-center group touch-target"
            >
              <div className="space-y-2 flex-1">
                <div>
                  <span className="text-[9px] px-2 py-0.5 rounded-full font-bold uppercase bg-amber-50 text-brand-gold border border-amber-100">
                    Chit Fund
                  </span>
                  <h3 className="font-bold text-slate-800 text-base mt-1.5">{group.name}</h3>
                </div>

                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <CreditCard size={14} className="text-slate-400 shrink-0" />
                    <span>{formatINR(group.monthly_amount)} / mo</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={14} className="text-slate-400 shrink-0" />
                    <span>{group.duration} months</span>
                  </div>
                  <div className="flex items-center gap-1.5 col-span-2">
                    <Calendar size={14} className="text-slate-400 shrink-0" />
                    <span>Starts {new Date(group.start_date).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}</span>
                  </div>
                </div>
              </div>

              <div className="pl-4 text-slate-400 group-hover:text-brand-indigo transition">
                <ChevronRight size={20} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
