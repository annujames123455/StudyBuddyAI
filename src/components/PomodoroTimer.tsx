'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';

const PomodoroTimer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'focus' | 'short' | 'long'>('focus');
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Timers in seconds: 25 mins, 5 mins, 15 mins
  const timerDurations = {
    focus: 25 * 60,
    short: 5 * 60,
    long: 15 * 60,
  };

  const [secondsLeft, setSecondsLeft] = useState(timerDurations.focus);
  const totalSeconds = timerDurations[activeTab];
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronise timer value when tab changes
  useEffect(() => {
    setIsRunning(false);
    setSecondsLeft(timerDurations[activeTab]);
  }, [activeTab]);

  // Main countdown ticking logic
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, activeTab]);

  // Trigger synthesizer sound and update user stats
  const handleTimerComplete = () => {
    setIsRunning(false);
    
    // Play synthetic chime using AudioContext
    if (soundEnabled && typeof window !== 'undefined') {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5
        oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.3); // G5
        oscillator.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.45); // C6
        
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
        
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.85);
      } catch (err) {
        console.error('AudioContext sound generation failed:', err);
      }
    }

    // Sync study duration stats to database / localstorage
    if (activeTab === 'focus') {
      updateStudyStats(25);
    }
    
    // Reset timer
    setSecondsLeft(timerDurations[activeTab]);
  };

  const updateStudyStats = (minutes: number) => {
    if (typeof window === 'undefined') return;
    try {
      const statsStr = localStorage.getItem('sb_db_stats');
      if (statsStr) {
        const stats = JSON.parse(statsStr);
        stats.todayStudyMinutes = (stats.todayStudyMinutes || 0) + minutes;
        stats.totalHours = (stats.totalHours || 0) + (minutes / 60);
        localStorage.setItem('sb_db_stats', JSON.stringify(stats));
        // Dispatch custom storage update event to trigger UI redraws
        window.dispatchEvent(new Event('sb_stats_updated'));
      }
    } catch (e) {
      console.error('Error updating study stats in local storage:', e);
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(timerDurations[activeTab]);
  };

  // Helper functions to format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // SVG Progress calculation
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = secondsLeft / totalSeconds;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-4 text-center">
      {/* Tab Selectors */}
      <div className="flex bg-black/10 dark:bg-black/30 p-1 rounded-[30px] border border-glass-border">
        {(['focus', 'short', 'long'] as const).map((tab) => (
          <button
            key={tab}
            className={`px-4 py-2 rounded-[20px] text-xs font-semibold cursor-pointer transition-all duration-200 ${
              activeTab === tab 
                ? 'bg-primary text-white shadow-sm' 
                : 'text-muted hover:text-main'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'focus' ? 'Focus Session' : tab === 'short' ? 'Short Break' : 'Long Break'}
          </button>
        ))}
      </div>

      {/* SVG Circle Timer Display */}
      <div className="relative w-[200px] h-[200px] flex items-center justify-center">
        <svg className="rotate-[-90deg] w-full h-full">
          <defs>
            <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--primary)" />
              <stop offset="100%" stopColor="var(--secondary)" />
            </linearGradient>
          </defs>
          {/* Track background circle */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            className="fill-none stroke-black/5 dark:stroke-white/5 stroke-[8]"
          />
          {/* Active progress track */}
          <circle
            cx="100"
            cy="100"
            r={radius}
            className="fill-none stroke-[url(#timerGradient)] stroke-[8] stroke-linecap-round transition-all duration-100 linear"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>

        {/* Floating text inside circle */}
        <div className="absolute font-secondary text-4xl font-bold tracking-tighter">
          {formatTime(secondsLeft)}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center gap-5">
        {/* Toggle Sound */}
        <button 
          className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 border border-glass-border bg-glass-bg text-main hover:border-glass-focus hover:scale-105"
          onClick={() => setSoundEnabled(!soundEnabled)}
          title={soundEnabled ? 'Mute Alert' : 'Unmute Alert'}
        >
          {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>

        {/* Start / Pause */}
        <button 
          className="bg-primary text-white w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 shadow-lg shadow-primary/30 hover:scale-105"
          onClick={toggleTimer}
        >
          {isRunning ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
        </button>

        {/* Reset */}
        <button 
          className="w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 border border-glass-border bg-glass-bg text-main hover:border-glass-focus hover:scale-105"
          onClick={resetTimer}
          title="Reset Timer"
        >
          <RotateCcw size={20} />
        </button>
      </div>
    </div>
  );
};

export default PomodoroTimer;
