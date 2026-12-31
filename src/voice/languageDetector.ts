export type DetectedLanguage = 'hindi' | 'hinglish' | 'english' | 'mixed';

const HINGLISH_KEYWORDS =
  /\b(aao|ao|chalo|karo|kholo|batao|dikhao|ruk|ruko|ghar|idhar|yahan|mere|peeche|sath|saath|dono|sab|sabhi|band|shuru|khelo|nach|nacho|gao|khana|chai|pani|barish|photo|gaadi|kaha|kahan|paas|sabse|baat|haan|nahi|theek|accha|bhai|chacha|didi|yaar|kya|kaise|kyun)\b/i;

const ENGLISH_KEYWORDS =
  /\b(come|follow|stop|open|close|go|home|park|mall|restaurant|station|airport|beach|stadium|camera|rotate|zoom|pause|resume|start|game|screenshot|photo|vehicle|car|drive|enter|exit|map|settings|memories|talk|both|everyone|all|here|nearest|tour|hello|hi|please|thank)\b/i;

/**
 * Lightweight deterministic Language Detection for Hindi (Devanagari),
 * Hinglish (Romanized Hindi), English, and mixed bilingual utterances.
 */
export function detectSpokenLanguage(text: string): DetectedLanguage {
  const clean = text.trim();
  if (!clean) return 'hindi';
  const hasDevanagari = /[\u0900-\u097F]/.test(clean);
  const hasLatin = /[a-zA-Z]/.test(clean);

  if (hasDevanagari && hasLatin) return 'mixed';
  if (hasDevanagari) return 'hindi';

  const hasHinglish = HINGLISH_KEYWORDS.test(clean);
  const hasEnglish = ENGLISH_KEYWORDS.test(clean);

  if (hasHinglish && hasEnglish) return 'mixed';
  if (hasHinglish) return 'hinglish';
  if (hasEnglish) return 'english';
  return 'hinglish';
}
