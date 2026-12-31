// Riconoscimento delle richieste "crea / fai un video": durata, formato e frasi da non scambiare.
const CREATE = /\b(crea|creare|creami|creane|fai|fare|fammi|genera|generare|generami|realizza|realizzare|produci|produrre|voglio|vorrei)\b[^.?!]{0,70}\b(video|short|filmato|clip)\b/i;
const OTHER = /\b(carica|caricare|pubblica|pubblicare|analizza|analizzare|riassumi|riassumere|monta|montare|taglia|tagliare|trova|trovare|cerco|cercare|compra|comprare|elimina|eliminare|cancella|cancellare|guarda|guardare|vedere|ascoltare|scaricare|apri|aprire|come\s+si)\b/i;

export function videoDurationFrom(text) {
  const t = String(text || '').toLowerCase();
  if (/\b(mezzo\s+minuto|trenta\s+secondi|30\s*secondi)\b/.test(t)) return 30;
  const mn = t.match(/(\d+)\s*(?:minuti|minuto|min\b|minto|minut)/);
  if (mn) return Number(mn[1]) * 60;
  if (/\b(un\s+minuto|1\s+minuto|un\s+minto|minuto)\b/.test(t)) return 60;
  const sec = t.match(/(\d+)\s*(?:secondi|secondo|sec\b|s\b)/);
  if (sec) return Number(sec[1]);
  return 6;
}

/** Se il testo chiede di creare un video: { duration, ratio }; altrimenti null. */
export function videoRequestFrom(text) {
  const t = String(text || '');
  if (!CREATE.test(t) || OTHER.test(t)) return null;
  const ratio = /\b(orizzontale|16:9|landscape)\b/i.test(t) ? '16:9' : '9:16';
  const duration = Math.max(4, Math.min(60, videoDurationFrom(t)));
  return { duration, ratio };
}
