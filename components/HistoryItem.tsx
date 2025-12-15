import React from 'react';
import { GenerationHistoryItem } from '../types';
import { Play, Download, Trash2, Clock, Music } from 'lucide-react';
import { downloadBlob } from '../utils/audioUtils';

interface HistoryItemProps {
  item: GenerationHistoryItem;
  onPlay: (url: string) => void;
  onDelete: (id: string) => void;
  isPlaying?: boolean;
}

const HistoryItem: React.FC<HistoryItemProps> = ({ item, onPlay, onDelete, isPlaying }) => {
  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    downloadBlob(item.audioUrl, `gemini-tts-${item.id.slice(0, 6)}.wav`);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(item.id);
  };

  return (
    <div
      onClick={() => onPlay(item.audioUrl)}
      className={`group relative flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer backdrop-blur-sm ${
        isPlaying 
          ? 'bg-blue-900/30 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.15)]' 
          : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/20'
      }`}
    >
      <div className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${
        isPlaying 
          ? 'bg-blue-500/20 text-blue-300' 
          : 'bg-white/10 text-gray-400'
      }`}>
        {isPlaying ? <Music size={20} className="animate-pulse" /> : <Play size={20} className="ml-0.5" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-white/10 text-gray-300 border border-white/10">
            {item.voice}
          </span>
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock size={12} />
            {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <p className="text-sm text-gray-200 line-clamp-2 font-medium drop-shadow-sm">
          {item.text}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
           <span>{item.duration.toFixed(1)}s</span>
           <span>•</span>
           <span>WAV 24kHz</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleDownload}
          className="p-1.5 text-gray-400 hover:text-blue-300 hover:bg-blue-500/20 rounded-lg transition-colors"
          title="Download WAV"
        >
          <Download size={16} />
        </button>
        <button
          onClick={handleDelete}
          className="p-1.5 text-gray-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

export default HistoryItem;