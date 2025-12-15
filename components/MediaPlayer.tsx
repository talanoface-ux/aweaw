import React from 'react';
import { Play, Pause, X, SkipBack, SkipForward } from 'lucide-react';

interface MediaPlayerProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  onClose: () => void;
  text?: string;
  voice?: string;
}

const formatTime = (time: number) => {
  if (!time || isNaN(time)) return "0:00";
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const MediaPlayer: React.FC<MediaPlayerProps> = ({
  isPlaying,
  onPlayPause,
  currentTime,
  duration,
  onSeek,
  onClose,
  text,
  voice
}) => {
  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 w-[95%] max-w-3xl bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-4 flex flex-col gap-3 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Top Row: Info and Controls */}
      <div className="flex items-center justify-between gap-4">
        
        {/* Track Info */}
        <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
           <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300 bg-blue-900/30 px-1.5 py-0.5 rounded border border-blue-500/30">
                  {voice || 'Voice'}
              </span>
           </div>
          <span className="text-sm text-gray-200 truncate font-medium pr-4" title={text}>{text || 'Unknown Audio'}</span>
        </div>
        
        {/* Main Controls */}
        <div className="flex items-center gap-3 shrink-0">
           {/* Rewind 5s */}
            <button 
                onClick={(e) => { e.stopPropagation(); onSeek(Math.max(0, currentTime - 5)); }}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
                title="Rewind 5s"
            >
                <SkipBack size={20} />
            </button>

            <button 
                onClick={(e) => { e.stopPropagation(); onPlayPause(); }}
                className="bg-white text-black rounded-full p-3 hover:bg-gray-200 transition-transform active:scale-95 shadow-lg shadow-white/10"
            >
                {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-0.5"/>}
            </button>

             {/* Forward 5s */}
             <button 
                onClick={(e) => { e.stopPropagation(); onSeek(Math.min(duration, currentTime + 5)); }}
                className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full"
                title="Forward 5s"
            >
                <SkipForward size={20} />
            </button>
            
            <div className="w-px h-8 bg-white/10 mx-1"></div>
             
             <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full">
                <X size={20} />
            </button>
        </div>
      </div>

      {/* Bottom Row: Progress Bar */}
      <div className="flex items-center gap-3 select-none">
        <span className="text-xs text-gray-400 font-mono w-10 text-right">{formatTime(currentTime)}</span>
        <div className="relative flex-1 h-6 flex items-center group">
             {/* Styled Range Input */}
            <input
                type="range"
                min="0"
                max={duration || 0}
                step="0.01"
                value={currentTime}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="absolute w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer focus:outline-none focus:bg-white/30
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-google-blue [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-125
                "
                style={{
                    background: `linear-gradient(to right, #1a73e8 ${(currentTime / (duration || 1)) * 100}%, rgba(255,255,255,0.2))`
                }}
            />
        </div>
        <span className="text-xs text-gray-400 font-mono w-10">{formatTime(duration)}</span>
      </div>
    </div>
  );
};

export default MediaPlayer;