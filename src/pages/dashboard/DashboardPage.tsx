import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { 
  useGetDashboardMetrics, 
  useGetRecentActivity, 
  useGetGroups 
} from '../../hooks/useGroups';
import { useGetMembers, useCreateMember } from '../../hooks/useMembers';
import { 
  Plus, 
  Search, 
  Users, 
  Award, 
  ArrowUpRight, 
  Calendar,
  X,
  PlusCircle,
  AlertCircle,
  FolderDot
} from 'lucide-react';
import { normalizePhoneNumber } from '../../utils/phone';

export const DashboardPage: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Queries
  const { data: metrics, isLoading: isMetricsLoading, refetch: refetchMetrics } = useGetDashboardMetrics();
  const { data: recentActivity, refetch: refetchActivity } = useGetRecentActivity();
  const { data: groups } = useGetGroups();
  const { data: members } = useGetMembers();

  // Mutations
  const createMemberMutation = useCreateMember();

  // Local State
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPhone, setNewMemberPhone] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);

  // Auto-reload activity logs on custom events
  useEffect(() => {
    const handleActivityUpdate = () => {
      refetchActivity();
      refetchMetrics();
    };
    window.addEventListener('kittybook_activity_updated', handleActivityUpdate);
    return () => window.removeEventListener('kittybook_activity_updated', handleActivityUpdate);
  }, [refetchActivity, refetchMetrics]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);

    if (!newMemberName.trim()) {
      setMemberError('Name is required.');
      return;
    }

    try {
      const normalizedPhone = newMemberPhone.trim() 
        ? normalizePhoneNumber(newMemberPhone) 
        : null;

      await createMemberMutation.mutateAsync({
        name: newMemberName.trim(),
        phone: normalizedPhone,
        active: true,
      });

      setNewMemberName('');
      setNewMemberPhone('');
      setIsAddMemberOpen(false);
      refetchMetrics();
    } catch (err: any) {
      setMemberError(err.message || 'Failed to add member.');
    }
  };

  // Search filter computations
  const filteredGroups = searchQuery.trim() 
    ? (groups || []).filter(g => 
        g.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const filteredMembers = searchQuery.trim()
    ? (members || []).filter(m => 
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.phone && m.phone.includes(searchQuery))
      )
    : [];

  const hasSearchResults = filteredGroups.length > 0 || filteredMembers.length > 0;
  const isSearching = searchQuery.trim().length > 0;

  // Format today's date
  const todayString = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <div className="glass-panel rounded-2xl p-5 shadow-sm border border-slate-100 flex justify-between items-center">
        <div>
          <span className="text-xs font-bold text-brand-gold uppercase tracking-wider">Organiser Portal</span>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight mt-1">
            Namaste, {currentUser?.name || 'Organiser'}!
          </h2>
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mt-1 font-medium">
            <Calendar size={13} />
            <span>{todayString}</span>
          </div>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="relative rounded-2xl shadow-sm">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Search size={18} />
        </div>
        <input
          type="text"
          placeholder="Search groups, members, or phone..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="block w-full pl-11 pr-10 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
        />
        {isSearching && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 touch-target"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Conditionally Render Search Results */}
      {isSearching ? (
        <div className="space-y-4 animate-slide-up">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider px-1">
            Search Results
          </h3>
          
          {!hasSearchResults ? (
            <div className="text-center py-10 bg-white rounded-2xl border border-slate-100 p-6">
              <FolderDot size={40} className="mx-auto text-slate-300 mb-2" />
              <p className="text-slate-500 font-medium">No groups or members matched "{searchQuery}"</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Matching Groups */}
              {filteredGroups.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-2">
                  <h4 className="text-xs font-bold text-brand-indigo uppercase tracking-wider border-b border-slate-100 pb-2">
                    Groups ({filteredGroups.length})
                  </h4>
                  <div className="divide-y divide-slate-50">
                    {filteredGroups.map(group => (
                      <div 
                        key={group.id} 
                        onClick={() => navigate(`/groups/${group.id}`)}
                        className="py-3 flex items-center justify-between hover:bg-slate-50 rounded-lg px-2 transition cursor-pointer"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{group.name}</p>
                          <p className="text-xs text-slate-400 capitalize">Status: {group.status}</p>
                        </div>
                        <ArrowUpRight size={16} className="text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching Members */}
              {filteredMembers.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-2">
                  <h4 className="text-xs font-bold text-brand-gold uppercase tracking-wider border-b border-slate-100 pb-2">
                    Members ({filteredMembers.length})
                  </h4>
                  <div className="divide-y divide-slate-50">
                    {filteredMembers.map(member => (
                      <div 
                        key={member.id}
                        className="py-3 px-2 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{member.name}</p>
                          <p className="text-xs text-slate-400">{member.phone || 'No phone number'}</p>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          member.active ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {member.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Metrics Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div 
              onClick={() => navigate('/groups?filter=active')}
              className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-indigo transition active:scale-95 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-brand-indigo mb-2">
                <Users size={18} />
              </div>
              <span className="text-2xl font-extrabold text-slate-800">
                {isMetricsLoading ? '...' : metrics?.activeGroups ?? 0}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">Active</span>
            </div>

            <div 
              onClick={() => navigate('/groups?filter=completed')}
              className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-indigo transition active:scale-95 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-green-50 flex items-center justify-center text-green-600 mb-2">
                <Award size={18} />
              </div>
              <span className="text-2xl font-extrabold text-slate-800">
                {isMetricsLoading ? '...' : metrics?.completedGroups ?? 0}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">Completed</span>
            </div>

            <div 
              className="bg-white border border-slate-100 p-3.5 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-indigo transition active:scale-95 touch-target"
              onClick={() => setIsAddMemberOpen(true)}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-brand-gold mb-2">
                <PlusCircle size={18} />
              </div>
              <span className="text-2xl font-extrabold text-slate-800">
                {isMetricsLoading ? '...' : metrics?.totalMembers ?? 0}
              </span>
              <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">Members</span>
            </div>
          </div>

          {/* Quick Actions Panel */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/groups/new')}
                className="flex items-center gap-3 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold p-4 rounded-2xl shadow-md transition active:scale-98 touch-target text-left"
              >
                <div className="p-1.5 rounded-lg bg-indigo-800">
                  <Plus size={18} />
                </div>
                <div>
                  <div className="text-sm font-extrabold">New Group</div>
                  <div className="text-[10px] text-slate-200 font-normal mt-0.5">Start a savings circle</div>
                </div>
              </button>

              <button
                onClick={() => setIsAddMemberOpen(true)}
                className="flex items-center gap-3 bg-white border border-slate-200 hover:border-brand-gold text-slate-700 font-bold p-4 rounded-2xl shadow-sm transition active:scale-98 touch-target text-left"
              >
                <div className="p-1.5 rounded-lg bg-amber-50 text-brand-gold">
                  <PlusCircle size={18} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-800">Add Member</div>
                  <div className="text-[10px] text-slate-400 font-normal mt-0.5">Register new name</div>
                </div>
              </button>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Recent Activity
            </h3>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 divide-y divide-slate-100 max-h-64 overflow-y-auto no-scrollbar">
              {recentActivity && recentActivity.length > 0 ? (
                recentActivity.map((activity) => (
                  <div key={activity.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between text-sm">
                    <span className="text-slate-600 font-medium">{activity.message}</span>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap">
                      {new Date(activity.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No records yet. Perform actions to see logs.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Global Add Member Modal Dialog */}
      {isAddMemberOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden animate-slide-up border border-slate-100">
            <div className="bg-brand-indigo px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-bold text-lg">Add New Member</h3>
              <button 
                onClick={() => setIsAddMemberOpen(false)}
                className="p-1 text-slate-200 hover:text-white rounded-full hover:bg-indigo-800 transition touch-target"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="p-5 space-y-4">
              {memberError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-xs flex items-center gap-1.5 animate-pulse">
                  <AlertCircle size={15} />
                  <span>{memberError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Member Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Chandra"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={newMemberPhone}
                  onChange={(e) => setNewMemberPhone(e.target.value)}
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddMemberOpen(false)}
                  className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMemberMutation.isPending}
                  className="flex-1 py-3 px-4 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center"
                >
                  {createMemberMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Save Member'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
