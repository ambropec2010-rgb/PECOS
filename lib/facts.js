// Fatti della memoria: conflitti, scadenza e ricerca per parole chiave.
export const normalizeFact = t => String(t || '').toLowerCase().replace(/[^a-z0-9àèéìíòóùú ]/g, ' ').replace(/\s+/g, ' ').trim();

const STOP = new Set(['che', 'per', 'gli', 'del', 'della', 'dei', 'delle', 'sono', 'come', 'piu', 'più', 'molto', 'anche', 'questo', 'questa', 'quello', 'quella', 'suo', 'sua', 'mio', 'mia', 'con', 'non', 'the', 'and']);

export const factWords = t => new Set(normalizeFact(t).split(' ').filter(w => w.length > 2 && !STOP.has(w)));

const lead = t => normalizeFact(t).split(' ').slice(0, 2).join(' ');

/** True quando il fatto nuovo contraddice o aggiorna quello vecchio (es. "mi piace X" / "non mi piace X"). */
export function factConflicts(oldText, newText) {
  const a = normalizeFact(oldText), b = normalizeFact(newText);
  if (!a || !b || a === b) return false;
  if (a === `non ${b}` || b === `non ${a}`) return true;
  const wa = factWords(a), wb = factWords(b);
  const min = Math.min(wa.size, wb.size);
  if (min < 2) return false;
  let common = 0;
  for (const w of wa) if (wb.has(w)) common++;
  return common >= 2 && common / min >= 0.6 && lead(a) === lead(b);
}

/** Fatti ancora validi: non sostituiti e non scaduti. */
export function activeFacts(facts, now = Date.now()) {
  return (facts || []).filter(f => f && !f.supersededAt && !(f.expiresAt && f.expiresAt <= now));
}

export function searchFacts(facts, query, limit = 5) {
  const q = factWords(query);
  if (!q.size) return [];
  return activeFacts(facts).map(f => {
    const w = factWords(f.text);
    let n = 0;
    for (const x of q) if (w.has(x)) n++;
    return { f, n };
  }).filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, limit).map(x => x.f);
}
