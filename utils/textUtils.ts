/**
 * Splits text into chunks that are safe for TTS processing (approx < 1000 chars),
 * respecting sentence and paragraph boundaries to maintain natural flow.
 */
export function splitTextSmartly(text: string, maxLength: number = 600): string[] {
  // Normalize newlines
  const normalizedText = text.replace(/\r\n/g, '\n');
  const paragraphs = normalizedText.split('\n').filter(p => p.trim() !== '');
  
  const chunks: string[] = [];
  let currentChunk = '';

  for (const para of paragraphs) {
    // Check if adding this paragraph exceeds limit
    // We add +1 for the newline character
    if ((currentChunk.length + para.length + 1) <= maxLength) {
      currentChunk = currentChunk ? currentChunk + '\n' + para : para;
    } else {
      // Current chunk is full, push it
      if (currentChunk) {
        chunks.push(currentChunk);
        currentChunk = '';
      }
      
      // If paragraph itself is larger than maxLength, split it by sentences
      if (para.length > maxLength) {
        // Regex looks for . ! ? followed by space or end of line
        const sentences = para.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [para];
        
        for (const sentence of sentences) {
           if ((currentChunk.length + sentence.length) <= maxLength) {
             currentChunk += sentence;
           } else {
             if (currentChunk) chunks.push(currentChunk);
             // If a single sentence is huge (edge case), just take it as is or cut it
             // Here we just take it to avoid splitting words
             currentChunk = sentence;
           }
        }
      } else {
        currentChunk = para;
      }
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk);
  }
  
  return chunks;
}