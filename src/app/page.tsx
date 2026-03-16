'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo, memo } from 'react';
import { 
  Mic, Plus, Calendar as CalendarIcon, Cloud, Play, Pause, X, Trash2, 
  Check, Volume2, Upload, Download, FileText, Moon, Sun, Edit3, Palette,
  ChevronRight, Sparkles, CheckCircle2, Droplet, Leaf, Heart, Star, Zap, Flame
} from 'lucide-react';
import { useNotesStore, ThemeType } from '@/lib/store';
import { Note } from '@/lib/db-notes';
import { AudioRecorder, formatDuration } from '@/lib/audio-recorder';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

// Extended Theme configurations with more themes
const themes: Record<ThemeType, { bg: string; card: string; text: string; accent: string }> = {
  light: { bg: 'from-[#5A8DFF] to-[#4A7DFF]', card: 'bg-white', text: 'text-[#2D2B52]', accent: '#4A7DFF' },
  dark: { bg: 'from-[#1a1a2e] to-[#16213e]', card: 'bg-[#1f2937]', text: 'text-gray-100', accent: '#6366f1' },
  sepia: { bg: 'from-[#d4a574] to-[#c4956a]', card: 'bg-[#faf3e8]', text: 'text-[#5c4b37]', accent: '#b8956a' },
  ocean: { bg: 'from-[#0077b6] to-[#0096c7]', card: 'bg-[#f0f7fa]', text: 'text-[#1a3a4a]', accent: '#0096c7' },
  forest: { bg: 'from-[#2d6a4f] to-[#40916c]', card: 'bg-[#f5f9f6]', text: 'text-[#1b4332]', accent: '#40916c' },
  sunset: { bg: 'from-[#ff6b6b] to-[#ee5a24]', card: 'bg-[#fff5f5]', text: 'text-[#c0392b]', accent: '#e74c3c' },
  lavender: { bg: 'from-[#9b59b6] to-[#8e44ad]', card: 'bg-[#faf5ff]', text: 'text-[#6c3483]', accent: '#9b59b6' },
  mint: { bg: 'from-[#1abc9c] to-[#16a085]', card: 'bg-[#f0fff4]', text: 'text-[#1e8449]', accent: '#27ae60' },
  rose: { bg: 'from-[#e84393] to-[#d63384]', card: 'bg-[#fff0f5]', text: 'text-[#9b2c5c]', accent: '#e84393' },
  midnight: { bg: 'from-[#2c3e50] to-[#1a252f]', card: 'bg-[#34495e]', text: 'text-[#ecf0f1]', accent: '#3498db' },
};

const tabColors = {
  notes: { bg: 'bg-[#D1E2C4]', text: 'text-[#2D2B52]' },
  ideas: { bg: 'bg-[#F1A7A9]', text: 'text-[#2D2B52]' },
  journal: { bg: 'bg-[#A8C4D9]', text: 'text-[#2D2B52]' },
  projects: { bg: 'bg-[#E8D5A5]', text: 'text-[#2D2B52]' },
  uploads: { bg: 'bg-[#C4B5FD]', text: 'text-[#2D2B52]' },
  settings: { bg: 'bg-[#3D3B5C]', text: 'text-white' },
};

// Long press hook
function useLongPress(onMultiSelect: () => void, isMultiSelectMode: boolean, ms = 400) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const start = useCallback(() => {
    timerRef.current = setTimeout(() => {
      if (!isMultiSelectMode) {
        onMultiSelect();
      }
    }, ms);
  }, [onMultiSelect, isMultiSelectMode, ms]);
  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);
  return { onMouseDown: start, onMouseUp: stop, onMouseLeave: stop, onTouchStart: start, onTouchEnd: stop };
}

// Main App Component
export default function GravityNotesApp() {
  const { activeSection, setActiveSection, loadNotes, loadDatesWithNotes, theme, isLoading } = useNotesStore();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadNotes('notes');
    loadDatesWithNotes();
  }, [loadNotes, loadDatesWithNotes]);

  // Handle section change with smooth transition
  const handleSectionChange = useCallback((section: typeof activeSection) => {
    if (section === activeSection) return;
    
    // Start exit animation
    setIsTransitioning(true);
    
    // After brief fade out, switch content
    setTimeout(() => {
      setActiveSection(section);
      // Start enter animation
      setIsTransitioning(false);
    }, 120);
  }, [activeSection, setActiveSection]);

  const tabs = [
    { id: 'notes' as const, label: 'Notes', emoji: '📝' },
    { id: 'ideas' as const, label: 'Ideas', emoji: '💡' },
    { id: 'journal' as const, label: 'Journal', emoji: '📖' },
    { id: 'projects' as const, label: 'Projects', emoji: '🚀' },
    { id: 'uploads' as const, label: 'Uploads', emoji: '📁' },
    { id: 'settings' as const, label: 'Settings', emoji: '⚙️' },
  ];

  const currentTheme = themes[theme];

  if (isLoading) {
    return (
      <div className={`min-h-screen bg-gradient-to-br ${currentTheme.bg} flex items-center justify-center`}>
        <div className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={`min-h-[100dvh] bg-gradient-to-br ${currentTheme.bg} flex items-center justify-center sm:p-2 transition-all duration-500`}>
      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes waveMove {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.6); }
        }
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0.5; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-float { animation: float 2s ease-in-out infinite; }
        .note-card { transition: all 0.2s ease; }
        .note-card:active { transform: scale(0.98); }
        .btn-bounce { transition: all 0.15s ease; }
        .btn-bounce:active { transform: scale(0.92); }
        .modal-overlay { animation: fadeIn 0.2s ease-out; }
        .modal-content { animation: slideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .content-transition {
          transition: opacity 0.12s ease-out, transform 0.12s ease-out;
        }
        .content-enter { 
          animation: fadeSlideIn 0.2s ease-out forwards;
        }
      `}</style>
      
      <div className={`w-full sm:max-w-[400px] h-[100dvh] sm:h-[92vh] sm:max-h-[850px] ${currentTheme.card} sm:rounded-[32px] shadow-2xl relative overflow-hidden`}>
        
        {/* Left Tabs */}
        <div className="absolute left-0 top-0 w-12 h-full flex flex-col py-14 z-30">
          {tabs.map((tab) => {
            const isActive = activeSection === tab.id;
            const colors = tabColors[tab.id];
            return (
              <button
                key={tab.id}
                onClick={() => handleSectionChange(tab.id)}
                className={`flex-1 flex items-center justify-center cursor-pointer relative transition-all duration-200
                  btn-bounce ${colors.bg} ${colors.text}
                  ${isActive ? 'w-14 rounded-r-2xl shadow-lg' : 'w-12 rounded-r-xl opacity-80 hover:opacity-100'}`}
              >
                <span className="transform -rotate-90 whitespace-nowrap font-bold text-[10px] tracking-wider flex items-center gap-1">
                  <span className="text-xs">{tab.emoji}</span>
                  <span>{tab.label}</span>
                </span>
                {isActive && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-white/60 rounded-l-full shadow-sm" />
                )}
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div className={`absolute inset-0 pl-14 ${currentTheme.card}`}>
          {/* Scrollable content area with smooth transition */}
          <div 
            ref={contentRef}
            key={activeSection}
            className={`h-full overflow-y-auto overflow-x-hidden px-4 pt-12 pb-28 no-scrollbar content-transition
              ${isTransitioning ? 'opacity-0' : 'opacity-100 content-enter'}`}
          >
            <Header />
            <div className="mt-3">
              <Content />
            </div>
          </div>
        </div>

        {/* FIXED Floating Action Buttons - Pinned to card bottom-right, always visible */}
        <div className="absolute bottom-5 right-4 flex items-center gap-2.5 z-[100]">
          {activeSection !== 'settings' && (
            <>
              <VoiceRecordButton />
              <AddNoteButton />
            </>
          )}
        </div>
        
        {/* Note Editor Modal */}
        <NoteEditorModal />
      </div>
    </div>
  );
}

// Header Component
const Header = memo(function Header() {
  const { activeSection, datesWithNotes, setSelectedDate, selectedDate, loadNotes, loadNotesByDate, theme } = useNotesStore();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const currentTheme = themes[theme];
  
  const today = new Date();
  const monthYear = today.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const dayName = today.toLocaleDateString('en-US', { weekday: 'short' });
  const dayNum = today.getDate();

  const titles = {
    notes: { sub: 'All your', main: 'Notes' },
    ideas: { sub: 'Creative', main: 'Ideas' },
    journal: { sub: 'Daily', main: 'Journal' },
    projects: { sub: 'Active', main: 'Projects' },
    uploads: { sub: 'Uploaded', main: 'Files' },
    settings: { sub: 'App', main: 'Settings' }
  };

  const { sub, main } = titles[activeSection];

  const handleDateSelect = useCallback((date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      loadNotesByDate(date);
    } else {
      setSelectedDate(null);
      loadNotes(activeSection as Note['section']);
    }
    setCalendarOpen(false);
  }, [setSelectedDate, loadNotesByDate, loadNotes, activeSection]);

  return (
    <div className="mb-3">
      <div className="flex justify-between items-start mb-1">
        <div>
          {activeSection !== 'settings' ? (
            <>
              <p className={`text-xs font-semibold ${currentTheme.text} opacity-60`}>{monthYear}</p>
              <h1 className={`text-5xl font-serif ${currentTheme.text} tracking-tight`}>
                {dayNum}<span className="text-2xl">.{dayName}</span>
              </h1>
            </>
          ) : (
            <>
              <p className={`text-sm font-semibold ${currentTheme.text} mb-0.5`}>{sub}</p>
              <h1 className={`text-4xl font-serif ${currentTheme.text}`}>{main}</h1>
            </>
          )}
        </div>
        
        {activeSection !== 'settings' && (
          <div className="flex gap-1">
            <button className={`p-2.5 rounded-xl hover:bg-black/5 btn-bounce ${currentTheme.text}`}>
              <Cloud className="opacity-50" size={20} />
            </button>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <button className={`p-2.5 rounded-xl hover:bg-black/5 btn-bounce ${currentTheme.text}`}>
                  <CalendarIcon size={20} />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-50" align="end">
                <Calendar
                  mode="single"
                  selected={selectedDate || undefined}
                  onSelect={handleDateSelect}
                  modifiers={{ hasNote: Array.from(datesWithNotes).map(d => new Date(d)) }}
                  modifiersStyles={{ hasNote: { background: 'linear-gradient(135deg, #4A7DFF22, #4A7DFF11)', borderRadius: '50%' } }}
                />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>
      <div className={`w-full h-[2px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10 mt-3 rounded-full`} />
    </div>
  );
});

// Content Component
const Content = memo(function Content() {
  const { activeSection, notes, isLoading, selectedDate, theme, selectedNotes, isMultiSelectMode } = useNotesStore();
  const currentTheme = themes[theme];

  if (activeSection === 'settings') return <SettingsContent />;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-40">
        <div className="w-8 h-8 border-2 border-current/20 border-t-current rounded-full animate-spin" />
        <p className={`mt-3 text-sm ${currentTheme.text} opacity-50`}>Loading...</p>
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-400/20 to-blue-400/20 flex items-center justify-center mb-3">
          <Sparkles className={`${currentTheme.text} opacity-50`} size={28} />
        </div>
        <p className={`${currentTheme.text} opacity-60 font-medium text-lg`}>No entries yet</p>
        <p className={`text-sm ${currentTheme.text} opacity-40 mt-1`}>Tap + to create your first note</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {selectedDate && (
        <div className={`flex items-center gap-2 text-sm ${currentTheme.text} opacity-50 mb-3 p-2 rounded-xl bg-black/5`}>
          <CalendarIcon size={14} />
          <span>{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
        </div>
      )}
      
      {/* Multi-select toolbar */}
      {isMultiSelectMode && (
        <div className="p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-2xl mb-3 border border-blue-500/20 modal-content">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-blue-500" />
              <span className="text-sm text-blue-600 font-semibold">{selectedNotes.length} selected</span>
            </div>
            <button 
              onClick={() => useNotesStore.getState().selectAllNotes()}
              className="text-xs text-blue-500 px-3 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 btn-bounce font-medium"
            >
              Select All
            </button>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => useNotesStore.getState().clearMultiSelect()}
              className="flex-1 text-xs text-gray-600 py-2 rounded-lg bg-white/70 hover:bg-white btn-bounce font-medium"
            >
              Cancel
            </button>
            <button 
              onClick={async () => {
                const count = selectedNotes.length;
                for (const id of selectedNotes) {
                  await useNotesStore.getState().deleteNote(id);
                }
                useNotesStore.getState().clearMultiSelect();
                toast.success(`${count} notes deleted`);
              }}
              className="flex-1 text-xs text-white py-2 rounded-lg bg-red-500 hover:bg-red-600 btn-bounce font-medium"
            >
              Delete ({selectedNotes.length})
            </button>
          </div>
        </div>
      )}
      
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  );
});

// Note Card Component
const NoteCard = memo(function NoteCard({ note }: { note: Note }) {
  const { theme, selectedNotes, isMultiSelectMode, toggleNoteSelection, openNoteEditor, enterMultiSelectMode, toggleNoteSelectionOnly } = useNotesStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentTheme = themes[theme];
  const isSelected = selectedNotes.includes(note.id);

  const dateStr = useMemo(() => {
    const noteDate = new Date(note.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (noteDate.toDateString() === today.toDateString()) {
      return noteDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } else if (noteDate.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return noteDate.toLocaleDateString('en-US', { weekday: 'short' });
  }, [note.createdAt]);

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (audioRef.current && note.audioBlob) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleTap = () => {
    if (isMultiSelectMode) {
      toggleNoteSelection(note.id);
    } else {
      openNoteEditor(note);
    }
  };

  const longPress = useLongPress(
    () => {
      enterMultiSelectMode();
      toggleNoteSelectionOnly(note.id);
    },
    isMultiSelectMode,
    400
  );

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleNoteSelection(note.id);
  };

  return (
    <div
      onClick={handleTap}
      {...longPress}
      className={`note-card relative p-3.5 rounded-2xl cursor-pointer ${currentTheme.card}
        ${isSelected ? 'ring-2 ring-offset-2 scale-[1.02]' : 'hover:shadow-md'}
        ${isMultiSelectMode ? 'pl-12' : ''} shadow-sm border border-black/5`}
      style={{ borderColor: isSelected ? themes[theme].accent + '40' : undefined }}
    >
      {isMultiSelectMode && (
        <button 
          onClick={handleSelect}
          className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all btn-bounce"
          style={{ 
            borderColor: isSelected ? themes[theme].accent : '#ccc',
            background: isSelected ? themes[theme].accent : 'transparent'
          }}
        >
          {isSelected && <Check className="text-white" size={14} />}
        </button>
      )}
      
      <div className="flex justify-between items-start mb-1.5">
        <h3 className={`font-bold ${currentTheme.text} text-base truncate flex-1 mr-2`}>
          {note.title || 'Untitled'}
          {note.type === 'uploaded' && <FileText size={12} className="inline ml-1.5 opacity-40" />}
          {note.type === 'voice' && <Mic size={12} className="inline ml-1.5 opacity-40" />}
        </h3>
        <span className="text-xs text-gray-400 font-medium shrink-0">{dateStr}</span>
      </div>
      
      {note.type === 'voice' && note.audioBlob ? (
        <VoicePlayer note={note} isPlaying={isPlaying} onPlay={handlePlay} audioRef={audioRef} onEnded={() => setIsPlaying(false)} />
      ) : (
        <p className={`text-sm ${currentTheme.text} opacity-60 line-clamp-2 leading-relaxed`}>{note.content}</p>
      )}
    </div>
  );
});

// Voice Player Component
const VoicePlayer = memo(function VoicePlayer({ 
  note, isPlaying, onPlay, audioRef, onEnded 
}: { 
  note: Note; 
  isPlaying: boolean; 
  onPlay: (e: React.MouseEvent) => void; 
  audioRef: React.RefObject<HTMLAudioElement | null>;
  onEnded: () => void;
}) {
  const audioUrl = useMemo(() => note.audioBlob ? URL.createObjectURL(note.audioBlob) : '', [note.audioBlob]);
  
  useEffect(() => {
    return () => { if (audioUrl) URL.revokeObjectURL(audioUrl); };
  }, [audioUrl]);

  const duration = note.audioDuration ? formatDuration(note.audioDuration) : '00:00';

  return (
    <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-2.5 flex items-center gap-2.5 border border-gray-200/50">
      {audioUrl && <audio ref={audioRef} src={audioUrl} onEnded={onEnded} preload="metadata" />}
      
      <button onClick={onPlay} className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FFB347] to-[#FFA500] flex items-center justify-center text-white shrink-0 shadow-md btn-bounce shadow-orange-500/30">
        {isPlaying ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
      </button>
      
      <div className="flex-1 flex items-center gap-[3px] h-5">
        {[3, 5, 4, 7, 6, 4, 8, 5, 3, 6, 4, 5, 7, 3, 5, 4, 6, 8, 4, 3].map((h, i) => (
          <div 
            key={i} 
            className="flex-1 bg-gradient-to-t from-[#2D2B52] to-[#4A4A7A] rounded-full origin-bottom"
            style={{ 
              height: `${h * 10}%`, 
              animation: isPlaying ? `waveMove 0.4s ease-in-out infinite ${i * 0.05}s` : 'none',
              opacity: isPlaying ? 0.8 : 0.4
            }}
          />
        ))}
      </div>
      
      <div className="flex items-center gap-1 shrink-0">
        <Volume2 size={10} className="text-[#2D2B52] opacity-40" />
        <span className="text-[10px] font-bold text-[#2D2B52] opacity-60">{duration}</span>
      </div>
    </div>
  );
});

// Voice Record Button - Fixed position
function VoiceRecordButton() {
  const [isRecording, setIsRecording] = useState(false);
  const [showNameDialog, setShowNameDialog] = useState(false);
  const [voiceTitle, setVoiceTitle] = useState('');
  const [recorder] = useState(() => new AudioRecorder());
  const [duration, setDuration] = useState(0);
  const [waveformData, setWaveformData] = useState<number[]>([]);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const { createNote, activeSection, theme } = useNotesStore();
  const currentTheme = themes[theme];

  const handleClick = async () => {
    if (isRecording) {
      const blob = await recorder.stop();
      if (blob) {
        setPendingBlob(blob);
        setVoiceTitle(`Voice Note ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`);
        setShowNameDialog(true);
      }
      setIsRecording(false);
      setDuration(0);
      setWaveformData([]);
    } else {
      try {
        await recorder.start((state) => {
          setDuration(state.duration);
          setWaveformData(state.waveformData);
        });
        setIsRecording(true);
      } catch {
        toast.error('Microphone access denied');
      }
    }
  };

  const handleSaveVoice = async () => {
    if (pendingBlob) {
      await createNote({
        title: voiceTitle.trim() || `Voice Note ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`,
        content: '',
        type: 'voice',
        audioBlob: pendingBlob,
        audioDuration: duration,
        section: activeSection as Note['section'],
      });
      toast.success('Voice note saved');
    }
    setShowNameDialog(false);
    setPendingBlob(null);
    setVoiceTitle('');
  };

  return (
    <>
      <button 
        onClick={handleClick}
        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg btn-bounce bg-gradient-to-br
          ${isRecording 
            ? 'from-red-500 to-red-600 shadow-red-500/40' 
            : 'from-[#FFB347] to-[#FFA500] shadow-orange-500/40'}`}
      >
        {isRecording ? (
          <div className="flex items-center gap-[2px] h-5">
            {waveformData.slice(0, 5).map((h, i) => (
              <div key={i} className="w-[3px] bg-white rounded-full" style={{ height: Math.max(6, h * 5) }} />
            ))}
          </div>
        ) : (
          <Mic className={currentTheme.text} size={20} />
        )}
      </button>

      {showNameDialog && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 modal-overlay" onClick={() => setShowNameDialog(false)}>
          <div className={`${currentTheme.card} rounded-3xl p-5 w-full max-w-xs shadow-2xl modal-content`} onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FFB347] to-[#FFA500] flex items-center justify-center">
                <Mic className="text-white" size={20} />
              </div>
              <div>
                <h3 className={`${currentTheme.text} font-bold text-lg`}>Voice Note</h3>
                <p className="text-xs text-gray-400">Give it a name</p>
              </div>
            </div>
            <Input value={voiceTitle} onChange={(e) => setVoiceTitle(e.target.value)} placeholder="Enter title..." className="mb-4 h-12" autoFocus />
            <div className="flex gap-2">
              <button onClick={() => setShowNameDialog(false)} className={`flex-1 py-3 rounded-xl font-medium ${currentTheme.text} bg-gray-100 btn-bounce`}>Cancel</button>
              <button onClick={handleSaveVoice} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#3D3B5C] to-[#4A4878] text-white font-medium btn-bounce shadow-lg">Save</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Add Note Button - Fixed position
function AddNoteButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const { createNote, activeSection, theme } = useNotesStore();
  const currentTheme = themes[theme];

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) {
      toast.error('Add a title or content');
      return;
    }
    await createNote({
      title: title.trim() || 'Untitled',
      content: content.trim(),
      type: 'text',
      section: activeSection as Note['section'],
    });
    setTitle('');
    setContent('');
    setIsOpen(false);
    toast.success('Note saved locally');
  };

  if (!isOpen) {
    return (
      <button onClick={() => setIsOpen(true)} className="w-14 h-14 bg-gradient-to-br from-[#3D3B5C] to-[#4A4878] rounded-full flex items-center justify-center shadow-xl btn-bounce shadow-indigo-500/40 animate-float">
        <Plus className="text-white" size={26} />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 modal-overlay" onClick={() => setIsOpen(false)}>
      <div className={`${currentTheme.card} rounded-3xl w-full max-w-xs p-5 shadow-2xl modal-content`} onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className={`${currentTheme.text} font-bold text-lg`}>New Note</h3>
          <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-gray-100 rounded-full btn-bounce">
            <X size={20} className="text-gray-400" />
          </button>
        </div>
        <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="mb-3 h-11" />
        <Textarea placeholder="Write your note..." value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[120px] resize-none mb-4" />
        <div className="flex gap-2">
          <button onClick={() => setIsOpen(false)} className={`flex-1 py-3 rounded-xl font-medium ${currentTheme.text} bg-gray-100 btn-bounce`}>Cancel</button>
          <button onClick={handleSave} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#3D3B5C] to-[#4A4878] text-white font-medium btn-bounce shadow-lg">Save</button>
        </div>
      </div>
    </div>
  );
}

// Note Editor Modal
function NoteEditorModalInner() {
  const { editingNote, setEditingNote, updateNote, theme, deleteNote } = useNotesStore();
  const [title, setTitle] = useState(editingNote?.title || '');
  const [content, setContent] = useState(editingNote?.content || '');
  const currentTheme = themes[theme];

  const handleSave = async () => {
    if (editingNote) {
      await updateNote(editingNote.id, { title, content });
      setEditingNote(null);
      toast.success('Note updated');
    }
  };

  const handleDelete = async () => {
    if (editingNote) {
      await deleteNote(editingNote.id);
      setEditingNote(null);
      toast.success('Note deleted');
    }
  };

  if (!editingNote) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex flex-col modal-overlay" onClick={() => setEditingNote(null)}>
      <div 
        className={`${currentTheme.card} flex-1 mt-10 rounded-t-3xl overflow-hidden flex flex-col shadow-2xl modal-content max-h-[90vh]`} 
        onClick={e => e.stopPropagation()}
      >
        {/* Fixed Header - Always visible at top */}
        <div className="shrink-0 flex justify-between items-center p-4 border-b border-gray-100 bg-inherit">
          <button onClick={() => setEditingNote(null)} className="p-2 hover:bg-gray-100 rounded-xl btn-bounce">
            <X size={22} className="text-gray-500" />
          </button>
          <div className="flex gap-2">
            <button onClick={handleDelete} className="p-2.5 hover:bg-red-50 rounded-xl btn-bounce">
              <Trash2 size={18} className="text-red-400" />
            </button>
          </div>
        </div>
        
        {/* Scrollable Content Area - has padding at bottom for the fixed Save button */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="p-4 pb-24">
            <Input 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="Title" 
              className="text-xl font-bold border-0 p-0 mb-4 focus-visible:ring-0 bg-transparent" 
            />
            <Textarea 
              value={content} 
              onChange={(e) => setContent(e.target.value)} 
              placeholder="Write your note..." 
              className="border-0 p-0 resize-none focus-visible:ring-0 min-h-[300px] text-base leading-relaxed bg-transparent" 
            />
          </div>
        </div>
        
        {/* Fixed Bottom Save Bar - Always visible at bottom */}
        <div className="shrink-0 p-4 border-t border-gray-100 bg-inherit">
          <button 
            onClick={handleSave} 
            className="w-full py-4 bg-gradient-to-r from-[#3D3B5C] to-[#4A4878] text-white rounded-xl btn-bounce shadow-lg font-semibold text-base active:scale-[0.98]"
          >
            Save Note
          </button>
        </div>
      </div>
    </div>
  );
}

export function NoteEditorModal() {
  const { editingNote } = useNotesStore();
  const noteId = editingNote?.id || 'none';
  return <NoteEditorModalInner key={noteId} />;
}

// Settings Content - With more themes
const SettingsContent = memo(function SettingsContent() {
  const { theme, setTheme, notes } = useNotesStore();
  const [lastSync, setLastSync] = useState<string | null>(null);
  const currentTheme = themes[theme];

  useEffect(() => {
    const syncTime = localStorage.getItem('gravity-notes-last-sync');
    if (syncTime) setLastSync(new Date(parseInt(syncTime)).toLocaleString());
  }, []);

  const handleExportTxt = async () => {
    const { exportNotesAsTxt } = await import('@/lib/db-notes');
    const content = await exportNotesAsTxt();
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gravity-notes-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    localStorage.setItem('gravity-notes-last-sync', Date.now().toString());
    setLastSync(new Date().toLocaleString());
    toast.success('Notes exported');
  };

  const handleImportFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.md';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const text = await file.text();
        const { importNotesFromTxt } = await import('@/lib/db-notes');
        await importNotesFromTxt(text, file.name);
        localStorage.setItem('gravity-notes-last-sync', Date.now().toString());
        setLastSync(new Date().toLocaleString());
        toast.success('File imported');
      }
    };
    input.click();
  };

  // Extended theme options with 10 themes
  const themeOptions: { id: ThemeType; label: string; icon: React.ReactNode; bg: string }[] = [
    { id: 'light', label: 'Light', icon: <Sun size={14} />, bg: 'bg-white border border-gray-200' },
    { id: 'dark', label: 'Dark', icon: <Moon size={14} />, bg: 'bg-gray-800' },
    { id: 'sepia', label: 'Sepia', icon: <FileText size={14} />, bg: 'bg-[#f5ead8]' },
    { id: 'ocean', label: 'Ocean', icon: <Droplet size={14} />, bg: 'bg-[#d0e8f0]' },
    { id: 'forest', label: 'Forest', icon: <Leaf size={14} />, bg: 'bg-[#d8e8dc]' },
    { id: 'sunset', label: 'Sunset', icon: <Flame size={14} />, bg: 'bg-[#ffe0e0]' },
    { id: 'lavender', label: 'Lavender', icon: <Star size={14} />, bg: 'bg-[#e8daef]' },
    { id: 'mint', label: 'Mint', icon: <Zap size={14} />, bg: 'bg-[#d5f5e3]' },
    { id: 'rose', label: 'Rose', icon: <Heart size={14} />, bg: 'bg-[#fadbd8]' },
    { id: 'midnight', label: 'Night', icon: <Moon size={14} />, bg: 'bg-[#2c3e50]' },
  ];

  return (
    <div className="space-y-5 mt-2">
      {/* Theme Section */}
      <div>
        <h3 className={`text-xs font-bold ${currentTheme.text} opacity-50 mb-3 flex items-center gap-1.5 uppercase tracking-wide`}>
          <Palette size={12} /> Themes
        </h3>
        <div className="grid grid-cols-5 gap-1.5">
          {themeOptions.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`p-2.5 rounded-xl flex flex-col items-center gap-1 btn-bounce ${t.bg}
                ${theme === t.id ? 'ring-2 ring-offset-1 shadow-md' : 'hover:scale-105'}`}
              style={{ ringColor: themes[theme].accent }}
            >
              <div className={t.id === 'dark' || t.id === 'midnight' ? 'text-white' : 'text-gray-600'}>
                {t.icon}
              </div>
              <span className={`text-[8px] font-bold ${t.id === 'dark' || t.id === 'midnight' ? 'text-white' : 'text-gray-500'}`}>
                {t.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className={`w-full h-[1px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10`} />

      {/* Storage */}
      <div>
        <h3 className={`text-xs font-bold ${currentTheme.text} opacity-50 mb-3 flex items-center gap-1.5 uppercase tracking-wide`}>
          <Cloud size={12} /> Storage
        </h3>
        
        <div className={`p-4 rounded-2xl mb-3 bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/30 to-gray-600/30' : 'from-gray-50 to-gray-100'} border border-black/5`}>
          <div className="flex justify-between items-center">
            <span className={`text-sm ${currentTheme.text} font-medium`}>Notes saved locally</span>
            <span className={`font-bold text-lg ${currentTheme.text}`}>{notes.length}</span>
          </div>
        </div>

        <div className="space-y-2">
          <button onClick={handleExportTxt} className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-black/5 btn-bounce border border-black/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center">
              <Download size={18} className="text-green-600" />
            </div>
            <span className={`text-sm font-medium ${currentTheme.text}`}>Export as TXT</span>
            <ChevronRight size={14} className="text-gray-300 ml-auto" />
          </button>
          
          <button onClick={handleImportFile} className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-black/5 btn-bounce border border-black/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
              <Upload size={18} className="text-blue-600" />
            </div>
            <span className={`text-sm font-medium ${currentTheme.text}`}>Import File</span>
            <ChevronRight size={14} className="text-gray-300 ml-auto" />
          </button>
        </div>
        
        {lastSync && <p className="text-[10px] text-gray-400 text-center mt-3">Last export: {lastSync}</p>}
      </div>

      <div className={`w-full h-[1px] bg-gradient-to-r from-transparent via-current to-transparent ${currentTheme.text} opacity-10`} />

      {/* Tip */}
      <div className={`p-4 rounded-2xl bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/20 to-gray-600/20' : 'from-gray-50 to-gray-100'} border border-black/5`}>
        <p className={`text-xs ${currentTheme.text} opacity-60 text-center`}>
          💡 <strong>Tip:</strong> Long press on a note to select multiple notes for batch deletion
        </p>
      </div>

      {/* App Info */}
      <div className={`p-4 rounded-2xl bg-gradient-to-r ${theme === 'dark' || theme === 'midnight' ? 'from-gray-700/20 to-gray-600/20' : 'from-gray-50 to-gray-100'} border border-black/5`}>
        <div className="flex items-center justify-center gap-2 mb-1">
          <Sparkles size={14} style={{ color: themes[theme].accent }} />
          <span className={`font-bold ${currentTheme.text}`}>Gravity Notes</span>
        </div>
        <p className={`text-[10px] ${currentTheme.text} opacity-40 text-center`}>All data stored locally on device • Works offline</p>
      </div>
    </div>
  );
});
