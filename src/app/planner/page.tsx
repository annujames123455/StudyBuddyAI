'use client';

import React, { useState, useEffect } from 'react';
import GlassCard from '@/components/GlassCard';
import PomodoroTimer from '@/components/PomodoroTimer';
import { 
  Calendar as CalendarIcon, 
  CheckSquare, 
  Clock, 
  Plus, 
  Trash2, 
  Bell,
  ChevronLeft,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { isFirebaseConfigured, mockDb, db } from '@/lib/firebase';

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

export default function PlannerPage() {
  // Dates state
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Storage lists
  const [exams, setExams] = useState<ExamType[]>([]);
  const [tasks, setTasks] = useState<TaskType[]>([]);
  
  // Adding modal/inputs
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [selectedCalDate, setSelectedCalDate] = useState<string>('');
  
  // Form states
  const [eventTitle, setEventTitle] = useState('');
  const [eventSubject, setEventSubject] = useState('Chemistry');
  
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState(new Date().toISOString().split('T')[0]);

  const subjects = ['Chemistry', 'Physics', 'Mathematics', 'Biology', 'General'];

  // Load scheduler data
  const loadPlannerData = () => {
    if (typeof window === 'undefined') return;
    try {
      const examsData = localStorage.getItem('sb_db_exams');
      if (examsData) setExams(JSON.parse(examsData));

      const tasksData = localStorage.getItem('sb_db_tasks');
      if (tasksData) setTasks(JSON.parse(tasksData));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadPlannerData();
  }, []);

  // Calendar utility calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Get first day of month index and number of days in month
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);
  const blankCells = Array.from({ length: firstDayIndex }, (_, i) => i);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Helper: check if a calendar day cell is today
  const isToday = (dayNum: number) => {
    const today = new Date();
    return today.getDate() === dayNum && today.getMonth() === month && today.getFullYear() === year;
  };

  // Format YYYY-MM-DD for cell matches
  const formatDateString = (dayNum: number) => {
    return `${year}-${(month + 1).toString().padStart(2, '0')}-${dayNum.toString().padStart(2, '0')}`;
  };

  // Click a calendar cell
  const handleCellClick = (dayNum: number) => {
    const dateStr = formatDateString(dayNum);
    setSelectedCalDate(dateStr);
    setShowAddEvent(true);
  };

  // Add Calendar Exam Deadline
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !selectedCalDate || typeof window === 'undefined') return;

    try {
      const allExams = [...exams];
      const newExam = {
        id: Math.random().toString(36).substr(2, 9),
        title: eventTitle.trim(),
        subject: eventSubject,
        date: selectedCalDate
      };
      
      allExams.push(newExam);
      localStorage.setItem('sb_db_exams', JSON.stringify(allExams));
      
      setExams(allExams);
      setEventTitle('');
      setShowAddEvent(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Calendar Exam
  const handleDeleteExam = (id: string) => {
    if (typeof window === 'undefined') return;
    try {
      const filtered = exams.filter(e => e.id !== id);
      localStorage.setItem('sb_db_exams', JSON.stringify(filtered));
      setExams(filtered);
    } catch (e) {
      console.error(e);
    }
  };

  // Add Planner Task
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || typeof window === 'undefined') return;

    try {
      const allTasks = [...tasks];
      const newTask = {
        id: Math.random().toString(36).substr(2, 9),
        title: taskTitle.trim(),
        completed: false,
        date: taskDate
      };

      allTasks.push(newTask);
      localStorage.setItem('sb_db_tasks', JSON.stringify(allTasks));
      
      setTasks(allTasks);
      setTaskTitle('');
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle Task Completion
  const handleToggleTask = (taskId: string) => {
    if (typeof window === 'undefined') return;
    try {
      const updated = tasks.map(t => 
        t.id === taskId ? { ...t, completed: !t.completed } : t
      );
      localStorage.setItem('sb_db_tasks', JSON.stringify(updated));
      setTasks(updated);
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Task
  const handleDeleteTask = (taskId: string) => {
    if (typeof window === 'undefined') return;
    try {
      const filtered = tasks.filter(t => t.id !== taskId);
      localStorage.setItem('sb_db_tasks', JSON.stringify(filtered));
      setTasks(filtered);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6 w-full items-start">
      {/* LEFT COLUMN: Calendar Grid */}
      <GlassCard className="col-span-12 lg:col-span-8 flex flex-col gap-5">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <CalendarIcon size={22} className="text-primary" />
            <span>{monthNames[month]} {year}</span>
          </h2>
          
          <div className="flex gap-2">
            <button onClick={prevMonth} className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus rounded-full p-2 transition-all cursor-pointer">
              <ChevronLeft size={18} />
            </button>
            <button onClick={nextMonth} className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus rounded-full p-2 transition-all cursor-pointer">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Days labels */}
        <div className="grid grid-cols-7 gap-2 text-center animate-none">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="font-semibold text-xs text-muted py-2">{d}</div>
          ))}
          
          {/* Blank offset cells */}
          {blankCells.map(b => (
            <div key={`b-${b}`} className="h-20 rounded border border-glass-border bg-white/[0.01] p-1.5 opacity-15 pointer-events-none" />
          ))}

          {/* Actual days */}
          {daysArray.map((dayNum) => {
            const cellDateStr = formatDateString(dayNum);
            const cellExams = exams.filter(e => e.date === cellDateStr);

            return (
              <div 
                key={dayNum} 
                className={`h-20 rounded border bg-white/[0.01] p-1.5 flex flex-col justify-between items-end cursor-pointer transition-all hover:bg-primary/5 hover:border-glass-focus ${
                  isToday(dayNum) ? 'border-primary bg-primary/5' : 'border-glass-border'
                }`}
                onClick={() => handleCellClick(dayNum)}
              >
                <span className="text-xs font-semibold text-main">{dayNum}</span>
                <div className="w-full flex flex-col gap-1 overflow-hidden">
                  {cellExams.map(ex => (
                    <div key={ex.id} className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary-hover border border-primary/20 truncate text-left" title={ex.title}>
                      {ex.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* RIGHT COLUMN: Tasks checklist + Exams */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
        
        {/* Checklist */}
        <GlassCard>
          <h3 className="text-base font-semibold flex items-center gap-2 mb-4">
            <CheckSquare size={18} className="text-secondary" />
            <span>Schedule Tasks</span>
          </h3>

          {/* Add task form */}
          <form onSubmit={handleAddTask} className="flex flex-col gap-2.5 mb-4">
            <input 
              type="text" 
              placeholder="Task title..." 
              className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3.5 py-2 text-main text-sm transition-all focus:border-glass-focus outline-none"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <div className="flex gap-2">
              <input 
                type="date" 
                className="bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3 py-1.5 text-main text-xs transition-all focus:border-glass-focus outline-none grow"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
              />
              <button type="submit" className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5">
                Add
              </button>
            </div>
          </form>

          {/* Task lists */}
          <div className="flex flex-col gap-2.5 max-h-[250px] overflow-y-auto">
            {tasks.length === 0 ? (
              <p className="text-xs text-muted text-center py-4">
                No tasks scheduled.
              </p>
            ) : (
              tasks.map(t => (
                <div key={t.id} className={`flex items-center justify-between p-2.5 border border-glass-border bg-white/5 dark:bg-white/5 light:bg-black/[0.02] rounded-sm transition-all ${t.completed ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleToggleTask(t.id)}>
                    <div className={`w-4 h-4 rounded border-2 border-muted flex items-center justify-center transition-all duration-200 ${t.completed ? 'bg-success border-success text-white' : ''}`}>
                      {t.completed && <Clock size={10} />}
                    </div>
                    <div>
                      <div className={`text-sm font-primary text-main ${t.completed ? 'line-through' : ''}`}>{t.title}</div>
                      <span className="text-[10px] text-muted">{t.date}</span>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteTask(t.id)} className="text-muted hover:text-error hover:bg-error/15 p-1 rounded transition-colors cursor-pointer">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </GlassCard>

        {/* Calendar Exams / Deadlines catalog lists */}
        <GlassCard>
          <h3 className="text-base font-semibold flex items-center gap-2 mb-4">
            <Bell size={18} className="text-warning" />
            <span>Exams List</span>
          </h3>

          <div className="flex flex-col gap-2.5 max-h-[200px] overflow-y-auto">
            {exams.length === 0 ? (
              <p className="text-xs text-muted text-center py-4">
                Click a date cell in the calendar to schedule an exam deadline.
              </p>
            ) : (
              exams.map(ex => (
                <div key={ex.id} className="flex items-center justify-between p-2.5 border border-glass-border bg-white/5 dark:bg-white/5 light:bg-black/[0.02] rounded-sm transition-all">
                  <div>
                    <div className="text-sm font-semibold text-main">{ex.title}</div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider mt-1 inline-block bg-primary/20 text-primary-hover border border-primary/20">
                      {ex.subject}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-muted">{ex.date}</span>
                    <button onClick={() => handleDeleteExam(ex.id)} className="text-muted hover:text-error hover:bg-error/15 p-1 rounded transition-colors cursor-pointer">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>

      </div>

      {/* EVENT ADD POPUP MODAL */}
      {showAddEvent && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-[8px] flex items-center justify-center z-[1000] animate-none">
          <GlassCard className="w-11/12 max-w-[400px] flex flex-col gap-4 relative animate-none">
            <h3 className="text-lg font-semibold font-secondary text-main border-b border-glass-border pb-2">
              Add Deadline for {selectedCalDate}
            </h3>

            <form onSubmit={handleAddEvent} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted">Event/Exam Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Physics Midterm" 
                  className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3.5 py-2.5 text-main text-sm focus:border-glass-focus outline-none"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-muted">Subject Category</label>
                <select 
                  className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3.5 py-2.5 text-main text-sm focus:border-glass-focus outline-none"
                  value={eventSubject}
                  onChange={(e) => setEventSubject(e.target.value)}
                  style={{ color: 'black' }}
                >
                  {subjects.map(subj => (
                    <option key={subj} value={subj}>{subj}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 mt-2">
                <button type="submit" className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2.5 font-semibold text-sm cursor-pointer flex items-center justify-center gap-2 transition-all duration-200 shadow-md shadow-primary/20 hover:-translate-y-0.5 flex-1">
                  Save Event
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowAddEvent(false)} 
                  className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus rounded-sm px-4 py-2.5 font-semibold text-sm cursor-pointer flex items-center justify-center transition-all duration-200 flex-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
