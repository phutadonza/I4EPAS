import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, Building2, ClipboardList, LogOut, Shield,
} from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const navClass = ({ isActive }) =>
    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <h1 className="font-bold text-blue-700 text-lg leading-tight">ID4MAS</h1>
          <p className="text-xs text-gray-500 mt-0.5">ระบบประเมินอุตสาหกรรม 4.0</p>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <NavLink to="/" className={navClass} end>
            <LayoutDashboard size={16} /> ภาพรวม
          </NavLink>
          <NavLink to="/organization" className={navClass}>
            <Building2 size={16} /> ข้อมูลสถานประกอบการ
          </NavLink>
          <NavLink to="/" className={navClass} end>
            <ClipboardList size={16} /> การประเมิน
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              <Shield size={16} /> Admin Dashboard
            </NavLink>
          )}
        </nav>
        <div className="p-3 border-t border-gray-200">
          <div className="text-xs text-gray-500 mb-2 px-2">
            {user?.first_name} {user?.last_name}
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut size={16} /> ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
