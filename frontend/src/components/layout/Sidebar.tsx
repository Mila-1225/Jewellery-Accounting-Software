import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, TrendingUp, Package, ShoppingCart, Users,
  Calculator, BarChart3, Settings, LogOut, ChevronLeft, Menu, Gem,
  BookOpen, Scale, UserCog, CreditCard, Camera
} from 'lucide-react';
import { useState } from 'react';
import { Permission } from '../../types';

const navItems: Array<{ to?: string; icon?: any; label: string; divider?: boolean; permission?: Permission }> = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', permission: 'dashboard:view' },
  { to: '/rates', icon: TrendingUp, label: 'Rate Management', permission: 'rates:view' },
  { to: '/inventory', icon: Package, label: 'Inventory', permission: 'inventory:view' },
  { to: '/billing', icon: ShoppingCart, label: 'Billing / POS', permission: 'billing:view' },
  { to: '/customers', icon: Users, label: 'Customers', permission: 'customers:view' },
  { divider: true, label: 'Accounting' },
  { to: '/accounting', icon: Calculator, label: 'Accounting Overview', permission: 'accounting:view' },
  { to: '/ledger', icon: BookOpen, label: 'General Ledger', permission: 'accounting:view' },
  { to: '/balance-sheet', icon: Scale, label: 'Balance Sheet', permission: 'accounting:view' },
  { divider: true, label: 'Operations' },
  { to: '/employees', icon: UserCog, label: 'Employees', permission: 'employees:view' },
  { to: '/payments', icon: CreditCard, label: 'Payment Sim', permission: 'payments:view' },
  { to: '/cameras', icon: Camera, label: 'Camera Mgmt', permission: 'cameras:view' },
  { divider: true, label: 'System' },
  { to: '/reports', icon: BarChart3, label: 'Reports', permission: 'reports:view' },
  { to: '/admin', icon: Settings, label: 'Settings', permission: 'admin:access' },
];

export default function Sidebar() {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter(item => {
    if ('divider' in item && item.divider) return true;
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  return (
    <aside className={`${collapsed ? 'w-[72px]' : 'w-64'} bg-surface-950 text-white min-h-screen flex flex-col transition-all duration-300 ease-in-out`}>
      <div className="px-4 h-16 flex items-center justify-between border-b border-white/5">
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <Gem size={16} className="text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">Kavin Jewellery</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-surface-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          {collapsed ? <Menu size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item, i) => {
          if ('divider' in item && item.divider) {
            return collapsed ? <div key={i} className="border-t border-white/5 my-3" /> : (
              <div key={i} className="pt-4 pb-1.5 px-3">
                <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-widest">{item.label}</span>
              </div>
            );
          }
          return (
            <NavLink
              key={item.to}
              to={item.to!}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-500/15 text-brand-400 shadow-sm shadow-brand-500/10'
                    : 'text-surface-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              {item.icon && <item.icon size={18} />}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/5">
        {!collapsed && (
          <div className="px-3 py-2 mb-2">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <div className="text-xs text-surface-500 mt-0.5">{user?.role}</div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-150"
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
