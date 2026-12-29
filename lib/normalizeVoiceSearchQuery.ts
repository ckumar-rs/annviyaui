/**
 * Turns spoken shopping phrases into a tighter catalog search query.
 * Examples:
 *  "hey find me wireless headphones under fifty" → "wireless headphones"
 *  "I want a phone case for iPhone" → "phone case iPhone"
 */
const FILLER =
  /\b(hey|hi|hello|please|um+|uh+|like|just|maybe|actually|really|kind of|sort of)\b/gi;

const INTENT_PREFIX =
  /^(can you |could you |would you |please )?(find( me)?|search( for)?|look(ing)? for|show( me)?|get( me)?|buy|i (want|need|am looking for)|i'd like|i would like|do you have|are there any|where can i (get|find)|shop for)\b[\s,]*/i;

const TRAILING_NOISE =
  /\b(for me|online|in (the )?store|available|please|thanks|thank you|right now|today)\b\.?$/gi;

const PRICE_CLAUSES =
  /\b(under|below|less than|cheaper than|over|above|more than|around|about|between)\s+\$?\d+([kK]|\s*(dollars?|rupees?|rs\.?))?(\s*(and|to)\s+\$?\d+)?\b/gi;

const QTY_CLAUSES = /\b(\d+\s+)?(of them|pieces?|items?|units?)\b/gi;

export function normalizeVoiceSearchQuery(raw: string): string {
  let q = (raw || '').trim();
  if (!q) return '';

  q = q.replace(FILLER, ' ');
  q = q.replace(INTENT_PREFIX, '');
  q = q.replace(PRICE_CLAUSES, ' ');
  q = q.replace(QTY_CLAUSES, ' ');
  q = q.replace(TRAILING_NOISE, '');
  q = q.replace(/[?!.,]+$/g, '');
  q = q.replace(/\s+/g, ' ').trim();

  // Keep original if cleaning wiped everything useful
  if (!q) return raw.trim();
  return q;
}
