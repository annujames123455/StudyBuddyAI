'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import GlassCard from '@/components/GlassCard';
import { 
  User, 
  Mail, 
  Settings, 
  Flame, 
  Award, 
  Target, 
  LogOut, 
  CheckCircle2
} from 'lucide-react';

export default function ProfilePage() {
  const { user, logout, updateUserDisplayName } = useAuth();
  
  // Profile form inputs
  const [displayName, setDisplayName] = useState('');
  const [dailyGoal, setDailyGoal] = useState(120);
  
  // Stats
  const [streak, setStreak] = useState(5);
  const [totalHours, setTotalHours] = useState(24.5);
  const [avgScore, setAvgScore] = useState(82);

  // Status updates
  const [successMsg, setSuccessMsg] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
    }

    if (typeof window !== 'undefined') {
      try {
        const statsStr = localStorage.getItem('sb_db_stats');
        if (statsStr) {
          const stats = JSON.parse(statsStr);
          setDailyGoal(stats.dailyGoalMinutes || 120);
          setStreak(stats.streak || 5);
          setTotalHours(stats.totalHours || 24.5);
          setAvgScore(stats.averageQuizScore || 82);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setUpdating(true);

    try {
      // 1. Update display name in Auth
      if (displayName.trim()) {
        await updateUserDisplayName(displayName.trim());
      }

      // 2. Update daily study goal in stats db
      if (typeof window !== 'undefined') {
        const statsStr = localStorage.getItem('sb_db_stats');
        if (statsStr) {
          const stats = JSON.parse(statsStr);
          stats.dailyGoalMinutes = Number(dailyGoal);
          localStorage.setItem('sb_db_stats', JSON.stringify(stats));
          window.dispatchEvent(new Event('sb_stats_updated'));
        }
      }

      setSuccessMsg('Profile settings updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to update profile settings.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSignOut = async () => {
    if (confirm('Are you sure you want to sign out?')) {
      await logout();
    }
  };

  if (!user) return null;

  return (
    <div className="grid grid-cols-12 gap-6 w-full items-start">
      {/* LEFT COLUMN: Profile info forms */}
      <GlassCard className="col-span-12 lg:col-span-8 flex flex-col gap-5">
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2 text-main">
          <Settings size={22} className="text-primary" />
          <span>Profile & Workspace Settings</span>
        </h2>

        {successMsg && (
          <div className="border border-success bg-success/10 p-3 rounded-sm flex items-center gap-2.5 text-sm mb-5 text-success">
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="flex flex-col gap-5">
          {/* Avatar and Email display */}
          <div className="flex items-center gap-6 border-b border-glass-border pb-5">
            <img 
              src={user.photoURL || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.displayName || 'user'}`}
              alt="Profile avatar" 
              className="w-20 h-20 rounded-full border-[3px] border-primary object-cover"
            />
            <div className="flex flex-col gap-1">
              <span className="text-lg font-bold text-main">{user.displayName || 'Student'}</span>
              <span className="text-xs text-muted flex items-center gap-1.5">
                <Mail size={14} />
                <span>{user.email}</span>
              </span>
            </div>
          </div>

          {/* Edit fields */}
          <div className="grid grid-cols-12 gap-4 w-full">
            <div className="col-span-12 md:col-span-6 flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted">Display Name</label>
              <input 
                type="text" 
                placeholder="Alex Carter" 
                className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-4 py-2.5 text-main text-sm transition-all focus:border-glass-focus outline-none"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="col-span-12 md:col-span-6 flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-muted">Daily Study Goal (Minutes)</label>
              <input 
                type="number" 
                className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-4 py-2.5 text-main text-sm transition-all focus:border-glass-focus outline-none"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                min="10"
                max="600"
                required
              />
            </div>
          </div>

          <div className="flex gap-4 mt-2">
            <button 
              type="submit" 
              className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-6 py-2.5 font-semibold text-sm cursor-pointer shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50" 
              disabled={updating}
            >
              {updating ? 'Updating...' : 'Save Settings'}
            </button>
            
            <button 
              type="button" 
              onClick={handleSignOut} 
              className="border border-glass-border bg-glass-bg hover:bg-glass-hover hover:border-glass-focus hover:shadow-none rounded-sm px-6 py-2.5 font-semibold text-sm cursor-pointer flex items-center justify-center gap-2 text-error transition-all duration-200"
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        </form>
      </GlassCard>

      {/* RIGHT COLUMN: Profile Stats Summary */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
        <GlassCard className="flex flex-col gap-5">
          <h3 className="text-base font-semibold font-secondary text-main">Academic Stats</h3>
          
          <div className="flex flex-col gap-3.5">
            {/* Streak */}
            <div className="border border-glass-border rounded-sm p-4 bg-white/5 dark:bg-white/5 light:bg-black/[0.02] flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-warning/15 text-warning">
                <Flame size={20} fill="currentColor" />
              </div>
              <div>
                <div className="text-base font-bold text-main">{streak} Days</div>
                <div className="text-xs text-muted">Daily Study Streak</div>
              </div>
            </div>

            {/* Quiz Average */}
            <div className="border border-glass-border rounded-sm p-4 bg-white/5 dark:bg-white/5 light:bg-black/[0.02] flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-success/15 text-success">
                <Award size={20} />
              </div>
              <div>
                <div className="text-base font-bold text-main">{avgScore}%</div>
                <div className="text-xs text-muted">Average Quiz score</div>
              </div>
            </div>

            {/* Goal progress */}
            <div className="border border-glass-border rounded-sm p-4 bg-white/5 dark:bg-white/5 light:bg-black/[0.02] flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-accent/15 text-accent">
                <Target size={20} />
              </div>
              <div>
                <div className="text-base font-bold text-main">{dailyGoal} Mins</div>
                <div className="text-xs text-muted">Configured study target</div>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

    </div>
  );
}
