import { Note, Folder, UserSettings } from '../types';

const NOTES_KEY = 'notegenius_notes';
const FOLDERS_KEY = 'notegenius_folders';
const SETTINGS_KEY = 'notegenius_settings';

const DEFAULT_FOLDERS: Folder[] = [
  { id: 'inbox', name: 'Inbox', type: 'system', icon: 'Inbox' },
  { id: 'favorites', name: 'Favorites', type: 'system', icon: 'Star' },
  { id: 'personal', name: 'Personal', type: 'user', icon: 'Folder' },
  { id: 'work', name: 'Work', type: 'user', icon: 'Briefcase' },
];

const DEFAULT_SETTINGS: UserSettings = {
  isPremium: false,
  theme: 'light',
};

export const getNotes = (): Note[] => {
  const data = localStorage.getItem(NOTES_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveNotes = (notes: Note[]) => {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
};

export const deleteNote = (notes: Note[], id: string): Note[] => {
  const newNotes = notes.filter(n => n.id !== id);
  saveNotes(newNotes);
  return newNotes;
};

export const getFolders = (): Folder[] => {
  const data = localStorage.getItem(FOLDERS_KEY);
  if (data) {
    const folders = JSON.parse(data) as Folder[];
    // Ensure Favorites exists (migration for existing users)
    if (!folders.find(f => f.id === 'favorites')) {
       // Insert after inbox
       const inboxIndex = folders.findIndex(f => f.id === 'inbox');
       const insertIndex = inboxIndex >= 0 ? inboxIndex + 1 : 0;
       folders.splice(insertIndex, 0, { id: 'favorites', name: 'Favorites', type: 'system', icon: 'Star' });
    }
    return folders;
  }
  return DEFAULT_FOLDERS;
};

export const saveFolders = (folders: Folder[]) => {
  localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
};

export const getSettings = (): UserSettings => {
  const data = localStorage.getItem(SETTINGS_KEY);
  return data ? JSON.parse(data) : DEFAULT_SETTINGS;
};

export const saveSettings = (settings: UserSettings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};