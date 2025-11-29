import React, { useState, useEffect, useRef } from 'react';
import { Note } from '../types';
import { AudioRecorder } from './AudioRecorder';
import { summarizeText, generateTitle, continueWriting, analyzeImage, speakText, generateOutline } from '../services/geminiService';
import { Button } from './Button';
import { Modal } from './Modal';
import { Sparkles, Clock, FileText, Download, Star, Trash2, Undo, Redo, PenTool, Hash, X, Maximize2, Minimize2, Copy, Check, Image as ImageIcon, ScanText, Loader2, Layers, ArrowUp, ArrowDown, FileUp, Plus, GalleryHorizontal, Volume2, StopCircle, ListTree, ChevronDown, ChevronRight, SquareDashed } from 'lucide-react';

// Fix for TypeScript error: Property 'webkitAudioContext' does not exist on type 'Window & typeof globalThis'.
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}

interface NoteEditorProps {
  note: Note;
  onUpdate: (updatedNote: Note) => void;
  onDelete: (noteId: string) => void;
  isMobile: boolean;
  onMenuToggle: () => void;
}

interface PdfImage {
  id: string;
  data: string;
  name: string;
}

interface PdfConfig {
  pageSize: 'a4' | 'letter' | 'legal';
  margin: 'small' | 'medium' | 'large';
  includeTitlePage: boolean;
}

// Helper to decode raw PCM data from Gemini TTS
const pcmToAudioBuffer = (buffer: ArrayBuffer, ctx: AudioContext): AudioBuffer => {
    const dataInt16 = new Int16Array(buffer);
    const channelCount = 1;
    const sampleRate = 24000; // Gemini TTS sample rate
    const frameCount = dataInt16.length;
    
    const audioBuffer = ctx.createBuffer(channelCount, frameCount, sampleRate);
    const channelData = audioBuffer.getChannelData(0);
    
    for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
    }
    
    return audioBuffer;
};

export const NoteEditor: React.FC<NoteEditorProps> = ({ note, onUpdate, onDelete, isMobile, onMenuToggle }) => {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState<string[]>(note.tags || []);
  const [newTag, setNewTag] = useState('');
  
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isOutlining, setIsOutlining] = useState(false);
  const [isContinuing, setIsContinuing] = useState(false);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showRecorder, setShowRecorder] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date>(new Date(note.updatedAt));
  const [focusMode, setFocusMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // PDF Builder State
  const [showPdfBuilder, setShowPdfBuilder] = useState(false);
  const [pdfImages, setPdfImages] = useState<PdfImage[]>([]);

  // PDF Export Config State
  const [showPdfExportConfig, setShowPdfExportConfig] = useState(false);
  const [pdfConfig, setPdfConfig] = useState<PdfConfig>({
      pageSize: 'a4',
      margin: 'medium',
      includeTitlePage: true
  });

  // Gallery State
  const [showGallery, setShowGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState<{alt: string, src: string}[]>([]);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  // Outline State
  const [outline, setOutline] = useState<string | null>(null);
  const [isOutlineExpanded, setIsOutlineExpanded] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null); // For Image Analysis
  const simpleImageInputRef = useRef<HTMLInputElement>(null); // For simple image insert
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const dragCounter = useRef(0);

  // History Management
  const [history, setHistory] = useState<{title: string; content: string}[]>([
    { title: note.title, content: note.content }
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const isUndoRedoAction = useRef(false);

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    setTags(note.tags || []);
    setLastSaved(new Date(note.updatedAt));
    setShowRecorder(false);
    setShowDeleteConfirm(false);
    setShowPdfBuilder(false);
    setPdfImages([]);
    setOutline(null);
    setIsOutlineExpanded(false);
    
    setHistory([{ title: note.title, content: note.content }]);
    setHistoryIndex(0);
    
    adjustTextareaHeight();
  }, [note.id]);

  useEffect(() => {
      // Cleanup audio on unmount or note change
      return () => {
          stopSpeaking();
      };
  }, [note.id]);

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  useEffect(() => {
    adjustTextareaHeight();
  }, [content]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (title !== note.title || content !== note.content || JSON.stringify(tags) !== JSON.stringify(note.tags)) {
        handleSave();
      }
    }, 1000);
    return () => clearTimeout(handler);
  }, [title, content, tags]);

  useEffect(() => {
    const handler = setTimeout(() => {
        if (isUndoRedoAction.current) {
            isUndoRedoAction.current = false;
            return;
        }

        const currentSnapshot = history[historyIndex];
        if (currentSnapshot && (currentSnapshot.title !== title || currentSnapshot.content !== content)) {
             const newHistory = history.slice(0, historyIndex + 1);
             newHistory.push({ title, content });
             setHistory(newHistory);
             setHistoryIndex(newHistory.length - 1);
        }
    }, 800); 

    return () => clearTimeout(handler);
  }, [title, content, history, historyIndex]);

  const handleSave = () => {
    onUpdate({
      ...note,
      title,
      content,
      tags,
      updatedAt: Date.now(),
    });
    setLastSaved(new Date());
  };

  const handleUndo = () => {
      const currentSnapshot = history[historyIndex];
      const isDirty = currentSnapshot && (currentSnapshot.title !== title || currentSnapshot.content !== content);

      if (isDirty) {
          isUndoRedoAction.current = true;
          setTitle(currentSnapshot.title);
          setContent(currentSnapshot.content);
      } else if (historyIndex > 0) {
          isUndoRedoAction.current = true;
          const prevIndex = historyIndex - 1;
          const prevState = history[prevIndex];
          setTitle(prevState.title);
          setContent(prevState.content);
          setHistoryIndex(prevIndex);
      }
  };

  const handleRedo = () => {
      if (historyIndex < history.length - 1) {
          isUndoRedoAction.current = true;
          const nextIndex = historyIndex + 1;
          const nextState = history[nextIndex];
          setTitle(nextState.title);
          setContent(nextState.content);
          setHistoryIndex(nextIndex);
      }
  };

  useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
              e.preventDefault();
              if (e.shiftKey) {
                  handleRedo();
              } else {
                  handleUndo();
              }
          }
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
              e.preventDefault();
              handleRedo();
          }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [history, historyIndex, title, content]);

  const toggleFavorite = () => {
      onUpdate({
          ...note,
          isFavorite: !note.isFavorite,
          updatedAt: Date.now()
      });
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && newTag.trim()) {
      e.preventDefault();
      const tagToAdd = newTag.trim();
      if (!tags.includes(tagToAdd)) {
        setTags(prev => [...prev, tagToAdd]);
      }
      setNewTag('');
    } else if (e.key === 'Backspace' && !newTag && tags.length > 0) {
      setTags(prev => prev.slice(0, -1));
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSummarize = async () => {
    setIsSummarizing(true);
    const summary = await summarizeText(content);
    const updatedContent = `${content}\n\n## 🤖 AI Summary\n${summary}`;
    setContent(updatedContent);
    
    if (title === 'Untitled' || title === '') {
        const newTitle = await generateTitle(content);
        setTitle(newTitle);
    }

    setIsSummarizing(false);
  };

  const handleGenerateOutline = async () => {
      if (!content) return;
      setIsOutlining(true);
      const result = await generateOutline(content);
      setOutline(result);
      setIsOutlineExpanded(true);
      setIsOutlining(false);
  };

  const handleContinueWriting = async () => {
    setIsContinuing(true);
    // Uses Flash Lite for speed
    const continuation = await continueWriting(content);
    if (continuation) {
       setContent(prev => prev + (prev.endsWith(' ') ? '' : ' ') + continuation);
    }
    setIsContinuing(false);
  };

  const stopSpeaking = () => {
      if (audioSourceRef.current) {
          try {
            audioSourceRef.current.stop();
          } catch (e) {}
          audioSourceRef.current = null;
      }
      setIsSpeaking(false);
  };

  const handleSpeak = async () => {
      if (isSpeaking) {
          stopSpeaking();
          return;
      }
      
      if (!content) return;

      setIsSpeaking(true);
      const audioData = await speakText(content);
      
      if (audioData) {
          if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
          }
          
          try {
              // Gemini TTS returns raw PCM, decode manually
              const audioBuffer = pcmToAudioBuffer(audioData, audioContextRef.current);
              
              const source = audioContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(audioContextRef.current.destination);
              
              audioSourceRef.current = source;
              source.onended = () => setIsSpeaking(false);
              source.start(0);
          } catch (e) {
              console.error("Playback error", e);
              setIsSpeaking(false);
          }
      } else {
          setIsSpeaking(false);
      }
  };

  const handleTranscription = (text: string) => {
    const newContent = content ? `${content}\n\n${text}` : text;
    setContent(newContent);
  };

  // Simple Image Insert
  const handleSimpleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const imageMarkdown = `\n![${file.name}](${base64String})\n`;
      setContent(prev => prev + imageMarkdown);
      
      if (simpleImageInputRef.current) simpleImageInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleInsertPlaceholder = () => {
      setContent(prev => prev + (prev.endsWith('\n') ? '\n' : '\n\n') + '**[Image Description]**\n');
  };

  // Reusable Image Analysis Logic
  const processImageForAnalysis = (file: File) => {
      if (!file.type.startsWith('image/')) return;
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        setIsProcessingImg(true);
        
        // Use Gemini 3 Pro for detailed analysis
        const analysis = await analyzeImage(base64String);
        
        const imageMarkdown = `\n![Uploaded Image](${base64String})\n`;
        const textMarkdown = `\n**🔍 AI Analysis:**\n> ${analysis.replace(/\n/g, '\n> ')}\n`;
        
        setContent(prev => prev + imageMarkdown + textMarkdown);
        setIsProcessingImg(false);
      };
      reader.readAsDataURL(file);
  };

  // Image Analysis (Gemini 3 Pro) - Input Handler
  const handleImageAnalysis = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        processImageForAnalysis(file);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag and Drop Handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
       const file = e.dataTransfer.files[0];
       processImageForAnalysis(file);
    }
  };

  // Multiple Image Upload (PDF Builder)
  const handlePdfImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          const newImages: PdfImage[] = [];
          let processedCount = 0;
          const files = Array.from(e.target.files) as File[];

          files.forEach(file => {
              const reader = new FileReader();
              reader.onloadend = () => {
                  newImages.push({
                      id: Math.random().toString(36).substr(2, 9),
                      data: reader.result as string,
                      name: file.name
                  });
                  processedCount++;
                  if (processedCount === files.length) {
                      setPdfImages(prev => [...prev, ...newImages]);
                  }
              };
              reader.readAsDataURL(file);
          });
      }
      if (pdfInputRef.current) pdfInputRef.current.value = '';
  };

  const movePdfImage = (index: number, direction: 'up' | 'down') => {
      if (direction === 'up' && index > 0) {
          const newImages = [...pdfImages];
          [newImages[index], newImages[index - 1]] = [newImages[index - 1], newImages[index]];
          setPdfImages(newImages);
      } else if (direction === 'down' && index < pdfImages.length - 1) {
          const newImages = [...pdfImages];
          [newImages[index], newImages[index + 1]] = [newImages[index + 1], newImages[index]];
          setPdfImages(newImages);
      }
  };

  const removePdfImage = (index: number) => {
      setPdfImages(pdfImages.filter((_, i) => i !== index));
  };

  const generatePdfFromImages = () => {
      const printWindow = window.open('', '', 'height=800,width=800');
      if (printWindow) {
          printWindow.document.write('<html><head><title>Generated PDF</title><style>body{margin:0;padding:0;background:#333;display:flex;flex-direction:column;align-items:center;} .page{background:white;width:100%;max-width:210mm;min-height:297mm;padding:10mm;box-sizing:border-box;margin-bottom:10px;display:flex;justify-content:center;align-items:center;} img{max-width:100%;max-height:100%;object-fit:contain;} @media print { body{background:white;} .page{margin:0;page-break-after:always;height:100vh;} }</style></head><body>');
          
          pdfImages.forEach(img => {
              printWindow.document.write(`<div class="page"><img src="${img.data}" /></div>`);
          });
          
          printWindow.document.write(`
            <script>
              window.onload = function() {
                setTimeout(function() { window.print(); }, 500);
              }
            </script>
          `);
          printWindow.document.write('</body></html>');
          printWindow.document.close();
      }
  };

  const insertImagesToNote = () => {
      const markdownImages = pdfImages.map(img => `![${img.name}](${img.data})`).join('\n\n');
      setContent(prev => prev + '\n\n' + markdownImages);
      setShowPdfBuilder(false);
      setPdfImages([]);
  };

  const handleExportPDF = () => {
      const printWindow = window.open('', '', 'height=600,width=800');
      if (printWindow) {
          // Map margin setting to CSS values
          const margins = {
              small: '10mm',
              medium: '20mm',
              large: '30mm'
          };
          const pageMargin = margins[pdfConfig.margin];

          const htmlContent = content
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/\*\*(.*)\*\*/gim, '<b>$1</b>')
            .replace(/\*(.*)\*/gim, '<i>$1</i>')
            .replace(/^\s*-\s+(.*)$/gim, '&bull; $1<br/>') // Basic bullet point support
            .replace(/!\[(.*?)\]\((.*?)\)/gim, '<img src="$2" alt="$1" style="max-width:100%; margin: 10px 0; border-radius: 8px;" />')
            .replace(/\n/gim, '<br />');

          printWindow.document.write('<html><head><title>' + title + '</title>');
          printWindow.document.write(`
            <style>
                @page {
                    size: ${pdfConfig.pageSize};
                    margin: ${pageMargin};
                }
                body { 
                    padding: 0;
                    margin: 0;
                    font-family: Merriweather, serif; 
                }
                .content {
                    white-space: pre-wrap; 
                    line-height: 1.6;
                }
                .title-page {
                    height: 90vh;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    text-align: center;
                    page-break-after: always;
                }
                h1 { font-size: 24pt; margin-bottom: 20px; }
            </style>
          `);
          printWindow.document.write('</head><body>');
          
          if (pdfConfig.includeTitlePage) {
              printWindow.document.write(`
                <div class="title-page">
                    <h1 style="font-size: 32pt;">${title || 'Untitled Note'}</h1>
                    <p style="color: #666; font-size: 14pt;">${new Date().toLocaleDateString()}</p>
                </div>
              `);
          }

          if (!pdfConfig.includeTitlePage) {
             printWindow.document.write('<h1>' + title + '</h1>');
          }

          printWindow.document.write('<div class="content">' + htmlContent + '</div>');
          
          // Script to trigger print after load
          printWindow.document.write(`
            <script>
              window.onload = function() {
                 setTimeout(function() { window.print(); }, 500);
              }
            </script>
          `);
          
          printWindow.document.write('</body></html>');
          printWindow.document.close();
          setShowPdfExportConfig(false);
      }
  };

  const handleCopyContent = () => {
      navigator.clipboard.writeText(title + '\n\n' + content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenGallery = () => {
      const regex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      const imgs = [];
      let match;
      while ((match = regex.exec(content)) !== null) {
          imgs.push({ alt: match[1] || 'Image', src: match[2] });
      }
      setGalleryImages(imgs);
      setShowGallery(true);
  };

  const wordCount = content.trim().split(/\s+/).filter(w => w.length > 0).length;
  const readTime = Math.ceil(wordCount / 200);

  return (
    <div 
        className="flex flex-col h-full bg-white relative"
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
    >
      {/* Drag Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 bg-indigo-50/90 backdrop-blur-sm flex flex-col items-center justify-center m-4 rounded-xl border-4 border-dashed border-indigo-400 animate-pulse pointer-events-none">
           <div className="bg-white p-6 rounded-full shadow-xl mb-6">
               <ScanText size={48} className="text-indigo-600" />
           </div>
           <h3 className="text-3xl font-bold text-indigo-900 mb-2">Drop Image to Analyze</h3>
           <p className="text-indigo-600 font-medium">Gemini 3 Pro will describe this image for you</p>
        </div>
      )}

      {/* Hidden Inputs */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageAnalysis} 
        accept="image/*" 
        className="hidden" 
      />
      
      <input 
        type="file" 
        ref={simpleImageInputRef} 
        onChange={handleSimpleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />
      
      <input 
        type="file" 
        ref={pdfInputRef} 
        onChange={handlePdfImagesUpload} 
        accept="image/*" 
        multiple
        className="hidden" 
      />

      {!focusMode && (
          <div className="flex items-center justify-between px-6 py-3 border-b border-gray-100 sticky top-0 bg-white/90 backdrop-blur-sm z-20 transition-all">
            <div className="flex items-center">
                {isMobile && (
                    <button onClick={onMenuToggle} className="mr-3 text-gray-500">
                        <div className="space-y-1">
                            <div className="w-4 h-0.5 bg-gray-600"></div>
                            <div className="w-4 h-0.5 bg-gray-600"></div>
                            <div className="w-4 h-0.5 bg-gray-600"></div>
                        </div>
                    </button>
                )}
                <div className="text-xs text-gray-400 flex items-center space-x-3">
                    <span className="flex items-center"><Clock size={12} className="mr-1" /> {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="hidden sm:inline-block w-1 h-1 bg-gray-300 rounded-full"></span>
                    <span className="hidden sm:inline-block">{readTime} min read</span>
                </div>
            </div>
            <div className="flex items-center space-x-1">
                <Button variant="ghost" size="sm" onClick={handleUndo} title="Undo" disabled={historyIndex === 0 && title === history[0].title}>
                    <Undo size={16} />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleRedo} title="Redo" disabled={historyIndex >= history.length - 1}>
                    <Redo size={16} />
                </Button>
                <div className="h-4 w-px bg-gray-200 mx-1"></div>
                
                {/* AI Continue Writing Button */}
                <Button variant="ghost" size="sm" onClick={handleContinueWriting} title="Fast AI Continue (Gemini Lite)" disabled={isContinuing || !content}>
                    {isContinuing ? <Loader2 className="animate-spin" size={16} /> : <PenTool size={16} />}
                </Button>

                {/* TTS Button */}
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleSpeak} 
                    title={isSpeaking ? "Stop Speaking" : "Read Aloud (Gemini TTS)"}
                    className={isSpeaking ? "text-indigo-600 bg-indigo-50" : ""}
                >
                    {isSpeaking ? <StopCircle size={16} className="animate-pulse" /> : <Volume2 size={16} />}
                </Button>

                {/* Image to PDF Builder Button */}
                <Button variant="ghost" size="sm" onClick={() => setShowPdfBuilder(true)} title="Image to PDF Builder">
                    <Layers size={16} />
                </Button>
                
                {/* Gallery Button */}
                <Button variant="ghost" size="sm" onClick={handleOpenGallery} title="View Image Gallery">
                    <GalleryHorizontal size={16} />
                </Button>

                {/* Simple Image Insert Button */}
                <Button variant="ghost" size="sm" onClick={() => simpleImageInputRef.current?.click()} title="Insert Image">
                    <ImageIcon size={16} />
                </Button>

                {/* Image Placeholder Button */}
                <Button variant="ghost" size="sm" onClick={handleInsertPlaceholder} title="Insert Image Placeholder">
                    <SquareDashed size={16} />
                </Button>

                {/* Image Analysis Button */}
                <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} title="Analyze Image (Gemini 3 Pro)">
                    {isProcessingImg ? <Loader2 size={16} className="animate-spin text-indigo-600" /> : <ScanText size={16} />}
                </Button>

                <Button variant="ghost" size="sm" onClick={() => setShowPdfExportConfig(true)} title="Export PDF">
                    <Download size={16} />
                </Button>
                <div className="h-4 w-px bg-gray-200 mx-1"></div>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleFavorite}
                    className={note.isFavorite ? "text-yellow-500 hover:text-yellow-600" : "text-gray-400 hover:text-yellow-500"}
                >
                    <Star size={18} fill={note.isFavorite ? "currentColor" : "none"} />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(true)} className="text-gray-400 hover:text-red-500">
                    <Trash2 size={16} />
                </Button>
                <div className="h-4 w-px bg-gray-200 mx-1"></div>
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setFocusMode(true)}
                    title="Focus Mode"
                    className="text-gray-500 hover:text-indigo-600"
                >
                   <Maximize2 size={16} />
                </Button>
            </div>
          </div>
      )}

      {focusMode && (
          <button 
            onClick={() => setFocusMode(false)}
            className="absolute top-4 right-6 z-30 p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors opacity-0 hover:opacity-100 focus:opacity-100 duration-300"
            title="Exit Focus Mode"
          >
              <Minimize2 size={16} />
          </button>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className={`mx-auto px-6 py-8 pb-32 transition-all duration-500 ${focusMode ? 'max-w-4xl mt-10' : 'max-w-3xl'}`}>
          
          {showRecorder && (
              <div className="mb-8 animate-fade-in-down">
                  <AudioRecorder onTranscriptionComplete={handleTranscription} />
              </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled Note"
            className="w-full text-4xl sm:text-5xl font-bold text-gray-900 placeholder-gray-300 border-none focus:outline-none focus:ring-0 bg-transparent mb-6 tracking-tight leading-tight"
          />

          {outline && (
             <div className="mb-6 bg-indigo-50/40 rounded-lg border border-indigo-100 overflow-hidden shadow-sm animate-fade-in-down">
                 <div className="flex items-center justify-between p-3 bg-indigo-50/60 border-b border-indigo-100">
                     <button 
                        onClick={() => setIsOutlineExpanded(!isOutlineExpanded)}
                        className="flex items-center text-sm font-semibold text-indigo-900 hover:text-indigo-700 transition-colors flex-1"
                     >
                         <ListTree size={16} className="mr-2 text-indigo-500" />
                         <span>AI Generated Outline</span>
                         <span className="ml-2 text-indigo-300">
                            {isOutlineExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                         </span>
                     </button>
                     <div className="flex items-center space-x-1">
                        <button 
                            onClick={() => {
                                const element = document.createElement("a");
                                const file = new Blob([outline], {type: 'text/markdown'});
                                element.href = URL.createObjectURL(file);
                                element.download = "outline.md";
                                document.body.appendChild(element);
                                element.click();
                            }}
                            className="p-1.5 text-indigo-400 hover:text-indigo-700 hover:bg-indigo-100 rounded transition-colors" 
                            title="Download Outline"
                        >
                            <Download size={14} />
                        </button>
                        <button 
                            onClick={() => setOutline(null)} 
                            className="p-1.5 text-indigo-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors" 
                            title="Dismiss"
                        >
                            <X size={14} />
                        </button>
                     </div>
                 </div>
                 {isOutlineExpanded && (
                     <div className="p-4 bg-white/60 text-sm text-gray-800 font-serif leading-relaxed whitespace-pre-wrap">
                         {outline}
                     </div>
                 )}
             </div>
          )}

          <div className={`flex flex-wrap items-center gap-2 mb-8 text-sm transition-opacity ${focusMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
             <div className="flex items-center text-gray-400">
                <Hash size={14} className="mr-1" />
             </div>
             {tags.map(tag => (
                 <span key={tag} className="bg-gray-100 text-gray-600 px-2 py-1 rounded-md flex items-center transition-all hover:bg-gray-200">
                     <span className="mr-1 opacity-50">#</span>{tag}
                     <button onClick={() => removeTag(tag)} className="ml-1.5 text-gray-400 hover:text-red-500 focus:outline-none rounded-full p-0.5">
                         <X size={10} strokeWidth={3} />
                     </button>
                 </span>
             ))}
             <input 
                 type="text" 
                 value={newTag}
                 onChange={(e) => setNewTag(e.target.value)}
                 onKeyDown={handleAddTag}
                 placeholder="Add tag (enter or comma)..."
                 className="bg-transparent border-none focus:ring-0 text-gray-500 placeholder-gray-300 min-w-[200px] focus:outline-none text-sm"
             />
          </div>

          <div className={`border-b border-gray-100 mb-8 ${focusMode ? 'opacity-0' : 'opacity-100'}`}></div>
          
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing..."
            className="w-full min-h-[60vh] resize-none text-lg sm:text-xl text-gray-800 placeholder-gray-300 border-none focus:outline-none focus:ring-0 bg-transparent leading-loose overflow-hidden font-serif"
            spellCheck={false}
          />
        </div>
      </div>
      
      {!focusMode && (
          <div className="absolute bottom-0 inset-x-0 bg-white/95 backdrop-blur border-t border-gray-100 py-3 px-6 text-xs text-gray-400 flex justify-between items-center z-20">
              <div className="flex items-center space-x-4">
                  <span>{wordCount} words</span>
                  <span>{content.length} chars</span>
              </div>
              
              <div className="flex items-center space-x-2">
                 <button 
                     onClick={() => setShowRecorder(!showRecorder)}
                     className={`px-3 py-1.5 rounded-md flex items-center space-x-2 transition-colors ${showRecorder ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-100'}`}
                 >
                     <div className={`w-2 h-2 rounded-full ${showRecorder ? 'bg-indigo-500' : 'bg-red-500'}`}></div>
                     <span>{showRecorder ? 'Hide Recorder' : 'Record'}</span>
                 </button>
                 
                 <div className="h-4 w-px bg-gray-200 mx-2"></div>

                 <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={handleContinueWriting}
                    disabled={isContinuing || !content}
                    icon={isContinuing ? <Loader2 className="animate-spin" size={14}/> : <PenTool size={14} />}
                >
                   Continue
                </Button>
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleGenerateOutline}
                    disabled={isOutlining || !content}
                    icon={isOutlining ? <Loader2 className="animate-spin" size={14} /> : <ListTree size={14} />}
                >
                    Outline
                </Button>
                <Button 
                    variant="primary" 
                    size="sm" 
                    onClick={handleSummarize} 
                    disabled={isSummarizing || !content}
                    icon={isSummarizing ? <Loader2 className="animate-spin" size={14}/> : <Sparkles size={14} />}
                >
                    Summarize
                </Button>
              </div>
          </div>
      )}

      <div className="absolute bottom-20 right-6 lg:hidden z-20">
          <button 
             onClick={() => setShowRecorder(!showRecorder)}
             className="w-12 h-12 bg-indigo-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-indigo-700 transition-colors"
          >
             {showRecorder ? <X size={20} /> : <div className="relative"><span className="absolute -top-1 -right-1 w-2 h-2 bg-red-400 rounded-full animate-ping"></span><FileText size={20} /></div>}
          </button>
      </div>

      <Modal isOpen={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Delete Note?">
          <div className="space-y-4">
              <p className="text-gray-600">
                  Are you sure you want to delete <span className="font-semibold">"{title || 'Untitled'}"</span>? 
                  This action cannot be undone.
              </p>
              <div className="flex justify-end space-x-3 pt-2">
                  <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
                      Cancel
                  </Button>
                  <Button variant="danger" onClick={() => onDelete(note.id)}>
                      Delete Forever
                  </Button>
              </div>
          </div>
      </Modal>

      {/* Image Gallery Modal */}
      <Modal isOpen={showGallery} onClose={() => setShowGallery(false)} title="Image Gallery">
          <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-1">
              {galleryImages.length === 0 ? (
                  <div className="text-center py-10 text-gray-400">
                      <ImageIcon size={48} className="mx-auto mb-3 opacity-30" />
                      <p>No images found in this note.</p>
                      <p className="text-xs mt-1">Insert images to see them here.</p>
                  </div>
              ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {galleryImages.map((img, idx) => (
                          <div 
                            key={idx} 
                            onClick={() => setLightboxImage(img.src)}
                            className="aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity relative group border border-gray-200"
                          >
                              <img src={img.src} alt={img.alt} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                  <Maximize2 className="text-white opacity-0 group-hover:opacity-100 drop-shadow-md" size={24} />
                              </div>
                          </div>
                      ))}
                  </div>
              )}
          </div>
          <div className="mt-4 flex justify-end">
              <Button variant="secondary" onClick={() => setShowGallery(false)}>Close</Button>
          </div>
      </Modal>

      {/* Lightbox Overlay */}
      {lightboxImage && (
          <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
              <button 
                 onClick={() => setLightboxImage(null)}
                 className="absolute top-4 right-4 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all"
              >
                  <X size={24} />
              </button>
              <img 
                 src={lightboxImage} 
                 alt="Full view" 
                 className="max-w-full max-h-[90vh] object-contain rounded-md shadow-2xl"
              />
          </div>
      )}

      {/* PDF Export Config Modal */}
      <Modal isOpen={showPdfExportConfig} onClose={() => setShowPdfExportConfig(false)} title="PDF Export Settings">
          <div className="space-y-4">
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Page Size</label>
                  <div className="flex space-x-2">
                      <button 
                        onClick={() => setPdfConfig({...pdfConfig, pageSize: 'a4'})}
                        className={`flex-1 py-2 px-3 border rounded-md text-sm ${pdfConfig.pageSize === 'a4' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                      >
                          A4
                      </button>
                      <button 
                        onClick={() => setPdfConfig({...pdfConfig, pageSize: 'letter'})}
                        className={`flex-1 py-2 px-3 border rounded-md text-sm ${pdfConfig.pageSize === 'letter' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                      >
                          Letter
                      </button>
                      <button 
                        onClick={() => setPdfConfig({...pdfConfig, pageSize: 'legal'})}
                        className={`flex-1 py-2 px-3 border rounded-md text-sm ${pdfConfig.pageSize === 'legal' ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                      >
                          Legal
                      </button>
                  </div>
              </div>
              
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Margins</label>
                  <div className="flex space-x-2">
                      {(['small', 'medium', 'large'] as const).map(m => (
                          <button
                            key={m}
                            onClick={() => setPdfConfig({...pdfConfig, margin: m})}
                            className={`flex-1 py-2 px-3 border rounded-md text-sm capitalize ${pdfConfig.margin === m ? 'bg-indigo-50 border-indigo-500 text-indigo-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                          >
                              {m}
                          </button>
                      ))}
                  </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                  <input 
                    type="checkbox" 
                    id="titlePage" 
                    checked={pdfConfig.includeTitlePage}
                    onChange={(e) => setPdfConfig({...pdfConfig, includeTitlePage: e.target.checked})}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="titlePage" className="text-sm text-gray-700">Include Title Page</label>
              </div>

              <div className="flex justify-end pt-4 space-x-3">
                  <Button variant="secondary" onClick={() => setShowPdfExportConfig(false)}>Cancel</Button>
                  <Button variant="primary" onClick={handleExportPDF} icon={<Download size={16} />}>Export PDF</Button>
              </div>
          </div>
      </Modal>

      {/* Image to PDF Builder Modal */}
      <Modal isOpen={showPdfBuilder} onClose={() => setShowPdfBuilder(false)} title="Image to PDF Builder">
          <div className="flex flex-col h-[500px]">
              <div className="flex-1 overflow-y-auto mb-4 custom-scrollbar pr-2">
                  {pdfImages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-lg">
                          <ImageIcon size={48} className="mb-4 opacity-50" />
                          <p>No images selected.</p>
                          <Button variant="secondary" size="sm" onClick={() => pdfInputRef.current?.click()} className="mt-4">
                              <Plus size={14} className="mr-2" /> Select Images
                          </Button>
                      </div>
                  ) : (
                      <div className="space-y-2">
                          {pdfImages.map((img, index) => (
                              <div key={img.id} className="flex items-center p-2 bg-white border border-gray-200 rounded-lg group hover:shadow-sm transition-all">
                                  <div className="w-12 h-12 bg-gray-100 rounded-md overflow-hidden flex-shrink-0 mr-3 border border-gray-200">
                                      <img src={img.data} alt={img.name} className="w-full h-full object-cover" />
                                  </div>
                                  <div className="flex-1 min-w-0 mr-2">
                                      <p className="text-sm font-medium text-gray-700 truncate" title={img.name}>{img.name}</p>
                                      <p className="text-xs text-gray-400">Page {index + 1}</p>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                      <button 
                                        onClick={() => movePdfImage(index, 'up')} 
                                        disabled={index === 0}
                                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded disabled:opacity-30 disabled:hover:bg-transparent"
                                      >
                                          <ArrowUp size={14} />
                                      </button>
                                      <button 
                                        onClick={() => movePdfImage(index, 'down')} 
                                        disabled={index === pdfImages.length - 1}
                                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded disabled:opacity-30 disabled:hover:bg-transparent"
                                      >
                                          <ArrowDown size={14} />
                                      </button>
                                      <div className="w-px h-4 bg-gray-200 mx-1"></div>
                                      <button 
                                        onClick={() => removePdfImage(index)}
                                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                                      >
                                          <X size={14} />
                                      </button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
              
              <div className="border-t border-gray-100 pt-4 flex flex-col space-y-3">
                  <div className="flex justify-between items-center">
                     <Button variant="ghost" size="sm" onClick={() => pdfInputRef.current?.click()} icon={<Plus size={14} />}>
                         Add More
                     </Button>
                     <span className="text-xs text-gray-400">{pdfImages.length} images selected</span>
                  </div>
                  <div className="flex space-x-2">
                      <Button variant="secondary" className="flex-1" onClick={generatePdfFromImages} disabled={pdfImages.length === 0} icon={<FileUp size={16} />}>
                          Download PDF
                      </Button>
                      <Button variant="primary" className="flex-1" onClick={insertImagesToNote} disabled={pdfImages.length === 0} icon={<FileText size={16} />}>
                          Insert to Note
                      </Button>
                  </div>
              </div>
          </div>
      </Modal>
    </div>
  );
};