'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Upload, 
  Search, 
  Trash2, 
  BookOpen, 
  Cpu, 
  Layers, 
  HelpCircle, 
  FileCheck, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  HelpCircle as QuestionIcon,
  BookMarked
} from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { isFirebaseConfigured, mockDb, db } from '@/lib/firebase';

interface NoteType {
  id: string;
  name: string;
  subject: string;
  size: number;
  uploadDate: string;
  textContent: string;
  summary?: string;
  flashcards?: Array<{ front: string; back: string }>;
  quiz?: Array<{ question: string; options: string[]; answerIndex: number }>;
  questions?: Array<{ question: string; answer: string }>;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<NoteType[]>([]);
  const [activeNote, setActiveNote] = useState<NoteType | null>(null);
  
  // Navigation & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('All');
  
  // Upload States
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSubject, setUploadSubject] = useState('General');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Active Tab & Generative States
  const [activePanelTab, setActivePanelTab] = useState<'summary' | 'flashcards' | 'quiz' | 'questions' | 'explain'>('summary');
  const [aiLoading, setAiLoading] = useState(false);

  // Quiz active states
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Flashcards active states
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Concept explainer states
  const [conceptQuery, setConceptQuery] = useState('');
  const [explanation, setExplanation] = useState<{ simple: string; detailed: string; analogy: string } | null>(null);

  // Subject options
  const subjects = ['All', 'Chemistry', 'Physics', 'Mathematics', 'Biology', 'General'];

  // Load all notes on mount
  const loadNotes = async () => {
    try {
      const activeDb = isFirebaseConfigured ? db : mockDb;
      const documents = await activeDb.getDocs('notes');
      setNotes(documents);
      
      // Select first note as active by default if none selected
      if (documents.length > 0 && !activeNote) {
        setActiveNote(documents[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  // Filter notes list
  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          note.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === 'All' || note.subject === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  // Handle PDF Upload & Parsing
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Verify it is a PDF
    if (file.type !== 'application/pdf') {
      alert('Only PDF files are supported.');
      return;
    }

    setIsUploading(true);

    try {
      // 1. Parse PDF using API Route
      const formData = new FormData();
      formData.append('file', file);

      const parseRes = await fetch('/api/pdf/parse', {
        method: 'POST',
        body: formData,
      });

      if (!parseRes.ok) {
        throw new Error('Failed to parse PDF content.');
      }

      const parseData = await parseRes.json();
      const extractedText = parseData.text;

      // 2. Add document record
      const activeDb = isFirebaseConfigured ? db : mockDb;
      
      const newNote = {
        name: file.name,
        subject: uploadSubject,
        size: file.size,
        uploadDate: new Date().toISOString(),
        textContent: extractedText || 'Empty text parsed from PDF.'
      };

      const doc = await activeDb.addDoc('notes', newNote);
      
      // Update local storage stats count
      const statsStr = localStorage.getItem('sb_db_stats');
      if (statsStr) {
        const stats = JSON.parse(statsStr);
        stats.notesUploaded = (stats.notesUploaded || 0) + 1;
        localStorage.setItem('sb_db_stats', JSON.stringify(stats));
        window.dispatchEvent(new Event('sb_stats_updated'));
      }

      await loadNotes();
      
      // Set uploaded note as active
      setActiveNote({ id: doc.id, ...newNote });
      
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'Failed to upload and parse note.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Delete note
  const handleDeleteNote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this study note?')) return;

    try {
      const activeDb = isFirebaseConfigured ? db : mockDb;
      await activeDb.deleteDoc('notes', id);
      
      // Update statistics
      const statsStr = localStorage.getItem('sb_db_stats');
      if (statsStr) {
        const stats = JSON.parse(statsStr);
        stats.notesUploaded = Math.max((stats.notesUploaded || 0) - 1, 0);
        localStorage.setItem('sb_db_stats', JSON.stringify(stats));
        window.dispatchEvent(new Event('sb_stats_updated'));
      }

      if (activeNote?.id === id) {
        setActiveNote(null);
      }
      await loadNotes();
    } catch (err) {
      console.error(err);
    }
  };

  // Trigger AI Generations
  const generateAIFeature = async (feature: 'summary' | 'flashcards' | 'quiz' | 'questions') => {
    if (!activeNote) return;
    setAiLoading(true);
    setErrorForActiveFeature('');

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: feature,
          text: activeNote.textContent
        })
      });

      if (!response.ok) {
        throw new Error('AI generation request failed.');
      }

      const data = await response.json();
      
      // Update Database with generated results
      const activeDb = isFirebaseConfigured ? db : mockDb;
      const updates: any = {};
      updates[feature] = data[feature];
      
      await activeDb.updateDoc('notes', activeNote.id, updates);
      
      // Update active note in state
      const updatedNote = { ...activeNote, ...updates };
      setActiveNote(updatedNote);
      setNotes(prev => prev.map(n => n.id === activeNote.id ? updatedNote : n));

      // Reset specific feature interface variables
      if (feature === 'quiz') {
        setCurrentQuizIndex(0);
        setSelectedQuizOption(null);
        setQuizScore(0);
        setQuizFinished(false);
      } else if (feature === 'flashcards') {
        setCurrentCardIndex(0);
        setIsCardFlipped(false);
      }

    } catch (error: any) {
      console.error(error);
      alert('AI Generation failed. Falling back to default mock.');
    } finally {
      setAiLoading(false);
    }
  };

  const [errorForActiveFeature, setErrorForActiveFeature] = useState('');

  // Handle Explainer Concept Request
  const handleExplainConcept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conceptQuery.trim()) return;
    setAiLoading(true);
    setExplanation(null);

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'explain',
          concept: conceptQuery
        })
      });

      if (!response.ok) throw new Error();
      const data = await response.json();
      setExplanation(data.explanation);
    } catch {
      alert('Failed to fetch concept explanation.');
    } finally {
      setAiLoading(false);
    }
  };

  // Helper to format byte sizes
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Quiz evaluation helper
  const handleSelectQuizOption = (optionIdx: number, correctIdx: number) => {
    if (selectedQuizOption !== null) return; // Allow single selection
    setSelectedQuizOption(optionIdx);
    
    if (optionIdx === correctIdx) {
      setQuizScore(prev => prev + 1);
    }
  };

  const handleNextQuizQuestion = () => {
    if (!activeNote?.quiz) return;
    setSelectedQuizOption(null);
    if (currentQuizIndex + 1 < activeNote.quiz.length) {
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setQuizFinished(true);
      // Sync quiz count statistics
      const statsStr = localStorage.getItem('sb_db_stats');
      if (statsStr) {
        const stats = JSON.parse(statsStr);
        stats.quizzesTaken = (stats.quizzesTaken || 0) + 1;
        // Average quiz score calculation
        const percent = Math.round((quizScore / activeNote.quiz.length) * 100);
        stats.averageQuizScore = Math.round(((stats.averageQuizScore || 80) * 9 + percent) / 10);
        localStorage.setItem('sb_db_stats', JSON.stringify(stats));
        window.dispatchEvent(new Event('sb_stats_updated'));
      }
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6 w-full items-start">
      {/* LEFT HAND PANEL: Upload and Note Selection */}
      <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
        
        {/* Search and Filters */}
        <div className="flex justify-between items-center gap-4 flex-wrap mb-5">
          <div className="relative grow">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input 
              type="text" 
              placeholder="Search note title or subject..." 
              className="w-full bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm pl-10 pr-4 py-2.5 text-main text-sm transition-all duration-200 focus:border-glass-focus outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex gap-2 overflow-x-auto max-w-[350px]">
            {subjects.filter(s => s !== 'All' && s !== 'General').map((sub) => (
              <button
                key={sub}
                onClick={() => setSelectedSubject(prev => prev === sub ? 'All' : sub)}
                className={`border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus hover:shadow-none rounded-full px-3 py-1.5 text-xs transition-all duration-200 ${
                  selectedSubject === sub 
                    ? 'border-primary bg-primary/20 text-primary-hover font-semibold' 
                    : ''
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* Drag and Drop Upload Widget */}
        <GlassCard className="p-6 text-center">
          <div className="flex justify-center gap-4 items-center flex-wrap mb-3.5">
            <span className="text-sm font-semibold text-muted">Classify Subject:</span>
            <select 
              value={uploadSubject} 
              onChange={(e) => setUploadSubject(e.target.value)}
              className="w-[130px] bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3 py-1.5 text-main text-xs transition-all focus:border-glass-focus outline-none"
            >
              {subjects.filter(s => s !== 'All').map(sub => (
                <option key={sub} value={sub} className="text-black">{sub}</option>
              ))}
            </select>

            <button 
              onClick={() => fileInputRef.current?.click()}
              className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-5 py-2 font-semibold text-sm cursor-pointer flex items-center justify-center gap-2 transition-all duration-200 shadow-md shadow-primary/20 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50"
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5 inline-block" />
                  <span>Parsing PDF...</span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>Upload PDF File</span>
                </>
              )}
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept=".pdf" 
              className="hidden" 
            />
          </div>
          <p className="text-xs text-muted">
            PDF files are parsed securely on Vercel backend using AI parsing structures.
          </p>
        </GlassCard>

        {/* Notes Cards list */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredNotes.length === 0 ? (
            <div className="col-span-full text-center py-12 text-muted">
              <FileText size={48} className="mx-auto mb-4 opacity-50" />
              <p>No notes found in this catalog. Upload a PDF to begin studying.</p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isActive = activeNote?.id === note.id;
              // Determine card theme color
              const colors: Record<string, string> = {
                Chemistry: 'var(--primary)',
                Physics: 'var(--secondary)',
                Mathematics: 'var(--accent)',
                Biology: 'var(--success)',
                General: 'var(--text-muted)'
              };
              const subjColor = colors[note.subject] || 'var(--primary)';

              return (
                <GlassCard 
                  key={note.id} 
                  className={`flex flex-col justify-between h-[200px] cursor-pointer border-l-4 transition-all duration-300 ${
                    isActive ? 'scale-[1.02] border-primary shadow-lg shadow-primary/30' : ''
                  }`}
                  onClick={() => {
                    setActiveNote(note);
                    // Reset quiz & flashcards state on note switch
                    setCurrentQuizIndex(0);
                    setSelectedQuizOption(null);
                    setQuizScore(0);
                    setQuizFinished(false);
                    setCurrentCardIndex(0);
                    setIsCardFlipped(false);
                  }}
                  style={{
                    borderLeftColor: subjColor,
                  }}
                  interactive
                >
                  <div className="flex justify-between items-start w-full">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border" style={{ 
                      backgroundColor: `${subjColor}20`, 
                      color: subjColor,
                      borderColor: `${subjColor}40`
                    }}>{note.subject}</span>
                    
                    <button 
                      onClick={(e) => handleDeleteNote(note.id, e)} 
                      className="text-muted hover:text-error hover:bg-error/15 p-1 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <h3 className="font-semibold text-base leading-snug line-clamp-2 my-2 text-main" title={note.name}>{note.name}</h3>

                  <div className="text-xs text-muted flex justify-between items-center mt-auto w-full">
                    <span>{formatBytes(note.size)}</span>
                    <span>{new Date(note.uploadDate).toLocaleDateString()}</span>
                  </div>
                </GlassCard>
              );
            })
          )}
        </div>

      </div>

      {/* RIGHT HAND PANEL: Active AI Study Deck */}
      <GlassCard className="col-span-12 lg:col-span-4 flex flex-col gap-5">
        {activeNote ? (
          <>
            {/* Header info */}
            <div className="border-b border-glass-border pb-3">
              <span className="text-[10px] uppercase text-primary-hover font-bold tracking-wider">
                Active Study Deck
              </span>
              <h2 className="text-lg font-semibold truncate mt-1" title={activeNote.name}>
                {activeNote.name}
              </h2>
            </div>

            {/* AI Control Tabs */}
            <div className="flex border-b border-glass-border overflow-x-auto gap-1">
              {(['summary', 'flashcards', 'quiz', 'questions', 'explain'] as const).map((tab) => (
                <button 
                  key={tab}
                  className={`px-3 py-2 font-semibold text-xs transition-all whitespace-nowrap border-b-2 border-transparent hover:text-primary-hover cursor-pointer ${
                    activePanelTab === tab 
                      ? 'text-primary-hover border-primary' 
                      : 'text-muted hover:border-glass-focus'
                  }`}
                  onClick={() => setActivePanelTab(tab)}
                >
                  {tab === 'summary' && 'Summary'}
                  {tab === 'flashcards' && 'Flashcards'}
                  {tab === 'quiz' && 'MCQ Quiz'}
                  {tab === 'questions' && 'Exam Qs'}
                  {tab === 'explain' && 'Explainer'}
                </button>
              ))}
            </div>

            {/* Tab content area */}
            <div className="min-h-[300px]">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center h-[240px] gap-4">
                  <div className="w-10 h-10 border-[3px] border-glass-border border-t-primary rounded-full animate-spin" />
                  <span className="text-xs text-muted animate-pulse">
                    StudyBuddy AI is thinking...
                  </span>
                </div>
              ) : (
                <>
                  {/* TAB 1: SUMMARY */}
                  {activePanelTab === 'summary' && (
                    <div className="flex flex-col gap-4">
                      {activeNote.summary ? (
                        <div className="whitespace-pre-line text-sm leading-relaxed py-2 text-main">
                          {activeNote.summary}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <Layers size={32} className="text-muted mx-auto mb-3 opacity-60" />
                          <p className="text-xs text-muted mb-4">
                            Generate an AI-powered summary outlining key concepts and definitions from this document.
                          </p>
                          <button onClick={() => generateAIFeature('summary')} className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 mx-auto shadow shadow-primary/20 hover:scale-105">
                            <Sparkles size={14} />
                            <span>Generate Summary</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: FLASHCARDS */}
                  {activePanelTab === 'flashcards' && (
                    <div className="flex flex-col gap-4">
                      {activeNote.flashcards && activeNote.flashcards.length > 0 ? (
                        <div className="flex flex-col items-center gap-5 mt-3">
                          <div 
                            className="perspective-[1000px] w-full h-[220px] cursor-pointer"
                            onClick={() => setIsCardFlipped(!isCardFlipped)}
                          >
                            <div className={`relative w-full h-full text-center transition-transform duration-500 transform-style-3d ${isCardFlipped ? 'rotate-y-180' : ''}`}>
                              {/* Front */}
                              <div className="absolute w-full h-full backface-hidden rounded-md p-6 flex flex-col items-center justify-center bg-white/[0.04] dark:bg-white/[0.04] light:bg-white/85 border border-glass-border shadow-glass">
                                <span className="text-[10px] uppercase tracking-wider text-primary-hover mb-4">Question {currentCardIndex + 1}</span>
                                <p className="text-base font-medium leading-relaxed text-main">
                                  {activeNote.flashcards[currentCardIndex].front}
                                </p>
                                <span className="text-[10px] text-muted mt-auto">
                                  Click to flip card
                                </span>
                              </div>
                              {/* Back */}
                              <div className="absolute w-full h-full backface-hidden rounded-md p-6 flex flex-col items-center justify-center bg-primary/10 border border-glass-focus shadow-glass rotate-y-180">
                                <span className="text-[10px] uppercase tracking-wider text-secondary mb-4">Answer</span>
                                <p className="text-base font-medium leading-relaxed text-main">
                                  {activeNote.flashcards[currentCardIndex].back}
                                </p>
                                <span className="text-[10px] text-muted mt-auto">
                                  Click to flip back
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Deck Navigators */}
                          <div className="flex items-center gap-5">
                            <button 
                              className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus rounded-full p-2 disabled:opacity-40 transition-colors"
                              disabled={currentCardIndex === 0}
                              onClick={() => {
                                setIsCardFlipped(false);
                                setTimeout(() => setCurrentCardIndex(prev => prev - 1), 150);
                              }}
                            >
                              <ChevronLeft size={18} />
                            </button>
                            <span className="text-sm font-semibold text-main">
                              {currentCardIndex + 1} / {activeNote.flashcards.length}
                            </span>
                            <button 
                              className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus rounded-full p-2 disabled:opacity-40 transition-colors"
                              disabled={currentCardIndex === activeNote.flashcards.length - 1}
                              onClick={() => {
                                setIsCardFlipped(false);
                                setTimeout(() => setCurrentCardIndex(prev => prev + 1), 150);
                              }}
                            >
                              <ChevronRight size={18} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <BookMarked size={32} className="text-muted mx-auto mb-3 opacity-60" />
                          <p className="text-xs text-muted mb-4">
                            Generate dynamic, double-sided study flashcards for quick active recall training.
                          </p>
                          <button onClick={() => generateAIFeature('flashcards')} className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 mx-auto shadow shadow-primary/20 hover:scale-105">
                            <Sparkles size={14} />
                            <span>Generate Flashcards</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: MCQ QUIZZES */}
                  {activePanelTab === 'quiz' && (
                    <div className="flex flex-col gap-4">
                      {activeNote.quiz && activeNote.quiz.length > 0 ? (
                        <div className="flex flex-col gap-4">
                          {!quizFinished ? (
                            <>
                              {/* Header Progress indicator */}
                              <div className="text-xs text-muted flex justify-between">
                                <span>Question {currentQuizIndex + 1} of {activeNote.quiz.length}</span>
                                <span>Score: {quizScore}</span>
                              </div>
                              <div className="h-1.5 w-full bg-white/5 rounded overflow-hidden">
                                <div 
                                  className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                                  style={{ width: `${((currentQuizIndex + 1) / activeNote.quiz.length) * 100}%` }}
                                />
                              </div>

                              {/* Question title */}
                              <h3 className="text-base font-semibold leading-snug my-2 text-main">
                                {activeNote.quiz[currentQuizIndex].question}
                              </h3>

                              {/* MCQ Option buttons */}
                              <div className="flex flex-col gap-2.5">
                                {activeNote.quiz[currentQuizIndex].options.map((opt, oIdx) => {
                                  const correctIdx = activeNote.quiz![currentQuizIndex].answerIndex;
                                  const isSelected = selectedQuizOption === oIdx;
                                  const isCorrect = oIdx === correctIdx;
                                  
                                  let btnClasses = 'text-left px-4 py-3 rounded border border-glass-border bg-white/[0.02] text-main text-sm cursor-pointer transition-all hover:bg-white/[0.06] hover:border-glass-focus disabled:opacity-75';
                                  if (selectedQuizOption !== null) {
                                    if (isCorrect) btnClasses = 'text-left px-4 py-3 rounded border !border-success bg-success/15 text-success font-semibold text-sm';
                                    else if (isSelected) btnClasses = 'text-left px-4 py-3 rounded border !border-error bg-error/15 text-error font-semibold text-sm';
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      onClick={() => handleSelectQuizOption(oIdx, correctIdx)}
                                      className={btnClasses}
                                      disabled={selectedQuizOption !== null}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Next Button */}
                              {selectedQuizOption !== null && (
                                <button 
                                  onClick={handleNextQuizQuestion} 
                                  className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 shadow-md shadow-primary/20 hover:scale-105 mt-2"
                                >
                                  {currentQuizIndex + 1 === activeNote.quiz.length ? 'Finish Quiz' : 'Next Question'}
                                </button>
                              )}
                            </>
                          ) : (
                            // Score Board
                            <div className="text-center py-6 flex flex-col items-center gap-2">
                              <FileCheck size={48} className="text-success mx-auto" />
                              <h3 className="text-lg font-bold text-main">Quiz Completed!</h3>
                              <p className="text-xs text-muted">
                                You scored <strong>{quizScore}</strong> out of <strong>{activeNote.quiz.length}</strong> correct!
                              </p>
                              <div className="text-4xl font-extrabold text-primary-hover my-4">
                                {Math.round((quizScore / activeNote.quiz.length) * 100)}%
                              </div>
                              <button 
                                onClick={() => {
                                  setCurrentQuizIndex(0);
                                  setSelectedQuizOption(null);
                                  setQuizScore(0);
                                  setQuizFinished(false);
                                }}
                                className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-5 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 shadow shadow-primary/20 hover:scale-105"
                              >
                                Retake Quiz
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <HelpCircle size={32} className="text-muted mx-auto mb-3 opacity-60" />
                          <p className="text-xs text-muted mb-4">
                            Generate custom multiple-choice quizzes to test your memory and understanding.
                          </p>
                          <button onClick={() => generateAIFeature('quiz')} className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 mx-auto shadow shadow-primary/20 hover:scale-105">
                            <Sparkles size={14} />
                            <span>Generate Quiz</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: EXAM QUESTIONS */}
                  {activePanelTab === 'questions' && (
                    <div className="flex flex-col gap-4">
                      {activeNote.questions && activeNote.questions.length > 0 ? (
                        <div className="flex flex-col gap-3 mt-1.5">
                          {activeNote.questions.map((q, idx) => (
                            <details key={idx} className="border border-glass-border rounded-md bg-white/[0.01] hover:bg-white/[0.02] transition-all p-4">
                              <summary className="font-semibold text-sm cursor-pointer outline-none select-none text-main">
                                {q.question}
                              </summary>
                              <p className="mt-3 text-sm text-muted border-t border-glass-border pt-3 leading-relaxed">
                                {q.answer}
                              </p>
                            </details>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <QuestionIcon size={32} className="text-muted mx-auto mb-3 opacity-60" />
                          <p className="text-xs text-muted mb-4">
                            Generate a bank of high-yield exam questions along with standard textbook model answers.
                          </p>
                          <button onClick={() => generateAIFeature('questions')} className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2 font-semibold text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all duration-200 mx-auto shadow shadow-primary/20 hover:scale-105">
                            <Sparkles size={14} />
                            <span>Generate Exam Qs</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: CONCEPT EXPLAINER */}
                  {activePanelTab === 'explain' && (
                    <div className="flex flex-col gap-4 mt-1.5">
                      <form onSubmit={handleExplainConcept} className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Type a concept (e.g., Photosynthesis)..." 
                          className="grow bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-3 py-2.5 text-main text-sm transition-all focus:border-glass-focus outline-none"
                          value={conceptQuery}
                          onChange={(e) => setConceptQuery(e.target.value)}
                        />
                        <button type="submit" className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm px-4 py-2.5 font-semibold text-xs cursor-pointer flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5">
                          Explain
                        </button>
                      </form>

                      {explanation ? (
                        <div className="flex flex-col gap-3">
                          {/* Simple explanation */}
                          <div className="border border-glass-border rounded-md bg-white/[0.01] p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1.5 text-success">
                              👶 Simple Explanation (For a 10yo)
                            </h4>
                            <p className="text-sm leading-relaxed text-main">{explanation.simple}</p>
                          </div>
                          {/* Detailed Explanation */}
                          <div className="border border-glass-border rounded-md bg-white/[0.01] p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1.5 text-primary-hover">
                              🔬 Academic Explanation
                            </h4>
                            <p className="text-sm leading-relaxed text-main">{explanation.detailed}</p>
                          </div>
                          {/* Analogy */}
                          <div className="border border-glass-border rounded-md bg-white/[0.01] p-4">
                            <h4 className="text-[10px] font-bold uppercase tracking-wider mb-1.5 text-warning">
                              💡 Real-World Analogy
                            </h4>
                            <p className="text-sm leading-relaxed text-main">{explanation.analogy}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted text-center py-6">
                          🔍 Type a term and click explain to break it down into simple concepts.
                        </p>
                      )}
                    </div>
                  )}

                </>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 h-full min-h-[350px] p-8 text-center">
            <Cpu size={48} className="text-primary opacity-60 animate-pulse" />
            <h3 className="font-semibold text-base text-main">No Active Note Selected</h3>
            <p className="text-xs text-muted">
              Select a note card from the catalog to activate the AI study assistant panel.
            </p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
