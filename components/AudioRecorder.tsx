import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { Button } from './Button';

// Define types for Web Speech API
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  }
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: { new (): SpeechRecognition };
    webkitSpeechRecognition?: { new (): SpeechRecognition };
  }
}

interface AudioRecorderProps {
  onTranscriptionComplete: (text: string) => void;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({ onTranscriptionComplete }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    // Initialize Web Speech API
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      
      if (SpeechRecognition) {
          recognitionRef.current = new SpeechRecognition();
          recognitionRef.current.continuous = true;
          recognitionRef.current.interimResults = true;
          recognitionRef.current.lang = 'en-US';

          recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
              } else {
                interimTranscript += event.results[i][0].transcript;
              }
            }
            setTranscript(prev => {
                if (finalTranscript) return prev + ' ' + finalTranscript;
                return prev; 
            });
          };

          recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
            console.error('Speech recognition error', event.error);
            if (event.error === 'not-allowed') {
                setError("Microphone access denied.");
            } else {
                setError(`Error: ${event.error}`);
            }
            stopTimer();
            setIsRecording(false);
          };
          
          recognitionRef.current.onend = () => {
              if (isRecording) {
                  stopTimer();
                  setIsRecording(false);
              }
          };
      }
    } else {
      setError("Browser not supported (Use Chrome/Safari).");
    }

    return () => {
      stopTimer();
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startTimer = () => {
      setElapsedTime(0);
      timerRef.current = window.setInterval(() => {
          setElapsedTime(prev => prev + 1);
      }, 1000);
  };

  const stopTimer = () => {
      if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
      }
  };

  const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = () => {
    setError(null);
    setTranscript('');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
        setIsRecording(true);
        startTimer();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      stopTimer();
      setIsRecording(false);
      // Small delay to ensure final transcript is processed
      setTimeout(() => {
          onTranscriptionComplete(transcript);
      }, 500);
    }
  };

  if (error) {
      return (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm flex items-center border border-red-100">
              <AlertCircle size={18} className="mr-3 text-red-500" />
              {error}
          </div>
      )
  }

  return (
    <div className="bg-gradient-to-br from-indigo-900 to-gray-900 rounded-xl p-6 text-white shadow-xl mb-6 relative overflow-hidden">
        {/* Abstract Background Decoration */}
        <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-24 h-24 bg-indigo-500 opacity-10 rounded-full blur-xl pointer-events-none"></div>

      <div className="flex items-center justify-between mb-6 relative z-10">
        <div className="flex items-center space-x-3">
            <div className={`w-2.5 h-2.5 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
            <h3 className="font-medium text-indigo-50 tracking-wide text-sm uppercase">
                {isRecording ? 'Live Recording' : 'Voice Note'}
            </h3>
        </div>
        <div className="font-mono text-xl font-light tracking-wider opacity-90">
            {formatTime(elapsedTime)}
        </div>
      </div>
      
      {/* Visualizer Animation */}
      <div className="h-16 flex items-center justify-center space-x-1 mb-6">
          {isRecording ? (
             Array.from({ length: 20 }).map((_, i) => (
                 <div 
                    key={i}
                    className="w-1.5 bg-indigo-400 rounded-full animate-music-bar"
                    style={{ 
                        height: `${Math.max(20, Math.random() * 100)}%`,
                        animationDelay: `${i * 0.05}s`,
                        opacity: 0.8
                    }}
                 ></div>
             ))
          ) : (
            <div className="text-center text-indigo-200/50 flex flex-col items-center">
                <Mic size={32} className="mb-2 opacity-50" />
                <span className="text-xs">Tap start to record</span>
            </div>
          )}
      </div>

      <div className="mb-6 min-h-[40px] max-h-[100px] overflow-y-auto text-center px-4 custom-scrollbar">
        <p className="text-lg font-serif text-indigo-100 leading-relaxed opacity-90">
            {transcript || (isRecording ? "Listening..." : "Ready to transcribe your thoughts...")}
        </p>
      </div>

      <div className="flex justify-center relative z-10">
        {!isRecording ? (
          <button 
            onClick={startRecording} 
            className="flex items-center justify-center w-14 h-14 bg-red-500 hover:bg-red-600 rounded-full shadow-lg shadow-red-500/30 transition-all hover:scale-105 active:scale-95 group"
            title="Start Recording"
          >
            <Mic size={24} className="text-white group-hover:text-red-50 transition-colors" />
          </button>
        ) : (
          <button 
            onClick={stopRecording} 
            className="flex items-center space-x-2 px-6 py-3 bg-white text-gray-900 rounded-full font-semibold shadow-lg hover:bg-gray-50 transition-all active:scale-95"
          >
            <Square size={18} fill="currentColor" />
            <span>Stop & Save</span>
          </button>
        )}
      </div>

      <style>{`
        @keyframes music-bar {
          0%, 100% { height: 20%; }
          50% { height: 80%; }
        }
        .animate-music-bar {
          animation: music-bar 0.8s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  );
};