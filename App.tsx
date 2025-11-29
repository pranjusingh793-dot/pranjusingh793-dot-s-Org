import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { NoteEditor } from './components/NoteEditor';
import { Modal } from './components/Modal';
import { Button } from './components/Button';
import { ResumeBuilder } from './components/ResumeBuilder';
import { Note, Folder, UserSettings } from './types';
import * as Storage from './services/storageService';
import { Check, Zap, Clock, Star, FileText } from 'lucide-react';

const App: React.FC = () => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [settings, setSettings] = useState<UserSettings>(Storage.getSettings());
  
  const [activeFolderId, setActiveFolderId] = useState<string>('inbox');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showResumeBuilder, setShowResumeBuilder] = useState(false);

  // Initial Load
  useEffect(() => {
    setNotes(Storage.getNotes());
    setFolders(Storage.getFolders());
  }, []);

  // Persistence
  useEffect(() => {
    Storage.saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    Storage.saveFolders(folders);
  }, [folders]);

  useEffect(() => {
    Storage.saveSettings(settings);
  }, [settings]);

  // Actions
  const handleCreateNote = (initialTitle: string = '', initialContent: string = '') => {
    const targetFolderId = activeFolderId === 'favorites' ? 'inbox' : activeFolderId;
    
    const newNote: Note = {
      id: Date.now().toString(),
      folderId: targetFolderId,
      title: initialTitle,
      content: initialContent,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tags: [],
      isFavorite: false,
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const handleUpdateNote = (updatedNote: Note) => {
    setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n));
  };

  const handleDeleteNote = (noteId: string) => {
      if (activeNoteId === noteId) {
          const remainingNotes = notes.filter(n => n.id !== noteId);
          // Try to keep user in context
          const contextNotes = remainingNotes.filter(n => {
              if (activeFolderId === 'favorites') return n.isFavorite;
              return n.folderId === activeFolderId;
          });

          if (contextNotes.length > 0) {
              setActiveNoteId(contextNotes[0].id);
          } else {
              setActiveNoteId(null);
          }
      }

      const updatedNotes = Storage.deleteNote(notes, noteId);
      setNotes(updatedNotes);
  };

  const handleCreateFolder = (name: string, icon: string) => {
    const newFolder: Folder = {
      id: name.toLowerCase().replace(/\s+/g, '-'),
      name: name,
      type: 'user',
      icon: icon,
    };
    setFolders([...folders, newFolder]);
  };

  const handleDeleteFolder = (id: string) => {
    if (id === 'inbox' || id === 'favorites') return; 
    setFolders(folders.filter(f => f.id !== id));
    setNotes(notes.map(n => n.folderId === id ? { ...n, folderId: 'inbox' } : n));
    if (activeFolderId === id) setActiveFolderId('inbox');
  };

  const handleUpgrade = () => {
    setSettings({ ...settings, isPremium: true });
    setShowPaywall(false);
    alert("Welcome to Premium! (Mock Payment Successful)");
  };

  const handleResumeGenerated = (content: string) => {
      setShowResumeBuilder(false);
      handleCreateNote('My Resume', content);
  };

  const activeNote = notes.find(n => n.id === activeNoteId);

  // Derived state for Dashboard
  const recentNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);
  const favoriteNotes = notes.filter(n => n.isFavorite).slice(0, 4);
  const totalWords = notes.reduce((acc, note) => acc + (note.content ? note.content.split(/\s+/).length : 0), 0);

  return (
      <div className="flex h-screen bg-white text-gray-900 font-sans overflow-hidden">
        <Sidebar 
          folders={folders}
          notes={notes}
          activeNoteId={activeNoteId}
          activeFolderId={activeFolderId}
          onSelectFolder={(id) => {
              setActiveFolderId(id);
              if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          onSelectNote={(id) => {
              setActiveNoteId(id);
              if (window.innerWidth < 1024) setSidebarOpen(false);
          }}
          onCreateNote={() => handleCreateNote()}
          onCreateFolder={handleCreateFolder}
          onDeleteFolder={handleDeleteFolder}
          onOpenSettings={() => setShowSettings(true)}
          onOpenPaywall={() => setShowPaywall(true)}
          onOpenResumeBuilder={() => setShowResumeBuilder(true)}
          isOpen={isSidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        <main className="flex-1 h-full relative w-full bg-white">
          {activeNote ? (
            <NoteEditor 
              note={activeNote}
              onUpdate={handleUpdateNote}
              onDelete={handleDeleteNote}
              isMobile={window.innerWidth < 1024}
              onMenuToggle={() => setSidebarOpen(true)}
            />
          ) : (
            <div className="h-full overflow-y-auto bg-gray-50/50">
               {window.innerWidth < 1024 && (
                   <button onClick={() => setSidebarOpen(true)} className="absolute top-4 left-4 p-2 text-gray-600 z-10">
                       <div className="space-y-1">
                        <div className="w-5 h-0.5 bg-current"></div>
                        <div className="w-5 h-0.5 bg-current"></div>
                        <div className="w-5 h-0.5 bg-current"></div>
                       </div>
                   </button>
               )}
               
               {/* Dashboard Content */}
               <div className="max-w-4xl mx-auto px-8 py-12">
                   {/* Welcome Header */}
                   <div className="mb-10">
                       <h1 className="text-3xl font-bold text-gray-900 mb-2">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 18 ? 'Afternoon' : 'Evening'}</h1>
                       <div className="flex items-center space-x-6 text-sm text-gray-500">
                           <span>{notes.length} Notes</span>
                           <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                           <span>{folders.length} Folders</span>
                           <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                           <span>{totalWords.toLocaleString()} Words written</span>
                       </div>
                   </div>

                   {/* Quick Actions */}
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                       <button 
                         onClick={() => handleCreateNote()}
                         className="flex items-center p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow group text-left"
                       >
                           <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 mr-4 group-hover:bg-indigo-100 transition-colors">
                               <Zap size={20} />
                           </div>
                           <div>
                               <h3 className="font-semibold text-gray-800">New Note</h3>
                               <p className="text-xs text-gray-500">Start writing from scratch</p>
                           </div>
                       </button>
                       <button 
                         onClick={() => { handleCreateNote(); /* Ideally toggle recorder */ }}
                         className="flex items-center p-4 bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow group text-left"
                       >
                           <div className="w-10 h-10 bg-rose-50 rounded-lg flex items-center justify-center text-rose-600 mr-4 group-hover:bg-rose-100 transition-colors">
                               <div className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse"></div>
                           </div>
                           <div>
                               <h3 className="font-semibold text-gray-800">Voice Memo</h3>
                               <p className="text-xs text-gray-500">Transcribe audio instantly</p>
                           </div>
                       </button>
                   </div>

                   {/* Recent Notes */}
                   <div className="mb-8">
                       <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center">
                           <Clock size={14} className="mr-2" /> Recently Edited
                       </h3>
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                           {recentNotes.length > 0 ? recentNotes.map(note => (
                               <button 
                                 key={note.id}
                                 onClick={() => setActiveNoteId(note.id)}
                                 className="flex flex-col p-4 bg-white border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm transition-all text-left h-32 group"
                               >
                                   <div className="flex items-start justify-between w-full mb-2">
                                       <div className="flex items-center text-gray-900 font-medium truncate pr-2">
                                           <FileText size={14} className="mr-2 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                                           <span className="truncate">{note.title || 'Untitled'}</span>
                                       </div>
                                       {note.isFavorite && <Star size={12} className="text-yellow-500 fill-current" />}
                                   </div>
                                   <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">
                                       {note.content || <span className="italic text-gray-300">No content...</span>}
                                   </p>
                                   <div className="mt-auto pt-2 text-[10px] text-gray-400">
                                       {new Date(note.updatedAt).toLocaleDateString()}
                                   </div>
                               </button>
                           )) : (
                               <div className="col-span-2 p-6 text-center border-2 border-dashed border-gray-200 rounded-lg text-gray-400 text-sm">
                                   No notes yet. Create one to get started!
                               </div>
                           )}
                       </div>
                   </div>

                   {/* Favorites Section */}
                   {favoriteNotes.length > 0 && (
                       <div>
                           <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center">
                               <Star size={14} className="mr-2" /> Favorites
                           </h3>
                           <div className="space-y-2">
                               {favoriteNotes.map(note => (
                                   <button 
                                     key={note.id}
                                     onClick={() => setActiveNoteId(note.id)}
                                     className="w-full flex items-center p-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                                   >
                                       <Star size={14} className="text-yellow-500 fill-current mr-3" />
                                       <span className="text-sm font-medium text-gray-700">{note.title || 'Untitled'}</span>
                                       <span className="ml-auto text-xs text-gray-400">
                                           {new Date(note.updatedAt).toLocaleDateString()}
                                       </span>
                                   </button>
                               ))}
                           </div>
                       </div>
                   )}
               </div>
            </div>
          )}
        </main>

        {/* Settings Modal */}
        <Modal isOpen={showSettings} onClose={() => setShowSettings(false)} title="Settings">
           <div className="space-y-4">
             <div className="flex items-center justify-between">
               <span>Dark Mode</span>
               <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">Coming Soon</span>
             </div>
             <div className="flex items-center justify-between">
               <span>Version</span>
               <span className="text-gray-500">v1.1.0 (Premium UI)</span>
             </div>
             <div className="pt-4 border-t text-xs text-gray-400">
                NoteGenius AI - Powered by Gemini Flash 2.5
             </div>
           </div>
        </Modal>
        
        {/* Resume Builder Modal */}
        <Modal isOpen={showResumeBuilder} onClose={() => setShowResumeBuilder(false)} title="AI Resume Builder">
            <ResumeBuilder onGenerate={handleResumeGenerated} onCancel={() => setShowResumeBuilder(false)} />
        </Modal>

        {/* Paywall Modal */}
        <Modal isOpen={showPaywall} onClose={() => setShowPaywall(false)} title="Upgrade to Pro">
          <div className="text-center space-y-6">
            <div className="bg-indigo-50 p-6 rounded-xl">
              <h4 className="text-indigo-900 font-bold text-lg mb-2">NoteGenius Premium</h4>
              <p className="text-indigo-700 text-sm">Unlock unlimited power for your brain.</p>
            </div>
            
            <ul className="space-y-3 text-left px-4">
              <li className="flex items-center text-sm text-gray-700">
                <Check size={16} className="text-green-500 mr-2" />
                Unlimited AI Summaries & Continuation
              </li>
              <li className="flex items-center text-sm text-gray-700">
                <Check size={16} className="text-green-500 mr-2" />
                Unlimited Audio Transcriptions
              </li>
              <li className="flex items-center text-sm text-gray-700">
                <Check size={16} className="text-green-500 mr-2" />
                Export to PDF & Markdown
              </li>
              <li className="flex items-center text-sm text-gray-700">
                <Check size={16} className="text-green-500 mr-2" />
                Priority Support
              </li>
            </ul>

            <Button onClick={handleUpgrade} className="w-full justify-center py-3" size="lg">
              Upgrade for $9.99/mo
            </Button>
            
            <p className="text-xs text-gray-400">
              Secured by MockStripe. Cancel anytime.
            </p>
          </div>
        </Modal>

      </div>
  );
};

export default App;