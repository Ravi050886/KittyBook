import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { LogOut, User, Phone, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ProfilePage: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out of KittyBook?')) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">My Profile</h2>
        <p className="text-sm text-slate-500">Manage your organiser ledger settings</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-4 border-b border-slate-50 pb-4">
          <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-brand-indigo font-bold text-xl shadow">
            {currentUser?.name?.charAt(0) || 'O'}
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-lg">{currentUser?.name || 'Organiser'}</h3>
            <span className="text-xs bg-brand-gold/10 text-brand-gold border border-brand-gold/20 px-2 py-0.5 rounded-full font-bold uppercase">
              Verified Organiser
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <User size={18} className="text-slate-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Name</span>
              <span className="text-slate-700 font-medium">{currentUser?.name || 'Not set'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <Phone size={18} className="text-slate-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Phone Number</span>
              <span className="text-slate-700 font-medium">{currentUser?.phone || 'Not set'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* App Info Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-3">
        <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
          <Info size={16} className="text-slate-400" />
          <span>About KittyBook</span>
        </h4>
        <p className="text-xs text-slate-500 leading-relaxed">
          KittyBook is an administrative ledger tool designed to reduce repetitive work for informal savings circle (kitty/chit fund) organisers in India.
        </p>
        <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold border-t border-slate-50 pt-2.5">
          <span>App Version</span>
          <span>1.0.0 (Phase 1)</span>
        </div>
      </div>

      {/* Logout Action */}
      <div>
        <button
          onClick={handleLogout}
          className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-md text-base font-bold text-white bg-red-600 hover:bg-red-700 transition active:scale-98 touch-target"
        >
          <LogOut size={18} />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
};
