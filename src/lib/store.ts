import { create } from 'zustand';
import { Note } from '@/lib/db-notes';
import * as db from '@/lib/db-notes';

export type ThemeType = 'light' | 'dark' | 'sepia' | 'ocean' | 'forest' | 'sunset' | 'lavender' | 'mint' | 'rose' | 'midnight';

interface NotesState {
  notes: Note[];
  selectedNote: Note | null;
  activeSection: Note['section'] | 'settings';
  isLoading: boolean;
  datesWithNotes: Set<string>;
  selectedDate: Date | null;
  theme: ThemeType;
  editingNote: Note | null;
  selectedNotes: string[];
  isMultiSelectMode: boolean;
  
  // Actions
  loadNotes: (section?: Note['section']) => Promise<void>;
  loadDatesWithNotes: () => Promise<void>;
  createNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  selectNote: (note: Note | null) => void;
  setActiveSection: (section: Note['section'] | 'settings') => void;
  setSelectedDate: (date: Date | null) => void;
  loadNotesByDate: (date: Date) => Promise<void>;
  setTheme: (theme: ThemeType) => void;
  setEditingNote: (note: Note | null) => void;
  openNoteEditor: (note: Note) => void;
  toggleNoteSelection: (id: string) => void;
  toggleNoteSelectionOnly: (id: string) => void;
  selectAllNotes: () => void;
  enterMultiSelectMode: () => void;
  clearMultiSelect: () => void;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  selectedNote: null,
  activeSection: 'notes',
  isLoading: true,
  datesWithNotes: new Set(),
  selectedDate: null,
  theme: 'light',
  editingNote: null,
  selectedNotes: [],
  isMultiSelectMode: false,

  loadNotes: async (section) => {
    set({ isLoading: true });
    try {
      const notes = section 
        ? await db.getNotesBySection(section)
        : await db.getAllNotes();
      set({ notes: notes.sort((a, b) => b.createdAt - a.createdAt) });
    } catch (error) {
      console.error('Failed to load notes:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  loadDatesWithNotes: async () => {
    try {
      const dates = await db.getDatesWithNotes();
      set({ datesWithNotes: dates });
    } catch (error) {
      console.error('Failed to load dates with notes:', error);
    }
  },

  createNote: async (noteData) => {
    const note = await db.createNote(noteData);
    const { activeSection } = get();
    
    if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    await get().loadDatesWithNotes();
    
    return note;
  },

  updateNote: async (id, updates) => {
    await db.updateNote(id, updates);
    const { activeSection, editingNote } = get();
    
    if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    if (editingNote?.id === id) {
      const updated = await db.getNote(id);
      set({ editingNote: updated || null });
    }
    
    await get().loadDatesWithNotes();
  },

  deleteNote: async (id) => {
    await db.deleteNote(id);
    const { activeSection, editingNote, selectedNotes } = get();
    
    if (editingNote?.id === id) {
      set({ editingNote: null });
    }
    
    if (selectedNotes.includes(id)) {
      set({ selectedNotes: selectedNotes.filter(nid => nid !== id) });
    }
    
    if (activeSection !== 'settings') {
      await get().loadNotes(activeSection as Note['section']);
    }
    
    await get().loadDatesWithNotes();
  },

  selectNote: (note) => {
    set({ selectedNote: note });
  },

  setActiveSection: (section) => {
    set({ activeSection: section, selectedNote: null, selectedDate: null, editingNote: null, isMultiSelectMode: false, selectedNotes: [] });
    if (section !== 'settings') {
      get().loadNotes(section as Note['section']);
    }
  },

  setSelectedDate: (date) => {
    set({ selectedDate: date });
  },

  loadNotesByDate: async (date) => {
    set({ isLoading: true });
    try {
      const notes = await db.getNotesByDate(date);
      set({ notes, selectedDate: date });
    } catch (error) {
      console.error('Failed to load notes by date:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('gravity-notes-theme', theme);
    }
  },

  setEditingNote: (note) => {
    set({ editingNote: note });
  },

  openNoteEditor: (note) => {
    set({ editingNote: note, isMultiSelectMode: false, selectedNotes: [] });
  },

  toggleNoteSelection: (id) => {
    const { selectedNotes, isMultiSelectMode } = get();
    
    if (!isMultiSelectMode) {
      set({ isMultiSelectMode: true, selectedNotes: [id] });
    } else {
      if (selectedNotes.includes(id)) {
        const newSelected = selectedNotes.filter(nid => nid !== id);
        if (newSelected.length === 0) {
          set({ isMultiSelectMode: false, selectedNotes: [] });
        } else {
          set({ selectedNotes: newSelected });
        }
      } else {
        set({ selectedNotes: [...selectedNotes, id] });
      }
    }
  },

  toggleNoteSelectionOnly: (id) => {
    const { selectedNotes } = get();
    if (selectedNotes.includes(id)) {
      set({ selectedNotes: selectedNotes.filter(nid => nid !== id) });
    } else {
      set({ selectedNotes: [...selectedNotes, id] });
    }
  },

  selectAllNotes: () => {
    const { notes, selectedNotes } = get();
    const allIds = notes.map(n => n.id);
    
    if (selectedNotes.length === allIds.length) {
      set({ selectedNotes: [], isMultiSelectMode: false });
    } else {
      set({ selectedNotes: allIds, isMultiSelectMode: true });
    }
  },

  enterMultiSelectMode: () => {
    set({ isMultiSelectMode: true, selectedNotes: [] });
  },

  clearMultiSelect: () => {
    set({ isMultiSelectMode: false, selectedNotes: [] });
  },
}));
