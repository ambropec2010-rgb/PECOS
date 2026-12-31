// Skill locali della vita quotidiana: soldi di casa, studio, controlli di programmazione e pause.
// Tutto gira in locale. I dati di casa stanno in memory/casa.json (ignorato da Git).
import fs from 'node:fs';
import path from 'node:path';
import { memDir } from './log.js';

const FILE = () => path.join(memDir(), 'casa.json');
const EMPTY = () => ({ spese: [], risparmi: [], bollette: [], abbonamenti: [], listaSpesa: [] });
function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE(), 'utf8'));
    return { ...EMPTY(), ...(j && typeof j === 'object' ? j : {}) };
  } catch { return EMPTY(); }
}
function save(d) {
  try { fs.mkdirSync(memDir(), { recursive: true }); fs.writeFileSync(FILE(), JSON.stringify(d, null, 2), 'utf8'); return true; }
  catch { return false; }
}
const num = v => {
  const n = Number(String(v ?? '').replace(/[^\d.,-]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
const eur = n => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(n || 0);
const todayStr = () => new Date().toLocaleDateString('sv-SE');
const clean = (s, n = 120) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// --- Soldi di casa: spese, risparmi, bollette, abbonamenti ---
const MONEY = {
  spese: { label: 'spesa', campo: 'importo', nome: 'descrizione' },
  risparmi: { label: 'risparmio', campo: 'importo', nome: 'descrizione' },
  bollette: { label: 'bolletta', campo: 'importo', nome: 'descrizione' },
  abbonamenti: { label: 'abbonamento', campo: 'costo', nome: 'nome' },
};

function registra(sez, args = {}) {
  const cfg = MONEY[sez];
  const importo = num(args[cfg.campo] ?? args.importo ?? args.costo ?? args.valore ?? args.testo);
  if (!importo) return { ok: false, error: `Dimmi quanto: scrivi ${cfg.campo} con un numero, per esempio 12,50.` };
  const descrizione = clean(args[cfg.nome] ?? args.descrizione ?? args.nome ?? args.testo ?? '', 120) || cfg.label;
  const d = load();
  if (!Array.isArray(d[sez])) d[sez] = [];
  const entry = { t: Date.now(), importo, descrizione, categoria: clean(args.categoria ?? '', 40) };
  if (sez === 'abbonamenti') entry.rinnovo = clean(args.rinnovo ?? args.scadenza ?? '', 40);
  d[sez].push(entry);
  if (d[sez].length > 500) d[sez] = d[sez].slice(-500);
  if (!save(d)) return { ok: false, error: 'Non ho potuto salvare il dato in memoria.' };
  const msg = `Registrato: ${cfg.label} di ${eur(importo)} (${descrizione}).`;
  return { ok: true, message: msg, text: msg, importo, voce: entry, count: d[sez].length };
}

function report(sez, args = {}) {
  const cfg = MONEY[sez];
  const d = load();
  const rows = Array.isArray(d[sez]) ? d[sez] : [];
  const mese = /^\d{4}-\d{2}$/.test(String(args.mese || '')) ? String(args.mese) : null;
  const found = mese ? rows.filter(x => new Date(x.t).toLocaleDateString('sv-SE').startsWith(mese)) : rows;
  if (!found.length) return { ok: true, message: `Nessun dato per ${cfg.label}${mese ? ` nel mese ${mese}` : ''}.`, text: `Nessun dato per ${cfg.label}.`, total: 0, count: 0, items: [] };
  const total = Math.round(found.reduce((s, x) => s + (Number(x.importo) || 0), 0) * 100) / 100;
  const items = found.slice().reverse().slice(0, 12).map(x => ({ t: x.t, importo: x.importo, descrizione: x.descrizione, categoria: x.categoria || '' }));
  const lines = items.map(x => `- ${todayFromT(x.t)} ${eur(x.importo)} ${x.descrizione}${x.categoria ? ` [${x.categoria}]` : ''}`);
  const msg = `Report ${cfg.label}${mese ? ` ${mese}` : ' (tutto)'}: ${found.length} voci, totale ${eur(total)}.`;
  return { ok: true, message: msg, text: [msg, ...lines].join('\n'), total, count: found.length, items };
}
const todayFromT = t => new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' });

function abbonamenti(args = {}) {
  const d = load();
  const rows = Array.isArray(d.abbonamenti) ? d.abbonamenti : [];
  if (!rows.length) return { ok: true, message: 'Nessun abbonamento registrato.', text: 'Nessun abbonamento registrato.', count: 0, total: 0 };
  const total = Math.round(rows.reduce((s, x) => s + (Number(x.importo) || 0), 0) * 100) / 100;
  const lines = rows.map(x => `- ${x.descrizione}: ${eur(x.importo)}${x.rinnovo ? ` (rinnovo: ${x.rinnovo})` : ''}`);
  const msg = `Abbonamenti: ${rows.length}, totale ${eur(total)} ogni periodo di riferimento.`;
  return { ok: true, message: msg, text: [msg, ...lines].join('\n'), count: rows.length, total, items: rows };
}

function listaSpesa(args = {}) {
  const d = load();
  if (!Array.isArray(d.listaSpesa)) d.listaSpesa = [];
  const items = d.listaSpesa;
  const add = clean(args.aggiungi ?? args.voce ?? '', 80);
  const done = clean(args.comprato ?? args.togli ?? args.fatto ?? '', 80);
  if (add) {
    for (const part of add.split(',').map(x => x.trim()).filter(Boolean)) if (!items.includes(part)) items.push(part);
    save(d);
  } else if (done) {
    const k = items.findIndex(x => x.toLowerCase() === done.toLowerCase());
    if (k >= 0) items.splice(k, 1);
    save(d);
  } else if (args.svuota) items.length = 0, save(d);
  const msg = items.length ? `Lista spesa (${items.length}): ${items.join(', ')}.` : 'Lista spesa vuota.';
  return { ok: true, message: msg, text: msg, items: items.slice(0, 100), count: items.length };
}

// --- Studio: quiz di matematica e flashcard ---
function quizMatematica(args = {}) {
  const liv = ['facile', 'medio', 'difficile'].includes(String(args.livello || '').toLowerCase()) ? String(args.livello).toLowerCase() : 'medio';
  const quante = Math.max(3, Math.min(10, Number(args.quante) || 5));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const out = [];
  while (out.length < quante) {
    let q, r;
    if (liv === 'facile') {
      if (Math.random() < 0.5) { const a = rnd(2, 15), b = rnd(2, 15); q = `${a} + ${b}`; r = a + b; }
      else { const a = rnd(5, 20), b = rnd(1, a - 1); q = `${a} - ${b}`; r = a - b; }
    } else if (liv === 'medio') {
      const t = rnd(1, 3);
      if (t === 1) { const a = rnd(3, 12), b = rnd(3, 12); q = `${a} × ${b}`; r = a * b; }
      else if (t === 2) { const a = rnd(10, 60), b = rnd(10, 60); q = `${a} + ${b}`; r = a + b; }
      else { const a = rnd(6, 20), b = rnd(2, 9); q = `${a} × ${b}`; r = a * b; }
    } else {
      const t = rnd(1, 3);
      if (t === 1) { const a = rnd(4, 15), b = rnd(4, 15), c = rnd(1, 9); q = `${a} × ${b} + ${c}`; r = a * b + c; }
      else if (t === 2) { const b = rnd(3, 12), r0 = rnd(3, 12); q = `${b * r0} ÷ ${b}`; r = r0; }
      else { const a = rnd(8, 25), b = rnd(2, Math.min(9, a - 1)), c = rnd(2, 9); q = `${a} - ${b} × ${c}`; r = a - b * c; }
    }
    if (out.some(x => x.q === q)) continue;
    out.push({ q, r });
  }
  const testo = [`Quiz di matematica (livello ${liv}), ${out.length} domande:`, ...out.map((x, i) => `${i + 1}) ${x.q} = ?`), '', 'Soluzioni:', ...out.map((x, i) => `${i + 1}) ${x.r}`)].join('\n');
  return { ok: true, message: `Quiz di matematica pronto: ${out.length} domande (livello ${liv}).`, text: testo, domande: out.map(x => x.q), risposte: out.map(x => x.r) };
}

// Flashcard: servono le definizioni (args.lista o args.testo), una per riga: "termine = definizione".
const FLASH_OBJS = ['matematica', 'italiano', 'inglese', 'storia', 'geografia', 'fisica', 'chimica', 'biologia', 'informatica', 'diritto_economia'];
function flashcard(args = {}, objectLabel = '') {
  const raw = Array.isArray(args.lista) ? args.lista.join('\n') : String(args.testo ?? args.contenuto ?? '');
  const rows = raw.split(/[\r\n;]+/).map(l => l.trim()).filter(Boolean);
  const cards = [];
  for (const line of rows) {
    const m = line.match(/^(.+?)\s*(?:=|\||:|–|—|\s-\s)\s*(.+)$/);
    if (m && m[1].trim() && m[2].trim()) cards.push({ fronte: clean(m[1], 120), retro: clean(m[2], 240) });
  }
  if (!cards.length) return { ok: false, error: 'Scrivimi le definizioni da trasformare in flashcard: una per riga, nella forma "termine = definizione". Per esempio: "derivata = limite del rapporto incrementale".' };
  const text = [`Flashcard${objectLabel ? ' di ' + objectLabel : ''} (${cards.length}):`, ...cards.map((c, i) => `${i + 1}. ${c.fronte}  →  ${c.retro}`)].join('\n');
  return { ok: true, message: `${cards.length} flashcard pronte.`, text, cards, count: cards.length };
}

// --- Programmazione: controlli locali ---
function jsonTesto(args = {}) {
  const t = args.testo ?? args.contenuto ?? args.json ?? '';
  if (!String(t).trim()) return { ok: false, error: 'Incolla il testo JSON da controllare in "testo".' };
  try {
    const v = JSON.parse(String(t));
    return { ok: true, value: v, text: String(t) };
  } catch (e) { return { ok: false, error: e.message }; }
}
function struttura(v, depth = 0, max = 3) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return v.length && depth < max ? `array[${v.length}] di ${struttura(v[0], depth + 1, max)}` : `array[${v.length}]`;
  if (typeof v === 'object') {
    const keys = Object.keys(v);
    if (!keys.length || depth >= max) return `oggetto {${keys.length} campi}`;
    return `oggetto:\n` + keys.slice(0, 40).map(k => `${'  '.repeat(depth + 1)}- ${k}: ${struttura(v[k], depth + 1, max)}`).join('\n');
  }
  return typeof v;
}
function controllaJson(args = {}) {
  const r = jsonTesto(args);
  if (!r.ok) return r;
  const keys = r.value && typeof r.value === 'object' ? Object.keys(r.value).length : 0;
  const msg = r.value && typeof r.value === 'object' ? `JSON valido: ${Array.isArray(r.value) ? `array di ${r.value.length} elementi` : `oggetto con ${keys} campi`}.` : `JSON valido (${typeof r.value}).`;
  return { ok: true, message: msg, text: msg, keys };
}
function correggiJson(args = {}) {
  const r = jsonTesto(args);
  if (!r.ok) return { ok: false, error: 'Non posso correggere: ' + r.error };
  const pretty = args.minifica ? JSON.stringify(r.value) : JSON.stringify(r.value, null, 2);
  return { ok: true, message: 'JSON valido, ecco la versione ' + (args.minifica ? 'compatta' : 'formattata') + '.', text: pretty, value: r.value };
}
function documentaJson(args = {}) {
  const r = jsonTesto(args);
  if (!r.ok) return r;
  const doc = ['# Documentazione JSON', '', '```', struttura(r.value), '```'].join('\n');
  return { ok: true, message: 'Documentazione JSON pronta.', text: doc };
}
function regexpInfo(args = {}) {
  const pat = String(args.pattern ?? args.espressione ?? args.regex ?? '').trim();
  if (!pat) return { ok: false, error: 'Scrivi l\'espressione regolare in "pattern".' };
  const flags = String(args.flags ?? '').replace(/[^dgimsuvy]/g, '');
  let re;
  try { re = new RegExp(pat, flags); } catch (e) { return { ok: false, error: 'Espressione regolare non valida: ' + e.message }; }
  const testo = args.testo ?? args.contenuto;
  if (testo === undefined || testo === null || String(testo) === '') {
    return { ok: true, message: `Espressione regolare valida: /${pat}/${flags}`, text: 'Espressione regolare valida. Aggiungi "testo" per provarla su un testo.' };
  }
  const s = String(testo);
  const global = flags.includes('g');
  const found = global ? [...s.matchAll(new RegExp(pat, flags))].map(m => m[0]) : (s.match(re) ? [s.match(re)[0]] : []);
  const msg = found.length ? `Trovate ${found.length} corrispondenze: ${found.slice(0, 10).join(', ')}` : 'Espressione valida: nessuna corrispondenza nel testo.';
  return { ok: true, message: msg, text: msg, matches: found.slice(0, 50), count: found.length };
}
function testaRegex(args = {}) {
  const r = regexpInfo(args);
  if (!r.ok) return r;
  if (r.count === undefined) return { ok: false, error: 'Aggiungi "testo" per eseguire il test dell\'espressione regolare.' };
  return { ok: true, message: `Test eseguito: ${r.count} corrispondenze.`, text: r.text, count: r.count, matches: r.matches, passed: r.count > 0 };
}

// --- Benessere: piani di pausa ---
const hhmm = min => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
function pauseSchermo(args = {}) {
  const ore = Math.max(1, Math.min(12, Number(args.ore) || 8));
  const ogni = Math.max(20, Math.min(120, Number(args.ogni_minuti) || 50));
  const dur = Math.max(3, Math.min(30, Number(args.pausa_minuti) || 10));
  const inizio = Math.max(0, Math.min(23 * 60, args.dalle ? (() => { const m = String(args.dalle).match(/^(\d{1,2})(?::(\d{2}))?$/); return m ? Number(m[1]) * 60 + Number(m[2] || 0) : 9 * 60; })() : 9 * 60));
  const lines = [], times = [];
  let t = inizio, fine = inizio + ore * 60;
  while (t + ogni <= fine) {
    t += ogni; times.push(t);
    lines.push(`- ${hhmm(t)} pausa di ${dur} minuti: alzati, bevi, guarda lontano.`);
    t += dur;
  }
  const msg = `Piano pause schermo: ${times.length} pause di ${dur} minuti (${ogni} minuti di lavoro circa), su ${ore} ore.`;
  const text = [msg, ...lines].join('\n');
  return { ok: true, message: msg, text, pauses: times.map(hhmm), count: times.length };
}
function riposoOcchi(args = {}) {
  const ore = Math.max(1, Math.min(12, Number(args.ore) || 8));
  const ogni = Math.max(15, Math.min(60, Number(args.ogni_minuti) || 20));
  const n = Math.floor((ore * 60) / ogni);
  const msg = `Regola 20-20-20: ogni ${ogni} minuti guarda lontano per 20 secondi. Su ${ore} ore: circa ${n} brevi pause.`;
  const text = msg + '\n' + Array.from({ length: Math.min(n, 12) }, (_, i) => `- dopo circa ${ogni * (i + 1)} minuti: 20 secondi guardando un punto lontano`).join('\n');
  return { ok: true, message: msg, text, count: n };
}
function suggerisciPause(args = {}) {
  const base = pauseSchermo(args);
  const tips = ['Usa la regola 20-20-20 per gli occhi.', 'Tieni una bottiglia d\'acqua sulla scrivania.', 'Durante la pausa alzati e fai 2 minuti di stretching.'];
  return { ok: true, message: `Suggerimenti per le pause (${base.count} pause nel piano): ${tips.length} idee.`, text: [base.message, ...base.text.split('\n').slice(1), '', 'Consigli:', ...tips.map(t => '- ' + t)].join('\n'), tips, pauses: base.pauses };
}

export const handlers = {
  // Casa: soldi e lista spesa
  'casa.registra.spese': ({ args } = {}) => registra('spese', args),
  'casa.registra.risparmi': ({ args } = {}) => registra('risparmi', args),
  'casa.registra.bollette': ({ args } = {}) => registra('bollette', args),
  'casa.registra.abbonamenti': ({ args } = {}) => registra('abbonamenti', args),
  'casa.report.spese': ({ args } = {}) => report('spese', args),
  'casa.report.risparmi': ({ args } = {}) => report('risparmi', args),
  'casa.report.bollette': ({ args } = {}) => report('bollette', args),
  'casa.riassumi.spese': ({ args } = {}) => report('spese', args),
  'casa.riassumi.risparmi': ({ args } = {}) => report('risparmi', args),
  'casa.riassumi.bollette': ({ args } = {}) => report('bollette', args),
  'casa.riassumi.abbonamenti': ({ args } = {}) => abbonamenti(args),
  'casa.organizza.liste_spesa': ({ args } = {}) => listaSpesa(args),
  // Studio: quiz di matematica e flashcard (per tutte le materie)
  'studio.quiz.matematica': ({ args } = {}) => quizMatematica(args),
  ...Object.fromEntries(FLASH_OBJS.map((o, i) => [`studio.flashcard.${o}`, ({ args } = {}) => flashcard(args || {}, {
    matematica: 'matematica', italiano: 'italiano', inglese: 'inglese', storia: 'storia', geografia: 'geografia',
    fisica: 'fisica', chimica: 'chimica', biologia: 'biologia', informatica: 'informatica', diritto_economia: 'diritto ed economia',
  }[o] || o)])),
  // Programmazione: controlli locali senza servizi esterni
  'programmazione.controlla.file_json': ({ args } = {}) => controllaJson(args),
  'programmazione.correggi.file_json': ({ args } = {}) => correggiJson(args),
  'programmazione.documenta.file_json': ({ args } = {}) => documentaJson(args),
  'programmazione.controlla.espressioni_regolari': ({ args } = {}) => regexpInfo(args),
  'programmazione.testa.espressioni_regolari': ({ args } = {}) => testaRegex(args),
  // Benessere: piani di pausa
  'benessere.pianifica.pause_schermo': ({ args } = {}) => pauseSchermo(args),
  'benessere.pianifica.riposo_occhi': ({ args } = {}) => riposoOcchi(args),
  'benessere.suggerisci.pause_schermo': ({ args } = {}) => suggerisciPause(args),
};
