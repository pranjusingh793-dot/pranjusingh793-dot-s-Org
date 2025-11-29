import React, { useState } from 'react';
import { Folder, Note } from '../types';
import { 
  Folder as FolderIcon, 
  Plus, 
  Settings, 
  Sparkles, 
  Trash2, 
  X, 
  ChevronRight,
  ChevronDown,
  FileText,
  Search,
  Star,
  Inbox,
  Briefcase,
  Book,
  Code,
  Music,
  Image,
  Video,
  Heart,
  Zap,
  Globe,
  Home,
  User,
  Layout,
  Coffee,
  Sun,
  Moon,
  FileBadge
} from 'lucide-react';

interface SidebarProps {
  folders: Folder[];
  notes: Note[];
  activeNoteId: string | null;
  activeFolderId: string;
  onSelectFolder: (id: string) => void;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onCreateFolder: (name: string, icon: string) => void;
  onDeleteFolder: (id: string) => void;
  onOpenSettings: () => void;
  onOpenPaywall: () => void;
  onOpenResumeBuilder: () => void;
  isOpen: boolean;
  onCloseMobile: () => void;
}

const AVAILABLE_ICONS = [
  'Folder', 'Briefcase', 'Book', 'Code', 'Heart', 
  'Music', 'Image', 'Video', 'Zap', 'Globe', 
  'Home', 'User', 'Layout', 'Coffee', 'Sun', 'Moon'
];

const ICON_COMPONENTS: Record<string, React.ElementType> = {
  Folder: FolderIcon,
  Briefcase: Briefcase,
  Book: Book,
  Code: Code,
  Music: Music,
  Image: Image,
  Video: Video,
  Heart: Heart,
  Zap: Zap,
  Globe: Globe,
  Home: Home,
  User: User,
  Layout: Layout,
  Coffee: Coffee,
  Sun: Sun,
  Moon: Moon,
  Inbox: Inbox,
  Star: Star,
};

export const Sidebar: React.FC<SidebarProps> = ({
  folders,
  notes,
  activeNoteId,
  activeFolderId,
  onSelectFolder,
  onSelectNote,
  onCreateNote,
  onCreateFolder,
  onDeleteFolder,
  onOpenSettings,
  onOpenPaywall,
  onOpenResumeBuilder,
  isOpen,
  onCloseMobile
}) => {
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('Folder');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(folders.map(f => f.id)));
  const [searchQuery, setSearchQuery] = useState('');

  const toggleFolder = (folderId: string) => {
    const next = new Set(expandedFolders);
    if (next.has(folderId)) {
      next.delete(folderId);
    } else {
      next.add(folderId);
    }
    setExpandedFolders(next);
  };

  const handleCreateFolder = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim(), selectedIcon);
      setNewFolderName('');
      setSelectedIcon('Folder');
      setIsCreatingFolder(false);
    }
  };

  const query = searchQuery.toLowerCase().trim();
  const filteredNotes = query 
    ? notes.filter(n => 
        (n.title && n.title.toLowerCase().includes(query)) || 
        (n.content && n.content.toLowerCase().includes(query))
      )
    : [];

  const getIcon = (iconName?: string) => {
      const name = iconName || 'Folder';
      const IconComponent = ICON_COMPONENTS[name] || FolderIcon;
      
      if (name === 'Inbox') return <IconComponent size={16} className="mr-2 text-blue-500" />;
      if (name === 'Star') return <IconComponent size={16} className="mr-2 text-yellow-500" />;
      
      return <IconComponent size={16} className="mr-2 text-gray-400" />;
  };

  return (
    <>
      <div 
        className={`fixed inset-0 bg-gray-600 bg-opacity-50 z-20 lg:hidden transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onCloseMobile}
      />

      <div className={`fixed lg:static inset-y-0 left-0 w-64 bg-gray-50/80 backdrop-blur border-r border-gray-200 transform transition-transform duration-300 z-30 lg:transform-none flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2 text-gray-800 font-bold">
            <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-md flex items-center justify-center text-white text-xs shadow-sm">AI</div>
            <span className="tracking-tight">NoteGenius</span>
          </div>
          <button onClick={onCloseMobile} className="lg:hidden text-gray-500">
            <X size={20} />
          </button>
        </div>

        <div className="px-3 pb-3 space-y-2">
           <button 
             onClick={onOpenPaywall}
             className="w-full flex items-center space-x-2 px-3 py-2 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group"
           >
             <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
               <Sparkles size={14} />
             </div>
             <div className="text-left flex-1">
               <p className="text-xs font-semibold text-gray-700">Free Plan</p>
               <p className="text-[10px] text-gray-500 group-hover:text-indigo-600">Upgrade to Pro</p>
             </div>
           </button>

           <button 
             onClick={onOpenResumeBuilder}
             className="w-full flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-lg shadow-sm hover:shadow-md transition-all"
           >
              <FileBadge size={14} />
              <span className="text-xs font-medium">Resume Builder</span>
           </button>
        </div>

        <div className="px-3 pb-2">
          <div className="relative group">
            <Search size={14} className="absolute left-2.5 top-2.5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-white border border-gray-200 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 custom-scrollbar">
          {searchQuery ? (
             <div className="space-y-1">
               <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-2 mb-2">Results</p>
               {filteredNotes.length === 0 ? (
                 <p className="text-xs text-gray-500 px-2 italic">No notes found.</p>
               ) : (
                 filteredNotes.map(note => {
                    const lowerContent = note.content ? note.content.toLowerCase() : '';
                    const contentIndex = lowerContent.indexOf(query);
                    let snippet = '';

                    if (contentIndex >= 0) {
                        const start = Math.max(0, contentIndex - 15);
                        const end = Math.min(note.content.length, contentIndex + query.length + 35);
                        snippet = note.content.substring(start, end);
                        if (start > 0) snippet = '...' + snippet;
                        if (end < note.content.length) snippet = snippet + '...';
                    } else if (note.content) {
                         snippet = note.content.substring(0, 50) + (note.content.length > 50 ? '...' : '');
                    }

                    return (
                       <button
                         key={note.id}
                         onClick={() => onSelectNote(note.id)}
                         className={`w-full flex flex-col items-start px-2 py-2 rounded-md text-sm transition-colors ${activeNoteId === note.id ? 'bg-indigo-50 text-indigo-700' : 'text-gray-600 hover:bg-gray-100'}`}
                       >
                         <div className="flex items-center w-full">
                            <FileText size={14} className={`mr-2 flex-shrink-0 ${activeNoteId === note.id ? 'text-indigo-600' : 'opacity-70'}`} />
                            <span className={`truncate font-medium ${activeNoteId === note.id ? 'text-indigo-900' : ''}`}>{note.title || 'Untitled'}</span>
                         </div>
                         {snippet && (
                             <div className="ml-6 text-xs text-gray-400 mt-1 truncate w-[calc(100%-1.5rem)] text-left">
                                 {snippet}
                             </div>
                         )}
                       </button>
                    );
                 })
               )}
             </div>
          ) : (
            folders.map(folder => {
              let folderNotes: Note[] = [];
              if (folder.id === 'favorites') {
                  folderNotes = notes.filter(n => n.isFavorite);
              } else {
                  folderNotes = notes.filter(n => n.folderId === folder.id);
              }

              const isExpanded = expandedFolders.has(folder.id);
              
              return (
                <div key={folder.id} className="mb-1">
                  <div 
                    className={`group flex items-center justify-between px-2 py-1.5 rounded-md text-sm cursor-pointer transition-colors ${activeFolderId === folder.id ? 'bg-gray-200 text-gray-900 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => onSelectFolder(folder.id)}
                  >
                    <div className="flex items-center flex-1 overflow-hidden" onClick={(e) => { e.stopPropagation(); toggleFolder(folder.id); }}>
                      <span className="mr-1 text-gray-400 hover:text-gray-600">
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                      {getIcon(folder.icon)}
                      <span className="truncate">{folder.name}</span>
                    </div>
                    {folder.type === 'user' && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onDeleteFolder(folder.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-300 rounded text-gray-400 hover:text-red-500 transition-opacity"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="ml-6 space-y-0.5 mt-1 border-l border-gray-200 pl-1">
                      {folderNotes.map(note => (
                        <button
                          key={note.id}
                          onClick={() => onSelectNote(note.id)}
                          className={`w-full flex items-center px-2 py-1.5 rounded-md text-sm transition-colors ${activeNoteId === note.id ? 'bg-white text-indigo-700 font-medium shadow-sm' : 'text-gray-500 hover:bg-gray-100'}`}
                        >
                          <span className="truncate">{note.title || 'Untitled'}</span>
                        </button>
                      ))}
                      {folder.id !== 'favorites' && (
                          <button 
                            onClick={() => { onSelectFolder(folder.id); onCreateNote(); }}
                            className="w-full flex items-center px-2 py-1.5 rounded-md text-xs text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors"
                          >
                            <Plus size={12} className="mr-2" />
                            New Note
                          </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
          
          {isCreatingFolder ? (
            <div className="px-2 mt-2 bg-white border border-gray-200 rounded-lg p-3 shadow-md animate-fade-in-up">
              <input
                autoFocus
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                className="w-full px-2 py-1 text-sm border border-gray-200 rounded mb-2 focus:outline-none focus:border-indigo-500"
              />
              <div className="mb-2">
                  <div className="text-[10px] text-gray-400 mb-1.5 uppercase font-bold tracking-wider">Icon</div>
                  <div className="grid grid-cols-6 gap-1">
                      {AVAILABLE_ICONS.map(iconName => {
                          const IconComp = ICON_COMPONENTS[iconName];
                          return (
                            <button
                                key={iconName}
                                onClick={() => setSelectedIcon(iconName)}
                                type="button"
                                className={`p-1.5 rounded flex items-center justify-center transition-all ${selectedIcon === iconName ? 'bg-indigo-100 text-indigo-600 ring-1 ring-indigo-500 scale-105' : 'text-gray-400 hover:bg-gray-50 hover:text-gray-600'}`}
                            >
                                <IconComp size={16} />
                            </button>
                          );
                      })}
                  </div>
              </div>
              <div className="flex justify-end space-x-2 mt-2 pt-2 border-t border-gray-100">
                 <button 
                    onClick={() => { setIsCreatingFolder(false); setSelectedIcon('Folder'); setNewFolderName(''); }} 
                    className="px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded"
                 >
                    Cancel
                 </button>
                 <button 
                    onClick={handleCreateFolder} 
                    disabled={!newFolderName.trim()}
                    className="px-3 py-1 text-xs bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                 >
                    Create
                 </button>
              </div>
            </div>
          ) : (
             <button 
               onClick={() => setIsCreatingFolder(true)}
               className="w-full flex items-center px-2 py-2 text-xs font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-md mt-2"
             >
               <Plus size={14} className="mr-2" />
               <span>Add Page</span>
             </button>
          )}
        </div>

        <div className="p-3 border-t border-gray-200 bg-gray-50">
           <button 
             onClick={onCreateNote}
             className="w-full mb-2 bg-gray-900 text-white rounded-md py-2 text-sm font-medium hover:bg-gray-800 flex items-center justify-center transition-all shadow-sm hover:shadow"
           >
             <Plus size={16} className="mr-2" />
             New Note
           </button>
           <button 
             onClick={onOpenSettings}
             className="w-full flex items-center justify-center px-2 py-1.5 text-xs text-gray-500 hover:text-gray-900 rounded-md hover:bg-gray-200 transition-colors"
           >
             <Settings size={14} className="mr-2" />
             Settings
           </button>
        </div>
      </div>
    </>
  );
};