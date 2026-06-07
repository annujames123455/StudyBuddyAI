'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  Calendar, 
  BarChart3, 
  User, 
  LogOut, 
  Flame, 
  Sun, 
  Moon, 
  BookOpen,
  X
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  // Custom mock streak display
  const [streak, setStreak] = useState(5);

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'My Notes', path: '/notes', icon: FileText },
    { name: 'AI Assistant', path: '/ai-chat', icon: MessageSquare },
    { name: 'Study Planner', path: '/planner', icon: Calendar },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-[90] bg-black/40 lg:hidden" 
          onClick={onClose}
        />
      )}

      <aside className={`fixed top-0 bottom-0 left-0 z-[100] w-[260px] flex flex-col justify-between bg-black/80 dark:bg-black/80 light:bg-white/80 backdrop-blur-[20px] border-r border-glass-border p-6 transition-all duration-300 lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8 select-none">
            <BookOpen size={28} className="animate-pulse text-primary drop-shadow-[0_0_8px_rgba(139,92,246,0.3)]" />
            <span className="text-xl font-extrabold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">StudyBuddy AI</span>
            {onClose && (
              <button 
                onClick={onClose} 
                className="ml-auto hidden max-lg:flex items-center justify-center text-muted hover:text-main"
              >
                <X size={20} />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <ul className="flex flex-col gap-1.5 list-none">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <li key={item.name}>
                  <Link 
                    href={item.path} 
                    className={`flex items-center gap-3 px-4 py-3 text-muted rounded-sm text-sm font-medium transition-all duration-200 hover:bg-primary/10 hover:text-primary-hover ${
                      isActive 
                        ? 'bg-primary/10 text-primary-hover border-l-[3px] border-primary rounded-l-none' 
                        : ''
                    }`}
                    onClick={onClose}
                  >
                    <Icon size={20} />
                    <span>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Footer actions */}
        <div className="flex flex-col gap-4 pt-6 border-t border-glass-border">
          {/* Theme Switcher */}
          <button onClick={toggleTheme} className="flex items-center gap-3 px-4 py-3 text-muted rounded-sm text-sm font-medium transition-all duration-200 hover:bg-primary/10 hover:text-primary-hover cursor-pointer w-full text-left">
            {theme === 'dark' ? (
              <>
                <Sun size={20} className="text-warning" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon size={20} className="text-primary" />
                <span>Dark Mode</span>
              </>
            )}
          </button>

          {/* User profile details */}
          {user && (
            <div className="flex items-center gap-3 p-2 rounded-md bg-white/5">
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.displayName || 'user'}`}
                alt="Avatar" 
                className="w-10 h-10 rounded-full border-2 border-primary bg-glass-bg object-cover animate-none"
              />
              <div className="grow min-w-0">
                <div className="font-semibold text-sm truncate max-w-[120px]" title={user.displayName || user.email || 'Student'}>
                  {user.displayName || 'Student'}
                </div>
                <div className="text-[11px] text-warning flex items-center gap-1 font-medium">
                  <Flame size={14} className="animate-pulse" fill="currentColor" />
                  <span>{streak} day streak</span>
                </div>
              </div>
            </div>
          )}

          {/* Log Out */}
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-3 px-4 py-3 text-error rounded-sm text-sm font-medium transition-all duration-200 hover:bg-error/15 cursor-pointer w-full text-left"
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
