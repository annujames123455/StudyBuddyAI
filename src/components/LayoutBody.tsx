'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function LayoutBody({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen w-screen flex flex-col items-center justify-center p-6 relative gap-4">
        <div className="w-10 h-10 border-[3px] border-glass-border border-t-primary rounded-full animate-spin" />
        <p className="text-muted">Configuring your workspace...</p>
      </div>
    );
  }

  // Not logged in: show page contents (like Auth page) without sidebar
  if (!user) {
    return <div className="min-h-screen w-screen flex items-center justify-center p-6 relative">{children}</div>;
  }

  // Logged in: show full application shell
  return (
    <div className="flex min-h-screen relative bg-bgmain">
      {/* Glow backgrounds */}
      <div className="fixed rounded-full blur-[120px] pointer-events-none z-0 w-[400px] h-[400px] top-[10%] left-[20%] bg-[var(--bg-glow-1)]" />
      <div className="fixed rounded-full blur-[120px] pointer-events-none z-0 w-[350px] h-[350px] bottom-[15%] right-[15%] bg-[var(--bg-glow-2)]" />

      {/* Sidebar Navigation */}
      <Sidebar 
        isOpen={mobileMenuOpen} 
        onClose={() => setMobileMenuOpen(false)} 
      />

      {/* Page Content */}
      <main className="grow ml-[260px] p-10 w-[calc(100%-260px)] min-h-screen flex flex-col gap-8 relative transition-all duration-300 max-lg:ml-0 max-lg:w-full max-lg:p-6 z-10">
        <Header onMenuToggle={() => setMobileMenuOpen(prev => !prev)} />
        {children}
      </main>
    </div>
  );
}
