import React, { useState, useEffect } from 'react';
import { Key, X, ExternalLink, Plus, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { setApiKeys, getApiKeys, validateApiKey } from '../services/geminiService';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface KeyState {
  id: string;
  value: string;
  status: 'idle' | 'validating' | 'valid' | 'invalid';
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose }) => {
  const [keys, setKeys] = useState<KeyState[]>([]);

  // Load keys on open
  useEffect(() => {
    if (isOpen) {
      const loadedKeys = getApiKeys();
      if (loadedKeys.length > 0) {
        // Initialize with 'valid' since they were saved, or 'idle' to force recheck manually?
        // Let's assume they are valid if saved, but user can re-edit.
        setKeys(loadedKeys.map(k => ({
          id: crypto.randomUUID(),
          value: k,
          status: 'idle' // We set idle so we don't spam api on open, but visually we can assume neutral
        })));
      } else {
        // Start with one empty field
        setKeys([{ id: crypto.randomUUID(), value: '', status: 'idle' }]);
      }
    }
  }, [isOpen]);

  const addKeyField = () => {
    setKeys(prev => [...prev, { id: crypto.randomUUID(), value: '', status: 'idle' }]);
  };

  const removeKeyField = (id: string) => {
    setKeys(prev => prev.filter(k => k.id !== id));
  };

  const updateKeyValue = (id: string, newValue: string) => {
    setKeys(prev => prev.map(k => {
      if (k.id === id) return { ...k, value: newValue, status: 'idle' };
      return k;
    }));
  };

  const checkKey = async (id: string, keyVal: string) => {
    if (!keyVal.trim()) return;

    setKeys(prev => prev.map(k => k.id === id ? { ...k, status: 'validating' } : k));
    
    const isValid = await validateApiKey(keyVal.trim());
    
    setKeys(prev => prev.map(k => k.id === id ? { ...k, status: isValid ? 'valid' : 'invalid' } : k));
  };

  const handlePaste = (e: React.ClipboardEvent, id: string) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text');
    const pastedLines = text.split(/[\n,]+/).map(l => l.trim()).filter(l => l.length > 0);

    if (pastedLines.length === 0) return;

    if (pastedLines.length === 1) {
      // Normal paste
      updateKeyValue(id, pastedLines[0]);
      checkKey(id, pastedLines[0]);
    } else {
      // Bulk paste logic
      const newKeys: KeyState[] = pastedLines.map(val => ({
        id: crypto.randomUUID(),
        value: val,
        status: 'idle'
      }));

      // Find the index of the key we pasted into
      setKeys(prev => {
        const index = prev.findIndex(k => k.id === id);
        const before = prev.slice(0, index);
        const after = prev.slice(index + 1);
        return [...before, ...newKeys, ...after];
      });

      // Trigger validation for all new keys
      newKeys.forEach(k => checkKey(k.id, k.value));
    }
  };

  const handleSave = () => {
    const validKeys = keys.map(k => k.value.trim()).filter(k => k.length > 0);
    setApiKeys(validKeys);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#1e1e1e]/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2 text-white font-medium">
            <Key size={20} className="text-google-blue" />
            <span>Manage API Keys</span>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
             <div className="flex gap-3">
                 <div className="bg-blue-500/20 p-2 rounded-full h-fit">
                    <Key className="text-blue-400" size={16} />
                 </div>
                 <div className="space-y-1">
                     <h3 className="text-sm font-semibold text-blue-200">Rotation & Load Balancing</h3>
                     <p className="text-xs text-blue-200/80 leading-relaxed">
                        Add multiple keys to bypass rate limits. The app will automatically switch keys if one is exhausted (429/Quota limit) and loop through them to ensure uninterrupted generation.
                     </p>
                 </div>
             </div>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between items-end">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  API Keys List
                </label>
                <span className="text-[10px] text-gray-500">{keys.filter(k => k.value).length} keys</span>
            </div>

            {keys.map((k, index) => (
              <div key={k.id} className="flex items-center gap-3 animate-in slide-in-from-left-2 duration-300">
                <span className="text-xs text-gray-500 w-4 font-mono text-center">{index + 1}</span>
                
                <div className="relative flex-1 group">
                    <input
                        type="text"
                        value={k.value}
                        onChange={(e) => updateKeyValue(k.id, e.target.value)}
                        onBlur={() => checkKey(k.id, k.value)}
                        onPaste={(e) => handlePaste(e, k.id)}
                        placeholder="Paste Gemini API Key here..."
                        className={`w-full bg-black/40 border rounded-lg py-2.5 pl-3 pr-10 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-1 transition-all font-mono
                            ${k.status === 'valid' ? 'border-green-500/50 focus:border-green-500 focus:ring-green-500/30' : 
                              k.status === 'invalid' ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/30' :
                              'border-white/10 focus:border-google-blue focus:ring-google-blue'}
                        `}
                    />
                    
                    {/* Status Indicator inside input */}
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                        {k.status === 'validating' && <Loader2 size={16} className="text-yellow-500 animate-spin" />}
                        {k.status === 'valid' && <CheckCircle2 size={16} className="text-green-500" />}
                        {k.status === 'invalid' && <AlertCircle size={16} className="text-red-500" />}
                    </div>
                </div>

                <button
                    onClick={() => removeKeyField(k.id)}
                    disabled={keys.length === 1}
                    className="p-2.5 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500"
                    title="Remove Key"
                >
                    <Trash2 size={16} />
                </button>
              </div>
            ))}

            <button
                onClick={addKeyField}
                className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-google-blue hover:text-blue-300 hover:bg-blue-500/10 rounded-lg transition-colors mt-2"
            >
                <Plus size={14} />
                <span>Add Another Key</span>
            </button>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col gap-2">
            <p className="text-xs text-gray-500">
                Don't have a key?
            </p>
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-google-blue hover:underline w-fit"
            >
              <ExternalLink size={14} />
              Get API keys from Google AI Studio
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 bg-black/20 flex justify-end gap-3 shrink-0">
            <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-lg transition-colors"
            >
                Cancel
            </button>
            <button
                onClick={handleSave}
                className="px-6 py-2 text-sm bg-google-blue text-white hover:bg-google-blueHover rounded-lg font-medium shadow-lg shadow-google-blue/20 transition-all active:scale-95"
            >
                Save & Close
            </button>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;