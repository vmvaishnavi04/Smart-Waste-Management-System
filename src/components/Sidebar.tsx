import React from 'react';
import {
  LayoutDashboard,
  ScanSearch,
  Camera,
  Layers,
  Recycle,
  BarChart3,
  History,
  User,
  Settings,
  LogOut,
  X,
  Leaf,
} from 'lucide-react';
import type { UserProfile } from '../types';

export type NavPageId =
  | 'dashboard'
  | 'detection'
  | 'camera'
  | 'categories'
  | 'guide'
  | 'analytics'
  | 'history'
  | 'profile'
  | 'settings';

interface SidebarProps {
  activePage: NavPageId;
  onNavigate: (page: NavPageId) => void;
  onLogout: () => void;
  user: UserProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavPageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'detection', label: 'Waste Detection', icon: ScanSearch },
  { id: 'camera', label: 'Live Camera', icon: Camera },
  { id: 'categories', label: 'Waste Categories', icon: Layers },
  { id: 'guide', label: 'Recycling Guide', icon: Recycle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'Detection History', icon: History },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  onLogout,
  user,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarBody = (
    <div className="flex flex-col h-full bg-[#0C291C] text-[#E9F5EE] border-r border-[#173E2B]">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 border-b border-[#18402C] flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#16A34A] text-white flex items-center justify-center shrink-0 mt-0.5">
            <Leaf className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-semibold text-[13px] leading-snug text-white tracking-tight">
              Smart Waste Management &amp; Recycling
            </p>
            <p className="text-[11px] text-[#95BDA5] mt-0.5 truncate">
              ML Vision Platform
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#95BDA5] hover:text-white hover:bg-[#163D2A] transition-colors"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation items (1-9) */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E] ${
                isActive
                  ? 'bg-[#16A34A] text-white'
                  : 'text-[#C2DEC9] hover:bg-[#143927] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account footer & Logout (10) */}
      <div className="p-3 border-t border-[#18402C] space-y-2">
        <div className="px-3 py-2 rounded-lg bg-[#123424]">
          <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
          <p className="text-xs text-[#95BDA5] truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#FCA5A5] hover:bg-[#2A1C1E] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{sidebarBody}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
};
