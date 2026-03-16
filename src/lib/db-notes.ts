// IndexedDB storage layer for Gravity Notes
import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface Note {
  id: string;
  title: string;
  content: string;
  type: 'text' | 'voice' | 'uploaded';
  audioBlob?: Blob | null;
  audioDuration?: number | null;
  section: 'notes' | 'ideas' | 'journal' | 'projects' | 'uploads';
  createdAt: number;
  updatedAt: number;
  fileName?: string; // For uploaded files
}

interface GravityNotesDB extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      'by-section': string;
      'by-date': number;
      'by-type': string;
    };
  };
}

const DB_NAME = 'gravity-notes-db';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<GravityNotesDB>> | null = null;

export async function getDB(): Promise<IDBPDatabase<GravityNotesDB>> {
  if (!dbPromise) {
    dbPromise = openDB<GravityNotesDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Handle upgrade from v1 to v2
        if (oldVersion < 1) {
          const store = db.createObjectStore('notes', { keyPath: 'id' });
          store.createIndex('by-section', 'section');
          store.createIndex('by-date', 'createdAt');
          store.createIndex('by-type', 'type');
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAllFromIndex('notes', 'by-date');
}

export async function getNotesBySection(section: Note['section']): Promise<Note[]> {
  const db = await getDB();
  const notes = await db.getAllFromIndex('notes', 'by-section', section);
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getNotesByDate(date: Date): Promise<Note[]> {
  const db = await getDB();
  const allNotes = await db.getAll('notes');
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return allNotes
    .filter(note => note.createdAt >= startOfDay.getTime() && note.createdAt <= endOfDay.getTime())
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function getDatesWithNotes(): Promise<Set<string>> {
  const db = await getDB();
  const allNotes = await db.getAll('notes');
  const dates = new Set<string>();
  
  allNotes.forEach(note => {
    const date = new Date(note.createdAt);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    dates.add(dateStr);
  });
  
  return dates;
}

export async function createNote(note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): Promise<Note> {
  const db = await getDB();
  const newNote: Note = {
    ...note,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.add('notes', newNote);
  return newNote;
}

export async function updateNote(id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>): Promise<Note | null> {
  const db = await getDB();
  const existing = await db.get('notes', id);
  if (!existing) return null;
  
  const updated: Note = {
    ...existing,
    ...updates,
    updatedAt: Date.now(),
  };
  await db.put('notes', updated);
  return updated;
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
}

export async function getNote(id: string): Promise<Note | undefined> {
  const db = await getDB();
  return db.get('notes', id);
}

// Export notes as TXT format
export async function exportNotesAsTxt(): Promise<string> {
  const db = await getDB();
  const notes = await db.getAll('notes');
  
  let txtContent = '════════════════════════════════════════\n';
  txtContent += '       GRAVITY NOTES - EXPORTED NOTES\n';
  txtContent += '════════════════════════════════════════\n\n';
  txtContent += `Exported on: ${new Date().toLocaleString()}\n`;
  txtContent += `Total notes: ${notes.length}\n\n`;
  txtContent += '────────────────────────────────────────\n\n';
  
  // Group notes by section
  const sections = ['notes', 'ideas', 'journal', 'projects', 'uploads'] as const;
  
  for (const section of sections) {
    const sectionNotes = notes.filter(n => n.section === section);
    if (sectionNotes.length === 0) continue;
    
    const sectionTitle = section.charAt(0).toUpperCase() + section.slice(1);
    txtContent += `\n【 ${sectionTitle.toUpperCase()} 】\n`;
    txtContent += '────────────────────────────────────────\n\n';
    
    sectionNotes.forEach((note, index) => {
      const date = new Date(note.createdAt).toLocaleString();
      txtContent += `📝 Note #${index + 1}\n`;
      txtContent += `   Title: ${note.title || 'Untitled'}\n`;
      txtContent += `   Type: ${note.type}${note.type === 'voice' ? ' (Voice Note)' : note.type === 'uploaded' ? ' (Uploaded)' : ''}\n`;
      txtContent += `   Created: ${date}\n`;
      if (note.type === 'voice' && note.audioDuration) {
        txtContent += `   Duration: ${Math.floor(note.audioDuration / 60000)}:${String(Math.floor((note.audioDuration % 60000) / 1000)).padStart(2, '0')}\n`;
      }
      txtContent += '\n';
      if (note.content) {
        txtContent += `   Content:\n`;
        const lines = note.content.split('\n');
        lines.forEach(line => {
          txtContent += `   ${line}\n`;
        });
      }
      txtContent += '\n   ────────────────────────────────────\n\n';
    });
  }
  
  txtContent += '\n════════════════════════════════════════\n';
  txtContent += '  Generated by Gravity Notes PWA\n';
  txtContent += '════════════════════════════════════════\n';
  
  return txtContent;
}

// Export single note as TXT
export function exportNoteAsTxt(note: Note): string {
  let txtContent = '════════════════════════════════════════\n';
  txtContent += `  ${note.title || 'Untitled'}\n`;
  txtContent += '════════════════════════════════════════\n\n';
  txtContent += `Type: ${note.type}${note.type === 'voice' ? ' (Voice Note)' : note.type === 'uploaded' ? ' (Uploaded File)' : ''}\n`;
  txtContent += `Section: ${note.section.charAt(0).toUpperCase() + note.section.slice(1)}\n`;
  txtContent += `Created: ${new Date(note.createdAt).toLocaleString()}\n`;
  txtContent += `Updated: ${new Date(note.updatedAt).toLocaleString()}\n`;
  
  if (note.type === 'voice' && note.audioDuration) {
    txtContent += `Duration: ${Math.floor(note.audioDuration / 60000)}:${String(Math.floor((note.audioDuration % 60000) / 1000)).padStart(2, '0')}\n`;
  }
  
  if (note.fileName) {
    txtContent += `Original File: ${note.fileName}\n`;
  }
  
  txtContent += '\n────────────────────────────────────────\n';
  txtContent += 'CONTENT\n';
  txtContent += '────────────────────────────────────────\n\n';
  
  if (note.content) {
    txtContent += note.content + '\n';
  }
  
  txtContent += '\n════════════════════════════════════════\n';
  txtContent += '  Generated by Gravity Notes PWA\n';
  txtContent += '════════════════════════════════════════\n';
  
  return txtContent;
}

// Import notes from file content
export async function importNotesFromTxt(content: string, fileName: string): Promise<Note> {
  const lines = content.split('\n');
  let title = fileName.replace(/\.(txt|md)$/i, '');
  let noteContent = content;
  
  // Try to extract title if it's in our export format
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('Title:')) {
      title = line.replace('Title:', '').trim();
    }
    if (line === 'CONTENT') {
      // Get content after CONTENT marker
      noteContent = lines.slice(i + 3).join('\n').trim();
      break;
    }
  }
  
  const note = await createNote({
    title,
    content: noteContent,
    type: 'uploaded',
    section: 'uploads',
    fileName,
  });
  
  return note;
}
