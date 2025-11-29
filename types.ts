export interface Note {
  id: string;
  folderId: string;
  title: string;
  content: string;
  summary?: string;
  createdAt: number;
  updatedAt: number;
  tags: string[];
  isFavorite: boolean;
}

export interface Folder {
  id: string;
  name: string;
  icon?: string;
  type: 'system' | 'user'; 
}

export enum ViewState {
  EDITOR = 'EDITOR',
  PAYWALL = 'PAYWALL',
  SETTINGS = 'SETTINGS',
}

export type Theme = 'light' | 'dark';

export interface UserSettings {
  isPremium: boolean;
  theme: Theme;
}