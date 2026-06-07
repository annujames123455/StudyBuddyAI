'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  MessageSquare, 
  Sparkles, 
  FileText, 
  Globe, 
  User, 
  Cpu,
  Bot
} from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { isFirebaseConfigured, mockDb, db } from '@/lib/firebase';

interface NoteType {
  id: string;
  name: string;
  textContent: string;
}

interface MessageType {
  role: 'user' | 'assistant';
  content: string;
}

export default function AiChatPage() {
  const [notes, setNotes] = useState<NoteType[]>([]);
  const [selectedNote, setSelectedNote] = useState<NoteType | null>(null);
  
  const [messages, setMessages] = useState<MessageType[]>([
    { 
      role: 'assistant', 
      content: '👋 Hi there! I am your StudyBuddy AI tutor. Select a note from the sidebar to ask questions about it, or chat with me generally!' 
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Suggestions for quick prompting
  const suggestions = [
    'Summarize this document in 3 sentences.',
    'What are the key terms defined here?',
    'Create an exam question based on this.',
    'Explain the main formulas or processes.'
  ];

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, chatLoading]);

  // Load notes list on mount
  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const activeDb = isFirebaseConfigured ? db : mockDb;
        const docs = await activeDb.getDocs('notes');
        setNotes(docs);
      } catch (e) {
        console.error(e);
      }
    };
    fetchNotes();
  }, []);

  const handleSendMessage = async (messageText: string) => {
    if (!messageText.trim() || chatLoading) return;

    const userMsg: MessageType = { role: 'user', content: messageText };
    setMessages(prev => [...prev, userMsg]);
    setInputVal('');
    setChatLoading(true);

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          text: selectedNote ? selectedNote.textContent : '',
          message: messageText,
          history: messages.slice(-10) // Send last 10 messages for memory context
        })
      });

      if (!response.ok) {
        throw new Error();
      }

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer }]);
    } catch {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: '⚠️ Oops! I ran into an error connecting to my AI core. Please check your network and Gemini API key settings.' 
      }]);
    } finally {
      setChatLoading(false);
    }
  };


  return (
    <div className="grid grid-cols-12 gap-6 w-full h-[calc(100vh-12rem)] min-h-[500px] items-start">
      {/* SIDEBAR: Note Selector for context */}
      <GlassCard className="col-span-12 lg:col-span-4 flex flex-col gap-4 h-full">
        <h3 className="text-lg font-semibold flex items-center gap-1.5">
          <Sparkles size={18} className="text-primary" />
          <span>Chat Context</span>
        </h3>
        <p className="text-xs text-muted">
          Select a note to make the AI answer questions specifically based on its text.
        </p>

        {/* Global Option */}
        <div 
          onClick={() => setSelectedNote(null)}
          className={`flex items-center gap-2.5 p-3 rounded-sm border cursor-pointer text-sm transition-all duration-200 truncate ${
            selectedNote === null 
              ? 'bg-primary/10 border-glass-focus text-primary-hover font-semibold' 
              : 'border-glass-border bg-white/[0.01] hover:bg-primary/10 hover:border-glass-focus'
          }`}
        >
          <Globe size={16} className="text-accent" />
          <span>Global Assistant</span>
        </div>

        <div className="flex items-center text-center text-muted text-xs my-2 before:content-[''] before:grow before:border-b before:border-glass-border before:mr-2 after:content-[''] after:grow after:border-b after:border-glass-border after:ml-2">or notes</div>

        {/* Notes list */}
        <div className="flex flex-col gap-2 overflow-y-auto grow animate-none">
          {notes.length === 0 ? (
            <p className="text-center text-xs text-muted py-4">
              No notes uploaded yet.
            </p>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                onClick={() => setSelectedNote(note)}
                className={`flex items-center gap-2.5 p-3 rounded-sm border cursor-pointer text-sm transition-all duration-200 truncate ${
                  selectedNote?.id === note.id 
                    ? 'bg-primary/10 border-glass-focus text-primary-hover font-semibold' 
                    : 'border-glass-border bg-white/[0.01] hover:bg-primary/10 hover:border-glass-focus'
                }`}
                title={note.name}
              >
                <FileText size={16} className="text-primary" />
                <span>{note.name}</span>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* MAIN CHAT INTERFACE */}
      <GlassCard className="col-span-12 lg:col-span-8 flex flex-col justify-between h-full relative" style={{ padding: 0 }}>
        {/* Active context bar */}
        <div className="px-5 py-4 border-b border-glass-border flex items-center justify-between bg-white/[0.01]">
          <div className="flex items-center gap-2.5">
            <Bot size={22} className="text-primary-hover" />
            <div>
              <h4 className="font-semibold text-sm">StudyBuddy Tutor</h4>
              <span className="text-xs text-muted">
                {selectedNote ? `Answering based on: ${selectedNote.name}` : 'General knowledge chat'}
              </span>
            </div>
          </div>
        </div>

        {/* Messages feed */}
        <div className="grow overflow-y-auto flex flex-col gap-4 p-5">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div 
                key={idx} 
                className={`max-w-[75%] p-4 rounded-md text-sm leading-relaxed transition-all flex flex-col ${
                  isUser 
                    ? 'self-end bg-gradient-to-r from-primary to-secondary text-white rounded-br-none' 
                    : 'self-start bg-white/[0.03] dark:bg-white/[0.03] light:bg-white/85 border border-glass-border text-main rounded-bl-none'
                }`}
              >
                {/* Bubble Icon Header */}
                <div className={`flex items-center gap-1.5 text-[10px] opacity-60 mb-1.5 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}>
                  {isUser ? (
                    <>
                      <span>You</span>
                      <User size={12} />
                    </>
                  ) : (
                    <>
                      <Cpu size={12} />
                      <span>StudyBuddy AI</span>
                    </>
                  )}
                </div>
                {/* Text Content */}
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </div>
              </div>
            );
          })}
          
          {/* Chat Loader */}
          {chatLoading && (
            <div className="max-w-[75%] p-4 rounded-md text-sm leading-relaxed transition-all flex flex-col self-start bg-white/[0.03] dark:bg-white/[0.03] light:bg-white/85 border border-glass-border text-main rounded-bl-none animate-none">
              <div className="flex items-center gap-1.5 text-[10px] opacity-60 mb-1.5 justify-start">
                <Cpu size={12} />
                <span>StudyBuddy AI</span>
              </div>
              <div className="flex items-center gap-1 py-1">
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion pills (only if context selected) */}
        {selectedNote && messages.length === 1 && (
          <div className="flex flex-wrap gap-2 px-5 pb-3 overflow-x-auto">
            {suggestions.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(sug)}
                className="border border-glass-border bg-glass-bg text-main hover:bg-glass-hover hover:border-glass-focus hover:shadow-none rounded-full px-3 py-1.5 text-xs transition-all duration-200"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {/* Input box */}
        <div className="flex gap-3 p-4 border-t border-glass-border">
          <input 
            type="text" 
            placeholder={selectedNote ? "Ask about this note..." : "Ask me anything generally..."}
            className="grow bg-white/[0.03] dark:bg-white/[0.03] light:bg-black/[0.02] border border-glass-border rounded-sm px-4 py-2.5 text-main text-sm transition-all focus:border-glass-focus outline-none"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputVal)}
            disabled={chatLoading}
          />
          <button 
            onClick={() => handleSendMessage(inputVal)} 
            className="bg-gradient-to-r from-primary to-secondary text-white rounded-sm p-3 font-semibold text-sm cursor-pointer flex items-center justify-center gap-2 transition-all duration-200 shadow-md shadow-primary/20 hover:-translate-y-0.5"
            disabled={chatLoading || !inputVal.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </GlassCard>
    </div>
  );
}
