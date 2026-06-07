'use client';

import React, { useState, useEffect } from 'react';
import GlassCard from '@/components/GlassCard';
import AnalyticsCharts from '@/components/AnalyticsCharts';
import { 
  BarChart3, 
  Award, 
  BookOpen, 
  Clock, 
  TrendingUp,
  Lightbulb,
  FileCheck,
  Sparkles
} from 'lucide-react';

interface StatsType {
  streak: number;
  dailyGoalMinutes: number;
  todayStudyMinutes: number;
  totalHours: number;
  quizzesTaken: number;
  notesUploaded: number;
  averageQuizScore: number;
  subjectProgress: Array<{ subject: string; progress: number; color: string }>;
  weeklyStudyHistory: Array<{ day: string; minutes: number }>;
}

export default function AnalyticsPage() {
  const [stats, setStats] = useState<StatsType | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const statsData = localStorage.getItem('sb_db_stats');
      if (statsData) {
        setStats(JSON.parse(statsData));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  if (!stats) {
    return (
      <div className="text-center p-12">
        <p className="text-muted">Loading analytics workspace...</p>
      </div>
    );
  }

  // Find strongest & weakest subjects
  const sortedProgress = [...stats.subjectProgress].sort((a, b) => b.progress - a.progress);
  const strongestSubject = sortedProgress[0] || { subject: 'None', progress: 0 };
  const weakestSubject = sortedProgress[sortedProgress.length - 1] || { subject: 'None', progress: 0 };

  // Calculate weekly total minutes studied
  const weeklyTotalMinutes = stats.weeklyStudyHistory.reduce((acc, curr) => acc + curr.minutes, 0);
  const weeklyAverageMinutes = Math.round(weeklyTotalMinutes / stats.weeklyStudyHistory.length);

  return (
    <div className="flex flex-col gap-6">
      
      {/* Top summary banners */}
      <div className="grid grid-cols-12 gap-5 w-full">
        
        {/* Total hours */}
        <GlassCard className="col-span-12 md:col-span-6 xl:col-span-3 flex items-center justify-between p-6" interactive>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Total learning</span>
            <span className="text-2xl font-bold font-secondary text-main">{stats.totalHours.toFixed(1)} hrs</span>
          </div>
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-primary/15 text-primary">
            <Clock size={24} />
          </div>
        </GlassCard>

        {/* Avg quiz score */}
        <GlassCard className="col-span-12 md:col-span-6 xl:col-span-3 flex items-center justify-between p-6" interactive>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Avg Quiz Score</span>
            <span className="text-2xl font-bold font-secondary text-main">{stats.averageQuizScore}%</span>
          </div>
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-success/15 text-success">
            <Award size={24} />
          </div>
        </GlassCard>

        {/* Strongest category */}
        <GlassCard className="col-span-12 md:col-span-6 xl:col-span-3 flex items-center justify-between p-6" interactive>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Strongest category</span>
            <span className="text-2xl font-bold font-secondary text-main">{strongestSubject.subject}</span>
          </div>
          <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ color: strongestSubject.color, background: `${strongestSubject.color}20` }}>
            <BookOpen size={24} />
          </div>
        </GlassCard>

        {/* Quizzes Taken */}
        <GlassCard className="col-span-12 md:col-span-6 xl:col-span-3 flex items-center justify-between p-6" interactive>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">Quizzes Completed</span>
            <span className="text-2xl font-bold font-secondary text-main">{stats.quizzesTaken} Tests</span>
          </div>
          <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-accent/15 text-accent">
            <FileCheck size={24} />
          </div>
        </GlassCard>

      </div>

      {/* Main custom rendered SVG charts */}
      <AnalyticsCharts stats={stats} />

      {/* Weekly Report & AI Suggestions */}
      <div className="grid grid-cols-12 gap-5 w-full">
        <GlassCard className="col-span-12 flex flex-col gap-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 font-secondary text-main">
            <Lightbulb size={20} className="text-warning" />
            <span>Weekly Learning Insights</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
            {/* Performance Review */}
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-1.5 mb-2 text-main">
                <TrendingUp size={16} className="text-primary" />
                <span>Study Performance</span>
              </h4>
              <p className="text-sm text-muted leading-relaxed">
                You logged a total of <strong>{weeklyTotalMinutes} minutes</strong> of study time this week, averaging about <strong>{weeklyAverageMinutes} minutes</strong> per day. Your learning duration peaked on Thursday. Keep aiming to hit your daily goal of <strong>{stats.dailyGoalMinutes} minutes</strong>.
              </p>
            </div>

            {/* AI Recommendations */}
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-1.5 mb-2 text-main">
                <Sparkles size={16} className="text-secondary" />
                <span>AI Recommended Actions</span>
              </h4>
              <ul className="text-sm text-muted flex flex-col gap-2 list-disc pl-5 leading-relaxed">
                <li>
                  Your highest subject mastery is in <strong>{strongestSubject.subject} ({strongestSubject.progress}%)</strong>. Keep practicing active recall to sustain this level.
                </li>
                <li>
                  Your subject with the most room for growth is <strong>{weakestSubject.subject} ({weakestSubject.progress}%)</strong>. Allocate at least 30 minutes in tomorrow's Pomodoro session to this area.
                </li>
                <li>
                  Try uploading more PDF files for <strong>{weakestSubject.subject}</strong> and run the AI MCQ quiz generator to identify exact weak concepts.
                </li>
              </ul>
            </div>
          </div>
        </GlassCard>
      </div>

    </div>
  );
}
