import React, { useState, useRef, useEffect } from 'react';
import { generateSpeech, generateLongSpeech } from './services/geminiService';
import VoiceSelector from './components/VoiceSelector';
import HistoryItem from './components/HistoryItem';
import MediaPlayer from './components/MediaPlayer';
import ApiKeyModal from './components/ApiKeyModal';
import { VoiceName, GenerationHistoryItem, GeminiModel } from './types';
import { Loader2, Key, Zap, Sparkles, ExternalLink } from 'lucide-react';

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [styleInstructions, setStyleInstructions] = useState<string>('Read aloud in a warm and friendly tone: ');
  const [voice, setVoice] = useState<VoiceName>(VoiceName.Puck);
  const [model, setModel] = useState<GeminiModel>(GeminiModel.Flash);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isLongForm, setIsLongForm] = useState<boolean>(false);
  const [progress, setProgress] = useState<{current: number, total: number} | null>(null);
  
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [currentHistoryItem, setCurrentHistoryItem] = useState<GenerationHistoryItem | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  
  // Playback state
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio element and listeners
  useEffect(() => {
    audioRef.current = new Audio();
    
    const onTimeUpdate = () => {
        if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
        }
    };

    const onLoadedMetadata = () => {
        if (audioRef.current) {
            setDuration(audioRef.current.duration);
        }
    };

    const onEnded = () => setIsPlaying(false);
    
    const onError = () => {
        setIsPlaying(false);
        setError("Playback failed.");
    };

    audioRef.current.addEventListener('timeupdate', onTimeUpdate);
    audioRef.current.addEventListener('loadedmetadata', onLoadedMetadata);
    audioRef.current.addEventListener('ended', onEnded);
    audioRef.current.addEventListener('error', onError);

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeEventListener('timeupdate', onTimeUpdate);
        audioRef.current.removeEventListener('loadedmetadata', onLoadedMetadata);
        audioRef.current.removeEventListener('ended', onEnded);
        audioRef.current.removeEventListener('error', onError);
        audioRef.current = null;
      }
    };
  }, []);

  const handleGenerate = async () => {
    if (!text.trim()) return;

    setIsGenerating(true);
    setError(null);
    setProgress(null);

    try {
      let result;
      
      if (isLongForm) {
        // Use the long form parallel generator
        result = await generateLongSpeech(
          text, 
          voice,
          model, 
          styleInstructions.trim(),
          (curr, total) => setProgress({ current: curr, total })
        );
      } else {
        // Standard single request
        result = await generateSpeech(text, voice, model, styleInstructions.trim());
      }
      
      const { audioBlob, duration: estimatedDuration } = result;
      const url = URL.createObjectURL(audioBlob);

      const newItem: GenerationHistoryItem = {
        id: crypto.randomUUID(),
        text: text.trim().slice(0, 100) + (text.length > 100 ? '...' : ''), // Truncate display text
        voice,
        model,
        timestamp: Date.now(),
        audioUrl: url,
        duration: estimatedDuration,
      };

      setHistory((prev) => [newItem, ...prev]);
      playAudio(url, newItem);
    } catch (err: any) {
      setError(err.message || 'Failed to generate speech.');
    } finally {
      setIsGenerating(false);
      setProgress(null);
    }
  };

  const playAudio = (url: string, item?: GenerationHistoryItem) => {
    if (!audioRef.current) return;

    const targetItem = item || history.find(i => i.audioUrl === url);

    if (currentAudioUrl === url) {
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play()
                .then(() => setIsPlaying(true))
                .catch(e => {
                    console.error("Resume error", e);
                    setIsPlaying(false);
                });
        }
        return;
    }

    // New track
    if (targetItem) {
        setCurrentHistoryItem(targetItem);
    }
    
    // Reset state for new track
    audioRef.current.pause();
    audioRef.current.src = url;
    audioRef.current.currentTime = 0;
    setCurrentTime(0);
    // Use estimated duration initially until metadata loads
    setDuration(targetItem?.duration || 0); 
    
    setCurrentAudioUrl(url);

    audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(e => {
            console.error("Play error", e);
            setIsPlaying(false);
        });
  };

  const handleSeek = (time: number) => {
      if (audioRef.current) {
          // Clamp time
          const newTime = Math.max(0, Math.min(time, duration));
          audioRef.current.currentTime = newTime;
          setCurrentTime(newTime);
      }
  };

  const handleClosePlayer = () => {
      if(audioRef.current) {
          audioRef.current.pause();
          setIsPlaying(false);
          setCurrentAudioUrl(null);
          setCurrentHistoryItem(null);
      }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => {
        const itemToDelete = prev.find(i => i.id === id);
        if (itemToDelete && itemToDelete.audioUrl !== currentAudioUrl) {
            URL.revokeObjectURL(itemToDelete.audioUrl);
        }
        return prev.filter(item => item.id !== id);
    });
    if (currentAudioUrl && history.find(i => i.id === id)?.audioUrl === currentAudioUrl) {
        handleClosePlayer();
    }
  };

  const handlePreset = (presetText: string, presetStyle: string) => {
    setText(presetText);
    setStyleInstructions(presetStyle);
  };

  return (
    <div className="relative h-screen w-full flex flex-col font-sans overflow-hidden text-gray-100">
      
      {/* Background Image */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('https://cdn.fondecranvip.com/2025/07/a4vylxR4-fond-decran-Pepe-the-Frog-76.webp')" }}
      >
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
      </div>

      {/* Main Content (Z-Index above background) */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Top Header */}
        <header className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-black/20 backdrop-blur-sm shrink-0">
          <span className="text-white font-medium text-lg drop-shadow-md">متن به صوت جمینای</span>
          <div className="flex items-center gap-2">
              <a
                  href="https://script-extrctor.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 text-gray-200 rounded-lg transition-colors mr-2 border border-white/10 backdrop-blur-sm"
              >
                  <span>استخراج کننده اسکریپت</span>
                  <ExternalLink size={14} />
              </a>
              <button
                  onClick={() => setShowApiKeyModal(true)}
                  className="text-gray-300 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10"
                  title="Set API Key"
              >
                  <Key size={18} />
              </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden">
          
          {/* Left Panel: Inputs */}
          <div className="flex-1 flex flex-col border-r border-white/10 overflow-y-auto pb-32">
              <div className="p-6 max-w-4xl mx-auto w-full flex flex-col gap-6">
                  
                  {/* Style Instructions */}
                  <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-gray-200 drop-shadow-sm">Style instructions</label>
                      <div className="relative">
                          <textarea
                              value={styleInstructions}
                              onChange={(e) => setStyleInstructions(e.target.value)}
                              placeholder="Read aloud in a warm and friendly tone:"
                              className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-google-blue focus:border-google-blue resize-none h-14 transition-colors backdrop-blur-md"
                          />
                      </div>
                  </div>

                  {/* Main Text Input */}
                  <div className="flex flex-col gap-2 flex-1 min-h-[300px]">
                      <div className="flex justify-between items-center">
                          <label className="text-sm font-medium text-gray-200 drop-shadow-sm">Text</label>
                          {/* Long Form Toggle */}
                          <div className="flex items-center gap-2">
                              <label className="text-xs text-gray-300 cursor-pointer select-none drop-shadow-sm" htmlFor="long-mode">Long Form Mode (Beta)</label>
                              <button
                                  id="long-mode"
                                  onClick={() => setIsLongForm(!isLongForm)}
                                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-1 focus:ring-offset-1 focus:ring-google-blue ${isLongForm ? 'bg-google-blue' : 'bg-white/20'}`}
                              >
                                  <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${isLongForm ? 'translate-x-5' : 'translate-x-1'}`} />
                              </button>
                          </div>
                      </div>
                      <textarea
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          placeholder="Start writing or paste text here to generate speech"
                          className="w-full flex-1 bg-black/40 border border-white/10 rounded-lg p-4 text-base text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-google-blue focus:border-google-blue resize-none font-light leading-relaxed transition-colors backdrop-blur-md"
                          spellCheck={false}
                      />
                  </div>

                  {/* Presets */}
                  <div className="flex gap-2 pb-6 overflow-x-auto">
                      <button 
                          onClick={() => handlePreset('Once upon a time, in a deep dark forest...', 'Campfire storyteller, mysterious and slow')}
                          className="px-4 py-2 bg-white/5 hover:bg-white/15 rounded-full text-sm text-gray-200 border border-white/10 transition-colors whitespace-nowrap backdrop-blur-sm"
                      >
                          Campfire story
                      </button>
                      <button 
                          onClick={() => handlePreset('Hello! It is great to meet you. I am ready to help you with whatever you need.', 'Professional and welcoming')}
                          className="px-4 py-2 bg-white/5 hover:bg-white/15 rounded-full text-sm text-gray-200 border border-white/10 transition-colors whitespace-nowrap backdrop-blur-sm"
                      >
                          Use Gemini to greet you
                      </button>
                      <button 
                          onClick={() => handlePreset('This action is performed by professionals. Do not attempt this at home. Past performance is not indicative of future results.', 'Very fast, monotonous disclaimer voice')}
                          className="px-4 py-2 bg-white/5 hover:bg-white/15 rounded-full text-sm text-gray-200 border border-white/10 transition-colors whitespace-nowrap backdrop-blur-sm"
                      >
                          Read a disclaimer, really fast
                      </button>
                  </div>
              </div>

              {/* History / Output Section (Bottom of Left Panel) */}
              <div className="border-t border-white/10 bg-black/40 backdrop-blur-md transition-colors">
                  <div className="px-6 py-3 border-b border-white/10 flex justify-between items-center bg-black/20">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Generated Audio</span>
                      <span className="text-xs text-gray-400">{history.length} items</span>
                  </div>
                  <div className="p-4 space-y-2">
                      {history.length === 0 ? (
                          <div className="text-center py-8 text-gray-400 text-sm">
                              No generated audio yet.
                          </div>
                      ) : (
                          history.map(item => (
                              <HistoryItem
                                  key={item.id}
                                  item={item}
                                  onPlay={(url) => playAudio(url)}
                                  onDelete={deleteHistoryItem}
                                  isPlaying={currentAudioUrl === item.audioUrl && isPlaying}
                              />
                          ))
                      )}
                  </div>
              </div>
          </div>

          {/* Right Sidebar: Controls */}
          <div className="w-[340px] bg-black/30 backdrop-blur-md flex flex-col shrink-0 border-l border-white/10 transition-colors duration-200">
              {/* Model Selector */}
              <div className="p-4 border-b border-white/10">
                  <label className="text-xs font-medium text-gray-400 mb-2 block">Model</label>
                  <div className="flex flex-col gap-2">
                      <button
                          onClick={() => setModel(GeminiModel.Flash)}
                          className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all backdrop-blur-sm ${
                              model === GeminiModel.Flash 
                              ? 'bg-blue-900/40 border-google-blue/50 ring-1 ring-google-blue' 
                              : 'bg-white/5 border-white/10 hover:border-white/30'
                          }`}
                      >
                          <div className={`p-2 rounded-full ${model === GeminiModel.Flash ? 'bg-google-blue text-white' : 'bg-white/10 text-gray-300'}`}>
                              <Zap size={16} />
                          </div>
                          <div>
                              <div className="text-sm font-medium text-white">Gemini 2.5 Flash</div>
                              <div className="text-[10px] text-gray-400">Optimized for speed & TTS</div>
                          </div>
                      </button>

                      <button
                          onClick={() => setModel(GeminiModel.Pro)}
                          className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all backdrop-blur-sm ${
                              model === GeminiModel.Pro 
                              ? 'bg-purple-900/40 border-purple-500/50 ring-1 ring-purple-500' 
                              : 'bg-white/5 border-white/10 hover:border-white/30'
                          }`}
                      >
                          <div className={`p-2 rounded-full ${model === GeminiModel.Pro ? 'bg-purple-600 text-white' : 'bg-white/10 text-gray-300'}`}>
                              <Sparkles size={16} />
                          </div>
                          <div>
                              <div className="text-sm font-medium text-white">Gemini 2.5 Pro TTS</div>
                              <div className="text-[10px] text-gray-400">High intelligence</div>
                          </div>
                      </button>
                  </div>
              </div>

              {/* Voice Selector */}
              <div className="p-4 flex-1">
                  <label className="text-xs font-medium text-gray-400 mb-2 block">Voice</label>
                  <VoiceSelector selectedVoice={voice} onChange={setVoice} disabled={isGenerating} />
                  
                  <div className="mt-8">
                      {error && (
                          <div className="mb-4 p-3 bg-red-900/40 border border-red-800/50 rounded text-xs text-red-200 backdrop-blur-sm">
                              {error}
                          </div>
                      )}

                      <button
                          onClick={handleGenerate}
                          disabled={isGenerating || !text.trim()}
                          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full text-sm font-medium transition-all shadow-lg
                              ${isGenerating || !text.trim()
                                  ? 'bg-white/10 text-gray-500 cursor-not-allowed border border-white/5'
                                  : 'bg-google-blue text-white hover:bg-google-blueHover shadow-google-blue/20'
                              }
                          `}
                      >
                          {isGenerating ? (
                              <div className="flex items-center gap-2 w-full justify-center">
                                  <Loader2 size={16} className="animate-spin" />
                                  {progress ? (
                                      <span>{Math.round((progress.current / progress.total) * 100)}% ({progress.current}/{progress.total})</span>
                                  ) : (
                                      <span>Generating...</span>
                                  )}
                              </div>
                          ) : (
                              <span>Run</span>
                          )}
                          {!isGenerating && <span className="text-xs opacity-70 font-mono">Ctrl &#8629;</span>}
                      </button>
                      {isLongForm && (
                          <p className="text-[10px] text-gray-400 mt-2 text-center drop-shadow-sm">
                              Long Form Mode: Text will be processed in parallel chunks.
                          </p>
                      )}
                  </div>
              </div>
          </div>
          
          {/* Floating Media Player */}
          {currentAudioUrl && (
              <MediaPlayer
                  isPlaying={isPlaying}
                  onPlayPause={() => playAudio(currentAudioUrl)}
                  currentTime={currentTime}
                  duration={duration}
                  onSeek={handleSeek}
                  onClose={handleClosePlayer}
                  text={currentHistoryItem?.text}
                  voice={currentHistoryItem?.voice}
              />
          )}

          <ApiKeyModal 
              isOpen={showApiKeyModal} 
              onClose={() => setShowApiKeyModal(false)} 
          />
        </div>
      </div>
    </div>
  );
};

export default App;