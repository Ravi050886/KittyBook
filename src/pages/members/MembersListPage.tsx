import React, { useState } from 'react';
import { 
  useGetMembers, 
  useCreateMember, 
  useUpdateMember, 
  useDeleteMember 
} from '../../hooks/useMembers';
import { 
  Plus, 
  Search, 
  Phone, 
  Edit, 
  Trash2, 
  UserMinus, 
  UserPlus, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import { normalizePhoneNumber } from '../../utils/phone';

export const MembersListPage: React.FC = () => {
  // Queries & Mutations
  const { data: members, isLoading } = useGetMembers();
  const createMemberMutation = useCreateMember();
  const updateMemberMutation = useUpdateMember();
  const deleteMemberMutation = useDeleteMember();

  // Local UI States
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // Selected member states
  const [selectedMember, setSelectedMember] = useState<{ id: string; name: string; phone: string } | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredMembers = (members || []).filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.phone && m.phone.includes(searchQuery))
  );

  const handleOpenAddModal = () => {
    setFormName('');
    setFormPhone('');
    setErrorMsg(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (member: any) => {
    setSelectedMember({ id: member.id, name: member.name, phone: member.phone || '' });
    setFormName(member.name);
    setFormPhone(member.phone || '');
    setErrorMsg(null);
    setIsEditModalOpen(true);
  };

  const handleOpenDeleteModal = (member: any) => {
    setSelectedMember({ id: member.id, name: member.name, phone: member.phone || '' });
    setIsDeleteModalOpen(true);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setErrorMsg(null);
    try {
      const normalizedPhone = formPhone.trim() ? normalizePhoneNumber(formPhone) : null;
      await createMemberMutation.mutateAsync({
        name: formName.trim(),
        phone: normalizedPhone,
        active: true
      });
      setIsAddModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create member.');
    }
  };

  const handleEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !formName.trim()) return;
    setErrorMsg(null);
    try {
      const normalizedPhone = formPhone.trim() ? normalizePhoneNumber(formPhone) : null;
      await updateMemberMutation.mutateAsync({
        id: selectedMember.id,
        member: {
          name: formName.trim(),
          phone: normalizedPhone,
        }
      });
      setIsEditModalOpen(false);
      setSelectedMember(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update member.');
    }
  };

  const handleDeleteMember = async () => {
    if (!selectedMember) return;
    try {
      await deleteMemberMutation.mutateAsync(selectedMember.id);
      setIsDeleteModalOpen(false);
      setSelectedMember(null);
    } catch (err: any) {
      console.error('Failed to delete member:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Members Directory</h2>
          <p className="text-sm text-slate-500">Manage all registered save circle members</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-1 bg-brand-indigo hover:bg-brand-indigo-light text-white text-sm font-bold px-3 py-2 rounded-xl shadow-md transition active:scale-95 touch-target"
        >
          <Plus size={16} />
          <span>Add Member</span>
        </button>
      </div>

      {/* Search Input Bar */}
      <div className="relative rounded-2xl shadow-sm">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
          <Search size={18} />
        </div>
        <input
          type="text"
          placeholder="Search by name or phone number..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="block w-full pl-11 pr-4 py-3 border border-slate-200 bg-white rounded-2xl text-base text-slate-900 placeholder-slate-450 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition"
        />
      </div>

      {/* Members List Container */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-9 h-9 border-3 border-brand-indigo border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-xs font-medium">Fetching member directory...</p>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 p-6">
          <UserMinus size={48} className="mx-auto text-slate-300 mb-2" />
          <h3 className="text-slate-700 font-bold">No members found</h3>
          <p className="text-slate-400 text-xs mt-1 max-w-[240px] mx-auto leading-relaxed">
            {members && members.length === 0 
              ? 'Add your first member to populate the global directory.' 
              : 'No matches match your current query.'}
          </p>
          {members && members.length === 0 && (
            <button
              onClick={handleOpenAddModal}
              className="mt-4 px-4 py-2 bg-brand-indigo hover:bg-brand-indigo-light text-white text-xs font-bold rounded-xl shadow transition active:scale-95 touch-target inline-flex items-center gap-1"
            >
              <Plus size={14} />
              <span>Create Member</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
          {filteredMembers.map(member => (
            <div 
              key={member.id} 
              className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-slate-50 text-slate-650 flex items-center justify-center font-bold text-sm shrink-0">
                  {member.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-slate-800 text-sm truncate">{member.name}</h4>
                  {member.phone ? (
                    <span className="text-xs text-slate-405 flex items-center gap-1 mt-0.5 font-medium">
                      <Phone size={12} /> {member.phone}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-semibold italic mt-0.5 block">
                      No Phone Number
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-1 shrink-0">
                <button
                  onClick={() => handleOpenEditModal(member)}
                  className="p-2 text-slate-400 hover:text-brand-indigo hover:bg-indigo-50/50 rounded-xl transition touch-target flex items-center justify-center"
                  title="Edit details"
                >
                  <Edit size={16} />
                </button>
                <button
                  onClick={() => handleOpenDeleteModal(member)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50/50 rounded-xl transition touch-target flex items-center justify-center"
                  title="Archive member"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Member Modal Dialog */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="bg-brand-indigo px-5 py-4 flex items-center justify-between text-white shadow-sm">
              <h3 className="font-bold text-lg flex items-center gap-1.5 leading-tight">
                <UserPlus size={20} />
                <span>Add Member</span>
              </h3>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-200 hover:text-white rounded-full hover:bg-brand-indigo-light transition touch-target flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="p-5 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 flex gap-1 font-semibold">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anand Sharma"
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-550 font-bold hover:bg-slate-50 transition touch-target"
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
                    'Add Member'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Modal Dialog */}
      {isEditModalOpen && selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="bg-brand-indigo px-5 py-4 flex items-center justify-between text-white shadow-sm">
              <h3 className="font-bold text-lg flex items-center gap-1.5 leading-tight">
                <Edit size={20} />
                <span>Edit Member Details</span>
              </h3>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-slate-200 hover:text-white rounded-full hover:bg-brand-indigo-light transition touch-target flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleEditMember} className="p-5 space-y-4">
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-605 flex gap-1 font-semibold">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anand Sharma"
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  className="block w-full px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-indigo focus:border-transparent transition text-base touch-target"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-550 font-bold hover:bg-slate-50 transition touch-target"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMemberMutation.isPending}
                  className="flex-1 py-3 px-4 bg-brand-indigo hover:bg-brand-indigo-light text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center"
                >
                  {updateMemberMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Save Details'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Member Confirmation Modal */}
      {isDeleteModalOpen && selectedMember && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-xl overflow-hidden border border-slate-100">
            <div className="bg-red-650 px-5 py-4 flex items-center justify-between text-white">
              <h3 className="font-bold text-lg flex items-center gap-1.5 leading-tight">
                <AlertTriangle size={20} />
                <span>Archive Member</span>
              </h3>
              <button 
                onClick={() => setIsDeleteModalOpen(false)}
                className="p-1 text-red-200 hover:text-white rounded-full hover:bg-red-700 transition touch-target flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to archive <strong className="text-slate-850">"{selectedMember.name}"</strong>?
              </p>
              <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700 leading-relaxed font-semibold">
                This will soft delete the member from the directory. They will also be automatically removed from all linked chit groups.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-3 px-4 border border-slate-200 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition touch-target"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteMember}
                  disabled={deleteMemberMutation.isPending}
                  className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow transition active:scale-98 disabled:opacity-50 touch-target flex justify-center items-center"
                >
                  {deleteMemberMutation.isPending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Confirm Delete'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
