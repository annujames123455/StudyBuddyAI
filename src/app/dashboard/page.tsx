'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import GlassCard from '@/components/GlassCard';
import PomodoroTimer from '@/components/PomodoroTimer';
import { 
  Flame, 
  Hourglass, 
  BookOpen, 
  FileText, 
  Calendar, 
  ArrowRight, 
  CheckCircle2, 
  CheckSquare, 
  Plus
} from 'lucide-react';

interface StatsType {
  streak: number;
  dailyGoalMinutes: number;
  todayStudyMinutes: number;
  totalHours: number;
  quizzesTaken: number;
  notesUploaded: number;
  subjectProgress: Array<{ subject: string; progress: number; color: string }>;
}

interface ExamType {
  id: string;
  title: string;
  subject: string;
  date: string;
}

interface TaskType {
  id: string;
  title: string;
  completed: boolean;
  date: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  
  const [stats, setStats] = useState<StatsType | null>(null);
  const [exams, setExams] = useState<ExamType[]>([]);
  const [tasks, setTasks] = useState<TaskType[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Loader for initial load from localstorage
  const loadDashboardData = () => {
    if (typeof window === 'undefined') return;
    try {
      // Load stats
      const statsData = localStorage.getItem('sb_db_stats');
      if (statsData) setStats(JSON.parse(statsData));

      // Load exams
      const examsData = localStorage.getItem('sb_db_exams');
      if (examsData) setExams(JSON.parse(examsData));

      // Load tasks
      const tasksData = localStorage.getItem('sb_db_tasks');
      if (tasksData) {
        const allTasks = JSON.parse(tasksData);
        // Only show today's tasks on dashboard
        const todayStr = new Date().toISOString().split('T')[0];
        setTasks(allTasks.filter((t: any) => t.date === todayStr));
      }
    } catch (e) {
      console.error('Failed to parse dashboard data:', e);
    }
  };

  useEffect(() => {
    loadDashboardData();

    // Listen for Pomodoro completions
    window.addEventListener('sb_stats_updated', loadDashboardData);
    return () => {
      window.removeEventListener('sb_stats_updated', loadDashboardData);
    };
  }, []);

  const handleToggleTask = (taskId: string) => {
    if (typeof window === 'undefined') return;
    const allTasksStr = localStorage.getItem('sb_db_tasks');
    if (!allTasksStr) return;

    try {
      const allTasks = JSON.parse(allTasksStr);
      const updated = allTasks.map((t: any) => 
        t.id === taskId ? { ...t, completed: !t.completed } : t
      );
      localStorage.setItem('sb_db_tasks', JSON.stringify(updated));
      loadDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || typeof window === 'undefined') return;

    try {
      const allTasksStr = localStorage.getItem('sb_db_tasks') || '[]';
      const allTasks = JSON.parse(allTasksStr);
      
      const newTask = {
        id: Math.random().toString(36).substr(2, 9),
        title: newTaskTitle.trim(),
        completed: false,
        date: new Date().toISOString().split('T')[0]
      };

      allTasks.push(newTask);
      localStorage.setItem('sb_db_tasks', JSON.stringify(allTasks));
      setNewTaskTitle('');
      loadDashboardData();
    } catch (e) {
      console.error(e);
    }
  };

  // SVG Calculations for Daily Goal Ring
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const goalProgress = stats ? Math.min(stats.todayStudyMinutes / stats.dailyGoalMinutes, 1) : 0;
  const strokeDashoffset = circumference * (1 - goalProgress);

  return (
    <div className="grid grid-cols-12 gap-6 w-full">
      {/* LEFT COLUMN: Stats and Tasks */}
      <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
        
        {/* Core Stats Overview */}
        <div className="grid grid-cols-12 gap-5 w-full">
          {/* Streak Card */}
          <GlassCard className="col-span-12 md:col-span-4 flex items-center justify-between p-6" interactive>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Daily Streak</span>
              <span className="text-2xl font-bold font-secondary">{stats?.streak || 0} Days</span>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-warning/15 text-warning">
              <Flame size={24} className="animate-pulse" fill="currentColor" />
            </div>
          </GlassCard>

          {/* Today Study time Card */}
          <GlassCard className="col-span-12 md:col-span-4 flex items-center justify-between p-6" interactive>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Today Study</span>
              <span className="text-2xl font-bold font-secondary">{stats?.todayStudyMinutes || 0} mins</span>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-primary/15 text-primary">
              <Hourglass size={24} />
            </div>
          </GlassCard>

          {/* Notes Card */}
          <GlassCard className="col-span-12 md:col-span-4 flex items-center justify-between p-6" interactive>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted uppercase tracking-wider">Notes Uploaded</span>
              <span className="text-2xl font-bold font-secondary">{stats?.notesUploaded || 0} Docs</span>
            </div>
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-accent/15 text-accent">
              <FileText size={24} />
            </div>
          </GlassCard>
        </div>

        {/* Daily Checklist Tasks */}
        <GlassCard>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <CheckSquare size={20} className="text-primary" />
              <span>Today's Study Checklist</span>
            </h2>
            <span className="text-xs text-muted">
              {tasks.filter(t => t.completed).length}/{tasks.length} Completed
            </span>
          </div>

          <form onSubmit={handleAddTask} className="flex gap-3 mb-5">
            <input 
              type="text" 
              placeholder="Add a study task... (e.g., Read Physics Chapter 4)" 
              className="grow bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-4 py-2.5 text-main text-sm transition-all duration-200 focus:border-glass-focus outline-none"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
            />
            <button type="submit" className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2.5 font-semibold text-sm cursor-pointer flex items-center justify-center gap-2 transition-all duration-200 shadow-md shadow-primary/20 hover:-translate-y-0.5 hover:shadow-lg">
              <Plus size={18} />
            </button>
          </form>

          <div className="flex flex-col gap-3">
            {tasks.length === 0 ? (
              <p className="text-center py-6 text-muted text-sm">
                🎉 No study tasks set for today! Put down your goals above.
              </p>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className={`flex items-center justify-between p-3.5 border border-glass-border bg-white/5 dark:bg-white/5 light:bg-black/[0.02] rounded-sm transition-all duration-200 ${task.completed ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleToggleTask(task.id)}>
                    <div className={`w-[18px] h-[18px] rounded border-2 border-muted flex items-center justify-center transition-all duration-200 ${task.completed ? 'bg-success border-success text-white' : ''}`}>
                      {task.completed && <CheckCircle2 size={14} fill="currentColor" stroke="none" />}
                    </div>
                    <span className={`text-sm font-primary text-main ${task.completed ? 'line-through' : ''}`}>{task.title}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>

        {/* Upcoming Exams Widget */}
        <GlassCard>
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Calendar size={20} className="text-secondary" />
              <span>Upcoming Exam Schedule</span>
            </h2>
            <Link href="/planner" className="text-sm text-primary-hover hover:underline flex items-center gap-1">
              <span>Planner</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            {exams.length === 0 ? (
              <p className="text-center py-6 text-muted text-sm">
                📅 No upcoming exams added. Log them in the Study Planner.
              </p>
            ) : (
              exams.map((exam) => {
                const daysLeft = Math.ceil((new Date(exam.date).getTime() - new Date().getTime()) / 86400000);
                return (
                  <div key={exam.id} className="border border-glass-border rounded-md p-4 bg-white/[0.01] hover:bg-white/[0.03] transition-all flex justify-between items-center">
                    <div>
                      <h4 className="font-semibold text-sm">{exam.title}</h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mt-1.5 inline-block bg-primary/20 text-primary-hover border border-primary/20">{exam.subject}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold">{exam.date}</div>
                      <div className={`text-xs font-semibold mt-1 ${daysLeft <= 5 ? 'text-error' : 'text-muted'}`}>
                        {daysLeft < 0 ? 'Passed' : daysLeft === 0 ? 'Today!' : daysLeft === 1 ? 'Tomorrow' : `${daysLeft} days left`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassCard>

      </div>

      {/* RIGHT COLUMN: Goal ring & Pomodoro */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
        
        {/* Daily Goal Visual Ring */}
        <GlassCard className="text-center flex flex-col items-center gap-4">
          <div>
            <h3 className="font-semibold text-lg font-secondary">Daily Study Goal</h3>
            <span className="text-xs text-muted">Target: {stats?.dailyGoalMinutes || 120} minutes</span>
          </div>

          {/* Goal Circle SVG */}
          <div className="relative w-[130px] h-[130px] flex items-center justify-center">
            <svg className="rotate-[-90deg] w-full h-full">
              <circle
                cx="65"
                cy="65"
                r={radius}
                className="fill-none stroke-black/5 dark:stroke-white/5"
                style={{ strokeWidth: 6 }}
              />
              <circle
                cx="65"
                cy="65"
                r={radius}
                className="fill-none stroke-[url(#timerGradient)] transition-all duration-100 linear"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ strokeWidth: 6, stroke: 'var(--secondary)' }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-2xl font-bold">
                {stats ? Math.round((stats.todayStudyMinutes / stats.dailyGoalMinutes) * 100) : 0}%
              </span>
              <span className="text-[10px] text-muted uppercase">completed</span>
            </div>
          </div>

          <p className="text-xs text-muted leading-relaxed">
            {goalProgress >= 1 
              ? '🏆 Outstanding work! You have hit your daily learning goal!' 
              : `Keep going! You need ${stats ? Math.max(stats.dailyGoalMinutes - stats.todayStudyMinutes, 0) : 120} more minutes to hit your goal.`}
          </p>
        </GlassCard>

        {/* Pomodoro Timer widget */}
        <GlassCard>
          <div className="border-b border-glass-border pb-2 mb-2 text-center">
            <h3 className="font-semibold text-lg flex items-center justify-center gap-1.5">
              <Hourglass size={18} className="text-primary" />
              <span>Pomodoro Desk</span>
            </h3>
          </div>
          <PomodoroTimer />
        </GlassCard>

      </div>
    </div>
  );
}
