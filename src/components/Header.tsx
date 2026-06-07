'use client';

import React from 'react';
import { Menu, Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface HeaderProps {
  onMenuToggle: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuToggle }) => {
  const { user } = useAuth();

  // Simple greeting based on local hour
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="flex justify-between items-center py-2 relative z-10 w-full">
      <div className="flex items-center gap-4">
        {/* Mobile menu trigger */}
        <button 
          onClick={onMenuToggle}
          className="w-10 h-10 rounded-full bg-glass-bg border border-glass-border flex items-center justify-center cursor-pointer text-main transition-all duration-200 hover:rotate-12 hover:border-glass-focus lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="font-secondary text-2xl font-bold bg-gradient-to-br from-main to-primary-hover bg-clip-text text-transparent">
          <h1>{user ? `${getGreeting()}, ${user.displayName || 'Scholar'}!` : 'StudyBuddy AI'}</h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Simple Notification Button */}
        <button className="w-10 h-10 rounded-full bg-glass-bg border border-glass-border flex items-center justify-center cursor-pointer text-main transition-all duration-200 hover:border-glass-focus relative">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary" />
        </button>
      </div>
    </header>
  );
};

export default Header;
