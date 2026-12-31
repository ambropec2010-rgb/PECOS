// Smart Routing automatico dei modelli (#21): sceglie il modello più adatto alla richiesta
// (coding -> coderModel, domande brevi -> fastModel se configurato, altrimenti defaultModel).
const CODE_RE = /\b(codice|code|script|funzione|function|bug|debug|refactor|javascript|typescript|python|html|css|sql|react|node|regex|api|json|git|compila|errore sintassi|sito web|landing page)\b/i;
const COMPLEX_RE = /\b(analizza|strategia|confronta|architettura|piano dettagliato|dimostra|spiega in dettaglio|calcola|ottimizza|progetta)\b/i;

export function pickSmartModel(userText, { defaultModel, coderModel = '', fastModel = '', enabled = false } = {}) {
  if (!enabled) return { model: defaultModel, reason: 'default' };
  const t = String(userText || '').trim();
  if (coderModel && CODE_RE.test(t)) return { model: coderModel, reason: 'coding' };
  if (fastModel && t.length > 0 && t.length <= 55 && !COMPLEX_RE.test(t)) return { model: fastModel, reason: 'fast' };
  return { model: defaultModel, reason: 'default' };
}
