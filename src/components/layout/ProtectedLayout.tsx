import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { LayoutDashboard, Users, User, LogOut, Bookmark } from 'lucide-react';

export const ProtectedLayout: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out of KittyBook?')) {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col max-w-md mx-auto shadow-xl relative border-x border-slate-100 pb-20">
      {/* Top App Bar */}
      <header className="sticky top-0 z-40 bg-brand-indigo text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Logo placeholder */}
          <div className="w-8 h-8 rounded-lg bg-brand-gold flex items-center justify-center font-bold text-lg text-brand-indigo shadow">
            K
          </div>
          <h1 className="text-xl font-bold tracking-tight">KittyBook</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs bg-brand-indigo-light text-slate-100 px-2.5 py-1 rounded-full font-medium max-w-[120px] truncate">
            {currentUser?.name || 'Organiser'}
          </span>
          <button 
            onClick={handleLogout}
            className="p-1 text-slate-200 hover:text-white rounded-full hover:bg-brand-indigo-light transition touch-target flex items-center justify-center"
            title="Log Out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Page Area */}
      <main className="flex-1 p-4 overflow-y-auto animate-slide-up">
        <Outlet />
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-200 shadow-lg px-2 py-2 flex justify-around z-40">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => 
            `flex flex-col items-center gap-0.5 text-xs font-semibold py-1 px-3 rounded-xl transition ${
              isActive ? 'text-brand-indigo bg-indigo-50' : 'text-slate-400 hover:text-slate-600'
            }`
          }
        >
          <LayoutDashboard size={22} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink 
          to="/groups" 
          className={({ isActive }) => 
            `flex flex-col items-center gap-0.5 text-xs font-semibold py-1 px-3 rounded-xl transition ${
              isActive ? 'text-brand-indigo bg-indigo-50' : 'text-slate-400 hover:text-slate-600'
            }`
          }
        >
          <Bookmark size={22} />
          <span>Groups</span>
        </NavLink>

        <NavLink 
          to="/members" 
          className={({ isActive }) => 
            `flex flex-col items-center gap-0.5 text-xs font-semibold py-1 px-3 rounded-xl transition ${
              isActive ? 'text-brand-indigo bg-indigo-50' : 'text-slate-400 hover:text-slate-600'
            }`
          }
        >
          <Users size={22} />
          <span>Members</span>
        </NavLink>

        <NavLink 
          to="/profile" 
          className={({ isActive }) => 
            `flex flex-col items-center gap-0.5 text-xs font-semibold py-1 px-3 rounded-xl transition ${
              isActive ? 'text-brand-indigo bg-indigo-50' : 'text-slate-400 hover:text-slate-600'
            }`
          }
        >
          <User size={22} />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
};
