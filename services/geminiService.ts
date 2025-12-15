import { GoogleGenAI, Modality } from "@google/genai";
import { VoiceName } from "../types";
import { base64ToUint8Array, pcmToWav, wavsToCombinedWav } from "../utils/audioUtils";
import { splitTextSmartly } from "../utils/textUtils";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- API Key Management ---

const STORAGE_KEY = 'gemini_api_keys';

export const setApiKeys = (keys: string[]) => {
  if (keys.length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } else {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('gemini_api_key'); // Cleanup old key
  }
};

export const getApiKeys = (): string[] => {
  // Try new format first
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {
      console.warn("Failed to parse API keys", e);
    }
  }

  // Fallback to legacy single key
  const legacyKey = localStorage.getItem('gemini_api_key');
  if (legacyKey) return [legacyKey];

  // Fallback to env
  const envKey = process.env.API_KEY;
  if (envKey) return [envKey];

  return [];
};

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  try {
    const ai = new GoogleGenAI({ apiKey });
    // Minimal request to check validity (using Flash as it's cheapest/fastest)
    await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts', 
      contents: [{ parts: [{ text: 'test' }] }],
      config: {
        responseModalities: [Modality.AUDIO], // Request audio to ensure TTS capability access
        speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
        }
      }
    });
    return true;
  } catch (e) {
    console.error("Key validation failed:", e);
    return false;
  }
};

// Helper to get a client with a specific key
const getAiClient = (specificKey?: string) => {
  let apiKey = specificKey;
  
  if (!apiKey) {
    const keys = getApiKeys();
    if (keys.length === 0) {
       throw new Error("No API Key found. Please add keys in settings.");
    }
    apiKey = keys[0]; // Default to first key
  }

  return new GoogleGenAI({ apiKey });
};

// --- Generation Logic ---

// Single chunk generation
// Modified to accept an optional apiKey override for rotation logic
export const generateSpeech = async (
  text: string, 
  voice: VoiceName,
  model: string,
  styleInstructions?: string,
  apiKeyOverride?: string
): Promise<{ audioBlob: Blob; duration: number }> => {
  let attempts = 0;
  const maxAttempts = 3; 

  while (attempts < maxAttempts) {
    try {
      const ai = getAiClient(apiKeyOverride);
      const finalPrompt = styleInstructions 
        ? `${styleInstructions}\n\n${text}`
        : text;

      const response = await ai.models.generateContent({
        model: model,
        contents: [{ parts: [{ text: finalPrompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voice },
            },
          },
        },
      });

      const candidate = response.candidates?.[0];

      if (!candidate) {
        throw new Error("No candidates returned. Safety settings may have blocked the request.");
      }

      const audioPart = candidate.content?.parts?.find(
        (part) => part.inlineData && part.inlineData.data
      );

      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        const textPart = candidate.content?.parts?.find((part) => part.text);
        if (textPart?.text) {
          throw new Error(`Model refused: "${textPart.text.substring(0, 100)}..."`);
        }
        throw new Error("No audio data returned from the model.");
      }

      const pcmData = base64ToUint8Array(base64Audio);
      const audioBlob = pcmToWav(pcmData, 24000);
      const numSamples = pcmData.length / 2;
      const duration = numSamples / 24000;

      return { audioBlob, duration };
    } catch (error: any) {
      const errorStr = JSON.stringify(error);
      const errorMessage = error.message || '';

      const isRateLimit = 
        errorMessage.includes("429") || 
        error.status === 429 ||
        errorStr.includes("RESOURCE_EXHAUSTED");

      const isServerHubbub = 
        errorMessage.includes("503") || 
        errorMessage.includes("500") || 
        error.status === 503 || 
        error.status === 500;

      // If it's a rate limit, strictly throw so the rotation logic can catch it
      if (isRateLimit) {
        throw error;
      }

      // If it's a server error, retry a few times
      if (isServerHubbub && attempts < maxAttempts - 1) {
        attempts++;
        await delay(1000 * Math.pow(2, attempts));
        continue;
      }
      
      throw error;
    }
  }
  throw new Error("Failed after multiple attempts.");
};

// Long form generation - BATCH PROCESSING (5 at a time) WITH ROBUST LOOPING KEY ROTATION
export const generateLongSpeech = async (
  text: string,
  voice: VoiceName,
  model: string,
  styleInstructions: string,
  onProgress: (current: number, total: number) => void
): Promise<{ audioBlob: Blob; duration: number }> => {
  
  const chunks = splitTextSmartly(text); 
  const totalChunks = chunks.length;
  const allKeys = getApiKeys();

  if (allKeys.length === 0) throw new Error("Please add at least one API Key.");
  if (totalChunks === 0) throw new Error("Text is empty or could not be split.");
  
  console.log(`Starting long form generation. Chunks: ${totalChunks}. Available Keys: ${allKeys.length}`);

  // Fixed size array to ensure strict ordering of results
  const orderedResults: Blob[] = new Array(totalChunks);
  
  let completedCount = 0;
  
  // Shared index for rotation.
  const state = { keyIndex: 0 };

  // Helper to process a single chunk with internal retry/rotation loop
  const processChunk = async (index: number, chunkText: string): Promise<void> => {
    let success = false;
    let attemptsForThisChunk = 0;
    
    // We allow cycling through ALL keys multiple times
    const maxTotalAttempts = allKeys.length * 3; 

    while (!success && attemptsForThisChunk < maxTotalAttempts) {
      // Use modulo to loop back to the start of the key list
      const currentKeyIndex = state.keyIndex % allKeys.length;
      const apiKey = allKeys[currentKeyIndex];

      try {
        const result = await generateSpeech(chunkText, voice, model, styleInstructions, apiKey);
        
        // Critical: Store result at the specific index to guarantee order
        orderedResults[index] = result.audioBlob;
        success = true;
        
        // Update progress safely
        completedCount++;
        onProgress(completedCount, totalChunks);

      } catch (err: any) {
        attemptsForThisChunk++;

        const errorStr = JSON.stringify(err);
        const errorMessage = (err.message || '').toLowerCase();

        const isRateLimit = 
          errorMessage.includes("429") || 
          err.status === 429 || 
          errorStr.includes("RESOURCE_EXHAUSTED") ||
          errorMessage.includes("quota") ||
          errorMessage.includes("limit");
        
        const isServerErr = errorMessage.includes("503") || errorMessage.includes("500");

        if (isRateLimit || isServerErr) {
           console.warn(`Chunk ${index} hit limit/error on Key #${currentKeyIndex + 1}. Attempt ${attemptsForThisChunk}/${maxTotalAttempts}. Rotating...`);
           
           // Move the global pointer to the next key
           state.keyIndex++;
           
           const waitTime = isRateLimit ? 1000 : 500;
           await delay(waitTime);

        } else {
           if (attemptsForThisChunk < 2) {
             console.warn(`Chunk ${index} failed with non-limit error: ${errorMessage}. Retrying...`);
             await delay(1000);
           } else {
             console.error(`Fatal error in chunk ${index}:`, err);
             throw new Error(`Generation failed at part ${index + 1}: ${err.message}`);
           }
        }
      }
    }

    if (!success) {
      throw new Error(`Failed to generate part ${index + 1} after trying all available API keys multiple times. Please check your quota.`);
    }
  };

  // Process in batches of 5
  const BATCH_SIZE = 5;
  
  for (let i = 0; i < totalChunks; i += BATCH_SIZE) {
    const batchPromises: Promise<void>[] = [];
    const end = Math.min(i + BATCH_SIZE, totalChunks);
    
    // Launch batch
    for (let j = i; j < end; j++) {
      batchPromises.push(processChunk(j, chunks[j]));
    }

    // Wait for all requests in this batch to complete
    await Promise.all(batchPromises);
    
    if (end < totalChunks) await delay(200);
  }

  // Final Sanity Check
  for (let i = 0; i < totalChunks; i++) {
     if (!orderedResults[i]) {
         throw new Error(`Internal Error: Missing part ${i+1} after generation completed.`);
     }
  }

  const merged = await wavsToCombinedWav(orderedResults);
  return { audioBlob: merged.blob, duration: merged.duration };
};

// Legacy support
export const setCustomApiKey = (key: string) => {
    setApiKeys(key ? [key] : []);
};

export const getCustomApiKey = () => {
    const keys = getApiKeys();
    return keys.length > 0 ? keys[0] : '';
}