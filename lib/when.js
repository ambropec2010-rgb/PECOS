// Capisce quando deve scattare un promemoria o un compito: orari, date, giorni e frasi naturali.
// Esempi: "18:30", "domani alle 9", "stasera", "lunedì alle 14", "tra 2 ore", "tra 30 minuti",
// "30/12 alle 18", "il 5 gennaio", "mezzogiorno", "18 e 30".
// Restituisce il timestamp (ms) del prossimo momento, oppure null se non capisce.
const DAY = 86400000;
const GIORNI = {
  domenica: 0, sunday: 0, lunedi: 1, monday: 1, martedi: 2, tuesday: 2, mercoledi: 3, wednesday: 3,
  giovedi: 4, thursday: 4, venerdi: 5, friday: 5, sabato: 6, saturday: 6,
};
const MESI = {
  gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8,
  settembre: 9, ottobre: 10, novembre: 11, dicembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8,
  september: 9, october: 10, november: 11, december: 12,
};

function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}

export function parseWhen(input, base = new Date()) {
  let s = norm(input);
  if (!s) return null;
  const now = new Date(base.getTime());
  const dayStart = addDays => new Date(now.getFullYear(), now.getMonth(), now.getDate() + addDays);
  let day = null;
  let hour = 0, min = 0;
  let explicitDay = false, explicitTime = false;
  const setTime = (h, mi = 0) => {
    if (Number.isFinite(h) && h >= 0 && h <= 24 && Number.isFinite(mi) && mi >= 0 && mi <= 59) {
      hour = h % 24; min = mi; explicitTime = true;
      return true;
    }
    return false;
  };

  // 1) Tra/fra/in N minuti, ore, giorni, settimane.
  let m = s.match(/\b(?:tra|fra|in)\s+(\d+)\s*(minut\w*|min\b|or[ae]\b|h\b|giorn\w*|settiman\w*)\b/);
  if (m) {
    const n = Number(m[1]); const u = m[2];
    const ms = /^min/.test(u) ? n * 60000 : /^(or|h)/.test(u) ? n * 3600000 : /^giorn/.test(u) ? n * DAY : n * 7 * DAY;
    return now.getTime() + ms;
  }
  m = s.match(/\b(?:tra|fra|in)\s+(un|una|mezz|un')\s*(ora|oretta|giorno|settimana)\b/);
  if (m) {
    const n = /mezz/.test(m[1]) ? 0.5 : 1; const u = m[2];
    const ms = /ora/.test(u) ? n * 3600000 : /giorno/.test(u) ? n * DAY : n * 7 * DAY;
    return now.getTime() + ms;
  }

  // 2) Ora del giorno.
  if (/\b(mezzogiorno|noon|midday)\b/.test(s)) { setTime(12, 0); s = s.replace(/\b(mezzogiorno|noon|midday)\b/g, ' '); }
  if (/\b(mezzanotte|midnight)\b/.test(s)) { setTime(0, 0); s = s.replace(/\b(mezzanotte|midnight)\b/g, ' '); }
  if (!explicitTime) {
    m = s.match(/\b(\d{1,2})[:.](\d{2})\s*(am|pm)?\b/);
    if (m) {
      let h = Number(m[1]);
      const mi = Number(m[2]);
      if (m[3] === 'pm' && h < 12) h += 12;
      if (m[3] === 'am' && h === 12) h = 0;
      if (setTime(h, mi)) s = s.replace(m[0], ' ');
    }
  }
  if (!explicitTime) {
    m = s.match(/\b(?:alle|ore|ora|at|h)\s*(\d{1,2})(?:\s*(?:e|:|and)\s*(\d{2}|mezza|mezzo|un quarto))?\s*(am|pm)?\b/);
    if (m) {
      let h = Number(m[1]); let mi = 0;
      if (m[2]) mi = /mezz/.test(m[2]) ? 30 : /quarto/.test(m[2]) ? 15 : Number(m[2]);
      if (m[3] === 'pm' && h < 12) h += 12;
      if (m[3] === 'am' && h === 12) h = 0;
      if (setTime(h, mi)) s = s.replace(m[0], ' ');
    }
  }
  if (!explicitTime) {
    m = s.match(/\b(\d{1,2})(?:\s*(?:e|:|and)\s*(\d{2}|mezza|mezzo|un quarto))?\s*(am|pm)\b/);
    if (m) {
      let h = Number(m[1]); let mi = 0;
      if (m[2]) mi = /mezz/.test(m[2]) ? 30 : /quarto/.test(m[2]) ? 15 : Number(m[2]);
      if (m[3] === 'pm' && h < 12) h += 12;
      if (m[3] === 'am' && h === 12) h = 0;
      if (setTime(h, mi)) s = s.replace(m[0], ' ');
    }
  }
  if (!explicitTime) {
    m = s.match(/\b(\d{1,2})\s*(?:e|and)\s*(\d{2})\b/);
    if (m && setTime(Number(m[1]), Number(m[2]))) s = s.replace(m[0], ' ');
  }

  // 3) Giorno.
  if (/\bdopodomani\b/.test(s)) { day = dayStart(2); explicitDay = true; }
  else if (/\b(domani|tomorrow)\b/.test(s)) { day = dayStart(1); explicitDay = true; }
  else if (/\b(oggi|today|stasera|tonight|stamattina)\b/.test(s)) { day = dayStart(0); explicitDay = true; }
  if (!explicitDay) {
    m = s.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
    if (m) {
      const d = Number(m[1]), mo = Number(m[2]);
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) {
        let y = m[3] ? Number(m[3]) : now.getFullYear();
        if (y < 100) y += 2000;
        day = new Date(y, mo - 1, d);
        if (!m[3] && day.getTime() < dayStart(0).getTime()) day = new Date(y + 1, mo - 1, d);
        explicitDay = true; s = s.replace(m[0], ' ');
      }
    }
  }
  if (!explicitDay) {
    m = s.match(/\b(\d{1,2})\s+([a-z]+)\b/);
    if (m && MESI[m[2]] && Number(m[1]) >= 1 && Number(m[1]) <= 31) {
      const d = Number(m[1]), mo = MESI[m[2]];
      day = new Date(now.getFullYear(), mo - 1, d);
      if (day.getTime() < dayStart(0).getTime()) day = new Date(now.getFullYear() + 1, mo - 1, d);
      explicitDay = true; s = s.replace(m[0], ' ');
    }
  }
  if (!explicitDay) {
    for (const [name, wd] of Object.entries(GIORNI)) {
      const re = new RegExp(`\\b${name}\\b`);
      if (re.test(s)) {
        const delta = (wd - now.getDay() + 7) % 7 || 7;   // il prossimo giorno con quel nome
        day = dayStart(delta);
        explicitDay = true; s = s.replace(re, ' ');
        break;
      }
    }
  }
  if (!explicitDay && !explicitTime) {
    if (/[-T]/.test(String(input))) {
      const t = Date.parse(String(input));
      if (!isNaN(t)) return t;
    }
  }

  // 4) Un'ora da sola, per esempio "domani 9" oppure "15".
  if (!explicitTime) {
    m = s.match(/(?:^|\s)(\d{1,2})(?:\s|$)/);
    if (m && Number(m[1]) >= 0 && Number(m[1]) <= 23) setTime(Number(m[1]), 0);
  }
  if (!explicitDay && !explicitTime) return null;

  // Ora di default quando c'è solo il giorno.
  const raw = norm(input);
  let h = hour, mi = min;
  if (!explicitTime) {
    if (/\bstasera\b|\btonight\b/.test(raw)) { h = 20; mi = 0; }
    else if (/\bstamattina\b/.test(raw)) { h = 9; mi = 0; }
    else { h = 9; mi = 0; }
  }
  let out;
  if (explicitDay) {
    out = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, mi, 0, 0);
    // "oggi" senza ora e ormai passata la mattina: resta oggi, al più presto possibile.
    if (out.getTime() <= now.getTime() && !explicitTime) out = new Date(Math.max(now.getTime() + 60000, out.getTime()));
  } else {
    out = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi, 0, 0);
    if (out.getTime() <= now.getTime()) out = new Date(out.getTime() + DAY);
  }
  return out.getTime();
}
