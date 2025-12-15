export enum VoiceName {
  // Original / Common
  Zephyr = 'Zephyr',
  Puck = 'Puck',
  Charon = 'Charon',
  Kore = 'Kore',
  Fenrir = 'Fenrir',
  Leda = 'Leda',
  Aoede = 'Aoede',
  
  // Extended List
  Orus = 'Orus',
  Callirrhoe = 'Callirrhoe',
  Autonoe = 'Autonoe',
  Enceladus = 'Enceladus',
  Iapetus = 'Iapetus',
  Umbriel = 'Umbriel',
  Algieba = 'Algieba',
  Despina = 'Despina',
  Erinome = 'Erinome',
  Algenib = 'Algenib',
  Rasalgethi = 'Rasalgethi',
  Laomedeia = 'Laomedeia',
  Achernar = 'Achernar',
  Alnilam = 'Alnilam',
  Schedar = 'Schedar',
  Gacrux = 'Gacrux',
  Pulcherrima = 'Pulcherrima',
  Achird = 'Achird',
  Zubenelgenubi = 'Zubenelgenubi',
  Vindemiatrix = 'Vindemiatrix',
  Sadachbia = 'Sadachbia',
  Sadaltager = 'Sadaltager',
  Sulafat = 'Sulafat',
}

export const VOICE_DESCRIPTIONS: Record<string, string> = {
  [VoiceName.Zephyr]: 'Bright',
  [VoiceName.Puck]: 'Upbeat',
  [VoiceName.Charon]: 'Informative',
  [VoiceName.Kore]: 'Firm',
  [VoiceName.Fenrir]: 'Excitable',
  [VoiceName.Leda]: 'Youthful',
  [VoiceName.Orus]: 'Firm',
  [VoiceName.Aoede]: 'Breezy',
  [VoiceName.Callirrhoe]: 'Easy-going',
  [VoiceName.Autonoe]: 'Bright',
  [VoiceName.Enceladus]: 'Breathy',
  [VoiceName.Iapetus]: 'Clear',
  [VoiceName.Umbriel]: 'Easy-going',
  [VoiceName.Algieba]: 'Smooth',
  [VoiceName.Despina]: 'Smooth',
  [VoiceName.Erinome]: 'Clear',
  [VoiceName.Algenib]: 'Gravelly',
  [VoiceName.Rasalgethi]: 'Informative',
  [VoiceName.Laomedeia]: 'Upbeat',
  [VoiceName.Achernar]: 'Soft',
  [VoiceName.Alnilam]: 'Firm',
  [VoiceName.Schedar]: 'Even',
  [VoiceName.Gacrux]: 'Mature',
  [VoiceName.Pulcherrima]: 'Forward',
  [VoiceName.Achird]: 'Friendly',
  [VoiceName.Zubenelgenubi]: 'Casual',
  [VoiceName.Vindemiatrix]: 'Gentle',
  [VoiceName.Sadachbia]: 'Lively',
  [VoiceName.Sadaltager]: 'Knowledgeable',
  [VoiceName.Sulafat]: 'Warm',
};

export enum GeminiModel {
  Flash = 'gemini-2.5-flash-preview-tts',
  Pro = 'gemini-2.5-pro-preview-tts'
}

export interface GenerationHistoryItem {
  id: string;
  text: string;
  voice: VoiceName;
  model: string;
  timestamp: number;
  audioUrl: string; // Blob URL
  duration: number; // In seconds (estimated or calculated)
}

export interface TTSRequestConfig {
  text: string;
  voice: VoiceName;
  model: GeminiModel;
}