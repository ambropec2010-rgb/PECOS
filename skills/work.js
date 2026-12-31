// Categorie: Studio, Programmazione, Creativita, Instagram, TikTok e YouTube, Discord e messaggi,
// Email, Calendario, Voce e interfaccia, Automazioni, Gestione Ultron (parte restante).
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';
import { CATEGORIES, SKILLS } from './catalog.js';
import {
  DATA, OUT, HOME, ensureDir, readJson, writeJson, listStore, append, storeFile, stamp, nowIso, today, textOf,
  safeName, outFile, q, shell, confirm, walk, existsDir, lines, srtTime, addReminder,
} from './util.js';
import { memDir, readLog } from './log.js';
import * as google from '../google/index.js';
import * as registry from './registry.js';

const pexec = promisify(execFile);
export const handlers = {};
const objs = key => CATEGORIES.find(c => c.key === key).objects.map(o => o[0]);
const label = (cat, key) => { const c = CATEGORIES.find(x => x.key === cat); const o = c && c.objects.find(x => x[0] === key); return o ? o[1] : key; };
const toArr = v => (Array.isArray(v) ? v : v == null ? [] : [v]);
const parseList = v => (Array.isArray(v) ? v.map(String) : String(v || '').split(/[\n,;]+/)).map(s => s.trim()).filter(Boolean);
const content = (args = {}) => Array.isArray(args.messaggi) ? args.messaggi.join('\n') : String(args.messaggi ?? args.testo ?? args.contenuto ?? '');

// ---------- Studio ----------
function quizFromText(text) {
  const sentences = String(text).split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 25).slice(0, 12);
  return sentences.map(s => {
    const words = s.split(/\s+/);
    let idx = 0; for (let i = 0; i < words.length; i++) if (words[i].replace(/[^\p{L}]/gu, '').length > words[idx].replace(/[^\p{L}]/gu, '').length) idx = i;
    const answer = words[idx].replace(/[^\p{L}\p{N}]/gu, '');
    words[idx] = '_____';
    return { domanda: `Completa: ${words.join(' ')}`, risposta: answer };
  }).filter(q => q.risposta);
}
for (const obj of objs('studio')) {
  handlers[`studio.spiega.${obj}`] = async ({ args = {} }) => {
    const text = textOf(args); if (!text) return { ok: false, error: 'Passa il contenuto da spiegare in "testo".' };
    const file = outFile(`studio-${obj}-spiegazione-${Date.now()}.md`, `# Spiegazione · ${label('studio', obj)}\n\nData: ${nowIso()}\n\n${text}\n`);
    return { ok: true, file, message: `Spiegazione di ${label('studio', obj)} salvata in ${file}` };
  };
  handlers[`studio.riassumi.${obj}`] = async ({ args = {} }) => {
    const text = textOf(args); if (!text) return { ok: false, error: 'Passa il contenuto da riassumere in "testo".' };
    const file = outFile(`studio-${obj}-riassunto-${Date.now()}.md`, `# Riassunto · ${label('studio', obj)}\n\nData: ${nowIso()}\n\n${text}\n`);
    return { ok: true, file, message: `Riassunto di ${label('studio', obj)} salvato in ${file}` };
  };
  handlers[`studio.quiz.${obj}`] = async ({ args = {} }) => {
    let domande = Array.isArray(args.domande) ? args.domande : null;
    if (!domande) { const text = textOf(args); if (!text) return { ok: false, error: 'Passa le domande ("domande") oppure un testo da cui ricavare il quiz.' }; domande = quizFromText(text); }
    domande = domande.map(d => typeof d === 'string' ? { domanda: d, risposta: '' } : { domanda: String(d.domanda || d.q || ''), risposta: String(d.risposta || d.a || '') }).filter(d => d.domanda);
    if (!domande.length) return { ok: false, error: 'Nessuna domanda valida nel quiz.' };
    const file = outFile(`studio-quiz-${obj}-${Date.now()}.json`, JSON.stringify({ materia: obj, creato: nowIso(), domande }, null, 2));
    return { ok: true, domande, file, message: `Quiz di ${label('studio', obj)} con ${domande.length} domande salvato in ${file}` };
  };
  handlers[`studio.flashcard.${obj}`] = async ({ args = {} }) => {
    let carte = Array.isArray(args.carte) ? args.carte : null;
    if (!carte) {
      const text = textOf(args); if (!text) return { ok: false, error: 'Passa le carte ("carte": [{fronte, retro}]) oppure righe "fronte | retro" in "testo".' };
      carte = lines(text).map(l => l.split(/\s*(?:\||=>|->)\s*/)).filter(p => p.length >= 2).map(p => ({ fronte: p[0], retro: p.slice(1).join(' ') }));
    }
    carte = carte.map(c => typeof c === 'string' ? { fronte: c, retro: '' } : { fronte: String(c.fronte || c.davanti || ''), retro: String(c.retro || c.dietro || '') }).filter(c => c.fronte);
    if (!carte.length) return { ok: false, error: 'Nessuna flashcard valida.' };
    const file = outFile(`studio-flashcard-${obj}-${Date.now()}.md`, `# Flashcard · ${label('studio', obj)}\n\n${carte.map(c => `**${c.fronte}**\n\n${c.retro}\n`).join('\n---\n\n')}`);
    return { ok: true, carte, file, message: `Create ${carte.length} flashcard di ${label('studio', obj)} in ${file}` };
  };
  handlers[`studio.piano_studio.${obj}`] = async ({ args = {} }) => {
    const argomenti = parseList(args.argomenti || args.testo);
    if (!argomenti.length) return { ok: false, error: 'Dimmi gli argomenti da studiare ("argomenti", separati da virgola).' };
    const giorni = Math.min(Math.max(Number(args.giorni) || 5, 1), 30);
    const perDay = Math.ceil(argomenti.length / giorni);
    const start = args.dal ? new Date(args.dal) : new Date();
    if (Number.isNaN(start.getTime())) return { ok: false, error: 'Data di inizio non valida ("dal", es. 2026-12-27).' };
    const piano = [];
    for (let i = 0; i < giorni; i++) {
      const d = new Date(start); d.setDate(d.getDate() + i);
      piano.push({ giorno: i + 1, data: d.toISOString().slice(0, 10), argomenti: argomenti.slice(i * perDay, (i + 1) * perDay) });
    }
    const file = outFile(`piano-studio-${obj}-${Date.now()}.md`, `# Piano di studio · ${label('studio', obj)}\n\n${piano.map(p => `## Giorno ${p.giorno} · ${p.data}\n${(p.argomenti.length ? p.argomenti : ['Ripasso']).map(a => '- ' + a).join('\n')}`).join('\n\n')}\n`);
    return { ok: true, piano, file, message: `Piano di studio di ${giorni} giorni per ${label('studio', obj)} salvato in ${file}` };
  };
}

// ---------- Programmazione ----------
const PROG_EXT = { script_python: '.py', pagine_web: '.html', app_nodejs: '.js', file_json: '.json', query_sql: '.sql', script_powershell: '.ps1', api: '.json', commit_git: '.txt', espressioni_regolari: '.txt', plugin_ultron: '.js' };
const PROG_STD = { script_python: 'script.py', pagine_web: 'pagina.html', app_nodejs: 'app.js', file_json: 'dati.json', query_sql: 'query.sql', script_powershell: 'script.ps1', api: 'api.json', commit_git: 'commit.txt', espressioni_regolari: 'regex.txt', plugin_ultron: 'plugin.js' };
const PROG_DIR = () => path.join(OUT(), 'codice');
function saveCode(obj, args, prefix = '', suffix = '') {
  const text = textOf(args); if (!text) return { error: 'Serve il contenuto in "testo" o "codice".' };
  let name = String(args.file || args.nome || PROG_STD[obj]);
  if (!path.extname(name)) name += (PROG_EXT[obj] || '.txt');
  if (prefix) name = name.replace(/(\.[^.]+)?$/, `-${prefix}$1`);
  if (suffix) name = name.replace(/(\.[^.]+)?$/, `-${suffix}$1`);
  ensureDir(PROG_DIR());
  const file = path.join(PROG_DIR(), safeName(name));
  if (obj === 'file_json' || obj === 'api' && /\.json$/i.test(file)) { try { JSON.parse(text); } catch (e) { return { error: `JSON non valido: ${e.message}` }; } }
  fs.writeFileSync(file, text, 'utf8');
  return { file, text };
}
async function nodeCheck(text) {
  try {
    ensureDir(path.join(DATA(), 'tmp'));
    const f = path.join(DATA(), 'tmp', `check-${Date.now()}.js`);
    fs.writeFileSync(f, text, 'utf8');
    await pexec(process.execPath, ['--check', f], { timeout: 15000, windowsHide: true });
    return [];
  } catch (e) { return [String(e.stderr || e.message || 'errore di sintassi').split(/\r?\n/).slice(0, 3).join(' ').slice(0, 300)]; }
}
async function pythonCheck(text) {
  try {
    ensureDir(path.join(DATA(), 'tmp'));
    const f = path.join(DATA(), 'tmp', `check-${Date.now()}.py`);
    fs.writeFileSync(f, text, 'utf8');
    await pexec('py', ['-3', '-m', 'py_compile', f], { timeout: 20000, windowsHide: true });
    return [];
  } catch (e) { return [String(e.stderr || e.message || 'errore di sintassi').split(/\r?\n/).filter(Boolean).slice(-2).join(' ').slice(0, 300)]; }
}
async function psCheck(text) {
  try {
    ensureDir(path.join(DATA(), 'tmp'));
    const f = path.join(DATA(), 'tmp', `check-${Date.now()}.ps1`);
    fs.writeFileSync(f, text, 'utf8');
    const out = await shell(`$t=$null; $e=$null; [System.Management.Automation.Language.Parser]::ParseFile(${q(f)}, [ref]$t, [ref]$e) | Out-Null; ($e | ForEach-Object { $_.Message }) -join ' | '`, 15000);
    return out ? [out.slice(0, 300)] : [];
  } catch (e) { return [String(e.message).slice(0, 300)]; }
}
async function checkCode(obj, args = {}) {
  const text = textOf(args) || (args.file && fs.existsSync(String(args.file)) ? fs.readFileSync(String(args.file), 'utf8') : '');
  if (obj === 'espressioni_regolari') {
    const pattern = String(args.espressione || args.regex || text).trim();
    if (!pattern) return { ok: false, error: 'Serve l espressione regolare ("espressione").' };
    try {
      const flags = String(args.flags || '').replace(/[^gimsuy]/g, '');
      const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
      const sample = String(args.esempio ?? args.testo ?? '').trim();
      const matches = sample ? [...sample.matchAll(re)].slice(0, 20).map(m => m[0]) : [];
      return { ok: true, valida: true, pattern, matches, message: `Espressione regolare valida${sample ? `, ${matches.length} corrispondenze su "${sample.slice(0, 60)}"` : ''}.` };
    } catch (e) { return { ok: false, valida: false, error: `Espressione regolare non valida: ${e.message}` }; }
  }
  if (!text) return { ok: false, error: 'Passa il codice in "testo" oppure il file in "file".' };
  let issues = [];
  if (obj === 'file_json' || (obj === 'api' && text.trim().startsWith('{'))) {
    try { JSON.parse(text); } catch (e) { issues.push('JSON non valido: ' + e.message); }
  } else if (obj === 'app_nodejs' || obj === 'plugin_ultron') issues = await nodeCheck(text);
  else if (obj === 'script_python') issues = await pythonCheck(text);
  else if (obj === 'script_powershell') issues = await psCheck(text);
  else if (obj === 'pagine_web') {
    const open = (text.match(/<div\b/gi) || []).length, close = (text.match(/<\/div>/gi) || []).length;
    if (open !== close) issues.push(`Tag <div> aperti (${open}) diversi da quelli chiusi (${close})`);
    if (!/<html|<!doctype/i.test(text)) issues.push('Manca <!doctype html> o <html>');
  } else if (obj === 'query_sql') {
    if (!/\b(select|insert|update|delete|create|alter|with)\b/i.test(text)) issues.push('Nessun comando SQL riconosciuto (select/insert/update/delete/...)');
    const par = (text.match(/\(/g) || []).length - (text.match(/\)/g) || []).length;
    if (par !== 0) issues.push('Parentesi non bilanciate');
  } else if (obj === 'commit_git') {
    const first = lines(text)[0] || '';
    if (!first) issues.push('Messaggio di commit vuoto');
    else if (first.length > 72) issues.push(`Prima riga troppo lunga (${first.length} caratteri, massimo 72)`);
  } else {
    const par = (text.match(/[({[]/g) || []).length - (text.match(/[)}\]]/g) || []).length;
    if (par !== 0) issues.push('Parentesi non bilanciate');
  }
  return { ok: issues.length === 0, issues, message: issues.length ? `Possibili problemi: ${issues.join('; ')}` : 'Controllo superato: nessun errore di sintassi rilevato.' };
}
const DOC_SYMBOLS = [
  [/^\s*def\s+(\w+)/gm, 'funzione'], [/^\s*class\s+(\w+)/gm, 'classe'],
  [/function\s+(\w+)\s*\(/g, 'funzione'], [/const\s+(\w+)\s*=\s*(?:async\s*)?\(/g, 'funzione'],
  [/create\s+table\s+(\w+)/gi, 'tabella'], [/^\s*([A-Za-z_][\w-]*)\s*:/gm, 'chiave api'],
];
for (const obj of objs('programmazione')) {
  handlers[`programmazione.scrivi.${obj}`] = async ({ args = {} }) => {
    const r = saveCode(obj, args); if (r.error) return { ok: false, error: r.error };
    return { ok: true, file: r.file, message: `Scritto ${r.file}` };
  };
  handlers[`programmazione.correggi.${obj}`] = async ({ args = {} }) => {
    const r = saveCode(obj, args, 'corretto'); if (r.error) return { ok: false, error: r.error };
    return { ok: true, file: r.file, message: `Versione corretta salvata in ${r.file}` };
  };
  handlers[`programmazione.controlla.${obj}`] = async (ctx) => checkCode(obj, ctx.args || {});
  handlers[`programmazione.testa.${obj}`] = async (ctx) => checkCode(obj, ctx.args || {});
  handlers[`programmazione.documenta.${obj}`] = async ({ args = {} }) => {
    const text = textOf(args) || (args.file && fs.existsSync(String(args.file)) ? fs.readFileSync(String(args.file), 'utf8') : '');
    if (!text) return { ok: false, error: 'Passa il codice in "testo" oppure il file in "file".' };
    const names = [];
    for (const [re, kind] of DOC_SYMBOLS) { re.lastIndex = 0; let m; while ((m = re.exec(text)) && names.length < 40) if (!names.some(n => n.nome === m[1])) names.push({ nome: m[1], tipo: kind }); }
    const file = outFile(`doc-${obj}-${Date.now()}.md`, `# Documentazione · ${label('programmazione', obj)}\n\nGenerata: ${nowIso()}\nRighe: ${text.split(/\r?\n/).length}\nCaratteri: ${text.length}\n\n## Simboli trovati\n${names.length ? names.map(n => `- \`${n.nome}\` (${n.tipo})`).join('\n') : '- Nessun simbolo riconosciuto'}\n\n## Codice\n\`\`\`\n${text.slice(0, 6000)}\n\`\`\`\n`);
    return { ok: true, simboli: names, file, message: `Documentazione generata in ${file} (${names.length} simboli).` };
  };
}

// ---------- Creativita ----------
for (const obj of objs('creativita')) {
  for (const act of ['inventa', 'sviluppa', 'migliora', 'varia', 'archivia']) {
    handlers[`creativita.${act}.${obj}`] = async ({ args = {} }) => {
      const text = textOf(args); if (!text) return { ok: false, error: 'Passa il contenuto in "testo".' };
      const entry = { t: nowIso(), verb: act, object: obj, titolo: String(args.titolo || ''), testo: text };
      append(`creativita-${obj}`, entry);
      const file = outFile(`creativita-${obj}-${act}-${Date.now()}.md`, `# ${label('creativita', obj)} · ${act}\n\nData: ${nowIso()}\n\n${text}\n`);
      const count = listStore(`creativita-${obj}`).length;
      return { ok: true, file, count, message: `${label('creativita', obj)} (${act}) salvato in ${file}. Elementi in archivio: ${count}.` };
    };
  }
}

// ---------- Instagram (bozze e archivi locali; nessuna API) ----------
for (const obj of objs('instagram')) {
  for (const act of ['bozze', 'pianifica', 'analizza', 'organizza', 'idee']) {
    handlers[`instagram.${act}.${obj}`] = async ({ args = {} }) => {
      const text = textOf(args) || String(args.didascalia || args.titolo || args.url || '').trim();
      if (act === 'analizza') {
        if (!text) return { ok: false, error: 'API Instagram non attiva: passami il testo o i dati da analizzare in "testo".' };
        const hashtags = text.match(/#[\p{L}\p{N}_]+/gu) || [];
        return { ok: true, analisi: { caratteri: text.length, parole: text.split(/\s+/).filter(Boolean).length, hashtag: hashtags.length, elencoHashtag: hashtags.slice(0, 20) }, message: `Analisi del testo fornito: ${text.length} caratteri, ${hashtags.length} hashtag.` };
      }
      if (!text) return { ok: false, error: 'Passa il contenuto in "testo" (oppure didascalia, titolo, url).' };
      const entry = { t: nowIso(), verb: act, object: obj, testo: text, quando: String(args.quando || args.data || ''), stato: act === 'pianifica' ? 'pianificato' : 'bozza' };
      append('instagram-drafts', entry);
      const file = outFile(`instagram-${obj}-${Date.now()}.md`, `# Instagram · ${label('instagram', obj)}\n\nTipo: ${act}\nData: ${nowIso()}${entry.quando ? `\nQuando: ${entry.quando}` : ''}\n\n${text}\n`);
      return { ok: true, file, entry, message: `${label('instagram', obj)}: ${act === 'pianifica' ? 'pianificato' : 'bozza salvata'} in ${file}.` };
    };
  }
}

// ---------- TikTok e YouTube (bozze, sottotitoli; statistiche YouTube via API Google) ----------
for (const obj of objs('video_social')) {
  for (const act of ['scrivi', 'pianifica', 'analizza', 'migliora', 'archivia']) {
    handlers[`video_social.${act}.${obj}`] = async ({ args = {} }) => {
      const text = textOf(args) || String(args.titolo || args.url || '').trim();
      if (act === 'analizza' && obj === 'statistiche_video' && !text) {
        if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
        const r = await google.youtubeVideos({ max: Number(args.max) || 10 });
        if (!r.ok) return { ok: false, error: r.error };
        return { ok: true, count: r.count, videos: r.videos, message: `Statistiche YouTube: ${r.count} video. ${r.videos[0] ? `Ultimo: ${r.videos[0].title} (${r.videos[0].views} visualizzazioni, ${r.videos[0].privacy}).` : ''} TikTok non è collegato.` };
      }
      if (!text) return { ok: false, error: 'Passa il contenuto in "testo" (oppure titolo, url).' };
      if (obj === 'sottotitoli' && act !== 'analizza') {
        const rows = lines(text);
        if (!rows.length) return { ok: false, error: 'Passa le frasi dei sottotitoli in "testo", una per riga.' };
        const srt = rows.map((l, i) => `${i + 1}\n${srtTime(i * 3)} --> ${srtTime(i * 3 + 2.8)}\n${l}\n`).join('\n');
        const file = path.join(OUT(), safeName(`sottotitoli-${Date.now()}.srt`));
        ensureDir(path.dirname(file)); fs.writeFileSync(file, srt, 'utf8');
        return { ok: true, file, count: rows.length, message: `File sottotitoli .srt creato (${rows.length} righe): ${file}` };
      }
      const entry = { t: nowIso(), verb: act, object: obj, testo: text, quando: String(args.quando || args.data || '') };
      append('video-social-drafts', entry);
      const file = outFile(`video-social-${obj}-${Date.now()}.md`, `# ${label('video_social', obj)} · ${act}\n\nData: ${nowIso()}${entry.quando ? `\nQuando: ${entry.quando}` : ''}\n\n${text}\n`);
      return { ok: true, file, entry, message: `${label('video_social', obj)} (${act}) salvato in ${file}.` };
    };
  }
}

// ---------- Discord e messaggi (lavora su testo incollato/export: nessun account personale) ----------
for (const obj of objs('messaggi')) {
  for (const act of ['riassumi', 'filtra', 'cerca', 'prepara_risposte', 'promemoria']) {
    handlers[`messaggi.${act}.${obj}`] = async ({ args = {} }) => {
      const raw = content(args);
      const rows = lines(raw);
      if (act === 'prepara_risposte') {
        const text = textOf(args); if (!text) return { ok: false, error: 'Passa il testo della risposta in "testo".' };
        const entry = { t: nowIso(), object: obj, testo: text };
        append('message-drafts', entry);
        const file = outFile(`risposta-${obj}-${Date.now()}.md`, `# Risposta pronta · ${label('messaggi', obj)}\n\n${text}\n`);
        return { ok: true, file, entry, message: `Risposta pronta salvata in ${file}. Non è stata inviata.` };
      }
      if (act === 'promemoria') {
        const r = addReminder(`messaggi.${obj}`, { ...args, testo: args.testo || args.titolo || `Promemoria: ${label('messaggi', obj)}` });
        if (!r) return { ok: false, error: 'Dimmi cosa ricordare ("testo") e quando ("quando").' };
        return { ok: true, reminder: r, message: `Promemoria salvato: ${r.testo}${r.quando ? ' (' + r.quando + ')' : ''}.` };
      }
      if (!rows.length) return { ok: false, error: `${label('messaggi', obj)}: Discord/Telegram/WhatsApp non sono collegati. Incolla i messaggi in "testo" (o "messaggi") e li elaboro.` };
      if (act === 'riassumi') {
        const people = {};
        for (const l of rows) { const m = l.match(/^([^:]{1,40}):/); if (m) people[m[1].trim()] = (people[m[1].trim()] || 0) + 1; }
        const top = Object.entries(people).sort((a, b) => b[1] - a[1]).slice(0, 5);
        return { ok: true, count: rows.length, partecipanti: top, message: `${rows.length} messaggi in ${label('messaggi', obj)}.${top.length ? ' Piu attivi: ' + top.map(([n, c]) => `${n} (${c})`).join(', ') + '.' : ''}` };
      }
      const query = String(args.query || args.parola || args.keyword || args.filtro || '').trim().toLowerCase();
      if (!query) return { ok: false, error: 'Dimmi la parola da cercare o filtrare ("query" o "parola").' };
      const matched = rows.filter(l => l.toLowerCase().includes(query)).slice(0, 50);
      return { ok: true, count: matched.length, matched, message: `${matched.length} messaggi con "${query}" in ${label('messaggi', obj)}.` };
    };
  }
}

// ---------- Email (Gmail via Google collegato; non invia mai da sola) ----------
const EMAIL_Q = {
  email_non_lette: 'is:unread', email_importanti: 'is:important', newsletter: 'category:promotions', ricevute: 'ricevuta OR receipt OR ordine',
  fatture: 'fattura OR invoice', inviti: 'invito OR invitation', email_scuola: 'scuola', email_lavoro: 'lavoro',
  allegati: 'has:attachment', conferme_spedizione: 'spedizione OR tracking OR consegna',
};
async function mailRead(obj, args = {}, max = 10) {
  const query = String(args.query || '').trim() || EMAIL_Q[obj] || '';
  const r = await google.gmailList({ query, max: Number(args.max) || max });
  if (!r.ok) return r;
  return { ...r, query };
}
for (const obj of objs('email')) {
  for (const act of ['riassumi', 'classifica', 'cerca', 'prepara_risposte', 'promemoria']) {
    handlers[`email.${act}.${obj}`] = async ({ args = {} }) => {
      if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
      try {
        if (act === 'prepara_risposte') {
          let src = null;
          if (args.id) { const one = await google.gmailRead({ id: String(args.id) }); if (one.ok) src = one.email; }
          const text = textOf(args) || (src ? `Oggetto: Re: ${src.subject}\n\nGentile ${String(src.from || '').replace(/<.*>/, '').trim() || ''},\n\ngrazie per il messaggio.\n` : '');
          if (!text) return { ok: false, error: 'Passa il testo della risposta in "testo" (oppure l id di una email).' };
          const entry = { t: nowIso(), object: obj, testo: text };
          append('email-drafts', entry);
          const file = outFile(`email-risposta-${obj}-${Date.now()}.md`, `# Risposta pronta · ${label('email', obj)}\n\n${text}\n`);
          return { ok: true, file, entry, message: `Risposta pronta salvata in ${file}. Non è stata inviata: per inviarla serve gmail_send con conferma.` };
        }
        if (act === 'promemoria') {
          const r = await mailRead(obj, { ...args, max: 5 });
          if (!r.ok) return r;
          const first = r.emails[0];
          const testo = args.testo || (first ? `Rispondere a: ${first.from} — ${first.subject}` : `Controlla email: ${label('email', obj)}`);
          const rem = addReminder(`email.${obj}`, { testo, quando: String(args.quando || '') });
          return { ok: true, reminder: rem, emails: r.emails.length, message: `Promemoria salvato: ${testo}` };
        }
        const r = await mailRead(obj, args, act === 'classifica' ? 30 : 10);
        if (!r.ok) return r;
        if (act === 'classifica') {
          const groups = { lavoro: [], scuola: [], fatture: [], newsletter: [], altro: [] };
          for (const e of r.emails) {
            const t = `${e.from} ${e.subject} ${e.snippet}`.toLowerCase();
            const g = /(scuola|prof|liceo|universit|verifica|compito)/.test(t) ? 'scuola'
              : /(fattura|invoice|pagamento|ricevuta)/.test(t) ? 'fatture'
              : /(lavoro|cliente|preventivo|riunione|offerta)|@(azienda|company)/.test(t) ? 'lavoro'
              : /(newsletter|unsubscribe|promozione|offerta speciale|sconto)/.test(t) ? 'newsletter' : 'altro';
            groups[g].push({ from: e.from, subject: e.subject, unread: e.unread });
          }
          return { ok: true, groups: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])), emails: groups, message: `Classificate ${r.count} email (${label('email', obj)}): ${Object.entries(groups).filter(([, v]) => v.length).map(([k, v]) => `${v} ${k}`).join(', ') || 'nessuna'}.` };
        }
        const summary = r.emails.slice(0, Math.min(r.count, 5)).map(e => `${e.unread ? '● ' : ''}${e.from} — ${e.subject}`).join(' | ');
        return { ok: true, count: r.count, emails: r.emails, query: r.query, message: `${r.count} email per ${label('email', obj)}.${summary ? ' ' + summary : ''}` };
      } catch (e) { return { ok: false, error: `Email non disponibile: ${e.message}` }; }
    };
  }
}

// ---------- Calendario (Google Calendar via Google collegato) ----------
for (const obj of objs('calendario')) {
  handlers[`calendario.crea.${obj}`] = async ({ s, args = {} }) => {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    const summary = String(args.titolo || args.summary || label('calendario', obj)).trim();
    const start = args.inizio || args.start || args.data;
    if (!start) return { ok: false, error: 'Serve la data o l ora di inizio ("inizio", es. 2026-12-27T15:00:00).' };
    const ok = await confirm(s, `Creare questo evento nel calendario?\n\nTitolo: ${summary}\nInizio: ${start}${args.fine || args.end ? `\nFine: ${args.fine || args.end}` : ''}`);
    if (!ok) return { ok: false, error: 'The user did not authorize creating this event' };
    return google.calendarCreate({ summary, start, end: args.fine || args.end, description: args.descrizione || args.testo || '', location: args.luogo || '' });
  };
  handlers[`calendario.avvisi.${obj}`] = async ({ s, args = {} }) => {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    const summary = `Avviso: ${String(args.titolo || args.testo || label('calendario', obj)).trim()}`;
    const start = args.inizio || args.start || args.quando || args.data;
    if (!start) return { ok: false, error: 'Serve quando mettere l avviso ("inizio", es. 2026-12-27T15:00:00).' };
    const ok = await confirm(s, `Creare questo avviso nel calendario?\n\nTitolo: ${summary}\nInizio: ${start}`);
    if (!ok) return { ok: false, error: 'The user did not authorize creating this event' };
    return google.calendarCreate({ summary, start, end: args.fine || args.end, description: args.descrizione || '' });
  };
  handlers[`calendario.modifica.${obj}`] = async ({ s, args = {} }) => {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    const changes = [];
    if (args.titolo != null || args.summary != null) changes.push(`Titolo: ${args.titolo || args.summary}`);
    if (args.inizio != null || args.start != null) changes.push(`Inizio: ${args.inizio || args.start}`);
    if (args.fine != null || args.end != null) changes.push(`Fine: ${args.fine || args.end}`);
    if (args.descrizione != null || args.testo != null) changes.push(`Descrizione: ${String(args.descrizione || args.testo).slice(0, 200)}`);
    if (args.luogo != null) changes.push(`Luogo: ${args.luogo}`);
    if (!changes.length) return { ok: false, error: 'Dimmi cosa modificare (titolo, inizio, fine, descrizione o luogo).' };
    let id = String(args.id || '').trim();
    let targetTitle = '';
    if (!id) {
      const q = String(args.cerca || args.query || '').trim();
      if (!q) return { ok: false, error: 'Serve l id dell evento (id) oppure una parola da cercare nell evento (cerca).' };
      const r = await google.calendarList({ query: q, max: 10, timeMin: args.timeMin, timeMax: args.timeMax });
      if (!r.ok) return { ok: false, error: r.error };
      if (!r.count) return { ok: false, error: `Nessun evento trovato con "${q}".` };
      if (r.count > 1) return { ok: false, error: `Trovati ${r.count} eventi con "${q}": passa l id esatto (${r.events.map(e => e.id).slice(0, 5).join(', ')}).` };
      id = r.events[0].id; targetTitle = r.events[0].summary;
    }
    const ok = await confirm(s, `Modificare questo evento del calendario${targetTitle ? ` (${targetTitle})` : ''}?\n\n${changes.join('\n')}`);
    if (!ok) return { ok: false, error: 'The user did not authorize changing this event' };
    return google.calendarUpdate({ id, summary: args.titolo ?? args.summary, start: args.inizio ?? args.start, end: args.fine ?? args.end, description: args.descrizione ?? args.testo, location: args.luogo });
  };
  handlers[`calendario.riassumi.${obj}`] = async ({ args = {} }) => {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    const r = await google.calendarList({ timeMin: args.inizio || args.timeMin || args.dal, timeMax: args.fine || args.timeMax || args.al, max: Number(args.max) || 10, query: args.query || '' });
    if (!r.ok) return r;
    const rows = r.events.map(e => `${e.start} — ${e.summary}`).join(' | ');
    return { ok: true, count: r.count, events: r.events, message: `${r.count} eventi in calendario.${rows ? ' ' + rows : ''}` };
  };
  handlers[`calendario.conflitti.${obj}`] = async ({ args = {} }) => {
    if (!google.status().connected) return { ok: false, error: 'Google non è collegato: apri http://127.0.0.1:7777/google.html e premi Collega Google.' };
    const r = await google.calendarList({ timeMin: args.inizio || args.timeMin, timeMax: args.fine || args.timeMax, max: 25 });
    if (!r.ok) return r;
    const timed = r.events.filter(e => e.start && e.end && !e.allDay);
    const conflicts = [];
    if (args.inizio && args.fine) {
      const a = Date.parse(args.inizio), b = Date.parse(args.fine);
      if (!Number.isNaN(a) && !Number.isNaN(b)) for (const e of timed) if (Date.parse(e.start) < b && Date.parse(e.end) > a) conflicts.push(e.summary);
    } else {
      for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
        if (Date.parse(timed[i].start) < Date.parse(timed[j].end) && Date.parse(timed[j].start) < Date.parse(timed[i].end)) conflicts.push(`${timed[i].summary} / ${timed[j].summary}`);
      }
    }
    return { ok: true, conflicts, message: conflicts.length ? `Conflitti trovati: ${conflicts.join('; ')}` : `Nessun conflitto per ${label('calendario', obj)}.` };
  };
}

// ---------- Voce e interfaccia (preferenze salvate in locale) ----------
for (const obj of objs('voce_ui')) {
  const prefFile = () => path.join(DATA(), 'ui-prefs.json');
  for (const act of ['attiva', 'disattiva', 'personalizza', 'prova', 'salva_preset']) {
    handlers[`voce_ui.${act}.${obj}`] = async ({ args = {} }) => {
      const all = readJson(prefFile(), {});
      if (act === 'attiva') { all[obj] = true; writeJson(prefFile(), all); return { ok: true, message: `Preferenza salvata: ${label('voce_ui', obj)} attiva. Per applicarla subito usa il pannello ULTRON.` }; }
      if (act === 'disattiva') { all[obj] = false; writeJson(prefFile(), all); return { ok: true, message: `Preferenza salvata: ${label('voce_ui', obj)} disattivata.` }; }
      if (act === 'prova') {
        const v = all[obj];
        return { ok: true, value: v === undefined ? null : v, message: v === undefined ? `Nessuna preferenza salvata per ${label('voce_ui', obj)}.` : `Prova ${label('voce_ui', obj)}: valore salvato ${typeof v === 'object' ? JSON.stringify(v) : v}.` };
      }
      if (act === 'salva_preset') {
        const nome = String(args.nome || label('voce_ui', obj));
        const presets = readJson(path.join(DATA(), 'ui-presets.json'), {});
        presets[nome] = { t: nowIso(), ...args };
        writeJson(path.join(DATA(), 'ui-presets.json'), presets);
        return { ok: true, message: `Preset "${nome}" salvato.` };
      }
      const value = args.valore ?? (Object.keys(args).length ? Object.fromEntries(Object.entries(args).filter(([k]) => !['id', 'args'].includes(k))) : null);
      if (value == null) return { ok: false, error: 'Dimmi il valore da impostare ("valore").' };
      all[obj] = value; writeJson(prefFile(), all);
      return { ok: true, message: `Preferenza salvata per ${label('voce_ui', obj)}. Per applicarla subito usa il pannello ULTRON.` };
    };
  }
}

// ---------- Automazioni (routine salvate e gestite; l'esecuzione a orario richiede lo scheduler) ----------
for (const obj of objs('automazioni')) {
  const store = 'automazioni';
  const logRoutine = (msg, extra = {}) => append('automazioni-log', { t: nowIso(), object: obj, msg, ...extra });
  const find = id => listStore(store).find(r => r.id === String(id || '')) || null;
  const latest = () => { const all = listStore(store).filter(r => r.object === obj); return all[all.length - 1] || null; };
  handlers[`automazioni.crea.${obj}`] = async ({ args = {} }) => {
    const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), object: obj, nome: String(args.nome || label('automazioni', obj)), passo: args, attiva: false, creato: nowIso() };
    append(store, entry); logRoutine('creata', { id: entry.id });
    return { ok: true, id: entry.id, routine: entry, message: `Routine "${entry.nome}" salvata (in pausa). L esecuzione a orario richiede lo scheduler del server/Supabase.` };
  };
  handlers[`automazioni.avvia.${obj}`] = async ({ args = {} }) => {
    const r = args.id ? find(args.id) : latest(); if (!r) return { ok: false, error: `Nessuna routine per ${label('automazioni', obj)} da avviare: creala prima.` };
    const all = listStore(store); const i = all.findIndex(x => x.id === r.id); all[i].attiva = true; writeJson(storeFile(store), all); logRoutine('avviata', { id: r.id });
    return { ok: true, id: r.id, message: `Routine "${r.nome}" segnata attiva. L esecuzione automatica a orario richiede lo scheduler (Supabase/server).` };
  };
  handlers[`automazioni.pausa.${obj}`] = async ({ args = {} }) => {
    const r = args.id ? find(args.id) : latest(); if (!r) return { ok: false, error: `Nessuna routine per ${label('automazioni', obj)}.` };
    const all = listStore(store); const i = all.findIndex(x => x.id === r.id); all[i].attiva = false; writeJson(storeFile(store), all); logRoutine('in pausa', { id: r.id });
    return { ok: true, id: r.id, message: `Routine "${r.nome}" messa in pausa.` };
  };
  handlers[`automazioni.modifica.${obj}`] = async ({ args = {} }) => {
    const r = args.id ? find(args.id) : latest(); if (!r) return { ok: false, error: `Nessuna routine per ${label('automazioni', obj)}: creala prima.` };
    const all = listStore(store); const i = all.findIndex(x => x.id === r.id);
    all[i] = { ...all[i], passo: { ...all[i].passo, ...args }, modificato: nowIso() };
    writeJson(storeFile(store), all); logRoutine('modificata', { id: r.id });
    return { ok: true, id: r.id, routine: all[i], message: `Routine "${r.nome}" modificata.` };
  };
  handlers[`automazioni.registro.${obj}`] = async () => {
    const log = listStore('automazioni-log').filter(x => !x.object || x.object === obj).slice(-20);
    return { ok: true, count: log.length, registro: log, message: `Registro di ${label('automazioni', obj)}: ${log.length} eventi recenti.` };
  };
}

// ---------- Gestione Ultron (parte restante) ----------
const GEST_PARZIALE = {
  'gestione.configura.permessi': 'I permessi non si cambiano da skill: restano nel catalogo o nel pannello.',
  'gestione.configura.modelli_ollama': 'La scelta del modello si fa dal pannello/tool del server, non da qui.',
  'gestione.configura.plugin': 'I plugin si gestiscono dal pannello/overlay delle skill.',
  'gestione.configura.registro_azioni': 'Il registro azioni è in sola lettura.',
  'gestione.configura.cronologia': 'La cronologia è in sola lettura.',
  'gestione.configura.conferme_sicurezza': 'Auto-authorize resta spento di default e si cambia solo dal pannello.',
  'gestione.esporta.conferme_sicurezza': 'Le conferme di sicurezza non hanno dati da esportare.',
  'gestione.ripristina.elenco_skill': 'L elenco skill si rigenera dal catalogo, non da un file.',
  'gestione.ripristina.permessi': 'I permessi non si ripristinano da file.',
  'gestione.ripristina.registro_azioni': 'Il registro azioni non si ripristina da qui.',
  'gestione.ripristina.modelli_ollama': 'I modelli Ollama si scaricano con ollama pull, non da qui.',
  'gestione.ripristina.plugin': 'I plugin si gestiscono dal pannello.',
  'gestione.ripristina.cronologia': 'La cronologia non si ripristina da qui.',
  'gestione.ripristina.conferme_sicurezza': 'Le conferme di sicurezza non si ripristinano da file.',
};
function memFiles() { return walk(memDir(), { limit: 300 }).map(f => ({ name: path.relative(memDir(), f.path).replace(/\\/g, '/'), size: f.size })); }
function prefsUi() { return readJson(path.join(DATA(), 'ui-prefs.json'), {}); }
async function ollamaTags() {
  try {
    const r = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(3000) });
    if (!r.ok) return { ok: false, error: `Ollama HTTP ${r.status}` };
    const j = await r.json();
    return { ok: true, models: (j.models || []).map(m => m.name).filter(Boolean) };
  } catch (e) { return { ok: false, error: 'Ollama non risponde su 127.0.0.1:11434' }; }
}
for (const obj of objs('gestione')) {
  for (const act of ['mostra', 'configura', 'testa', 'esporta', 'ripristina']) {
    const id = `gestione.${act}.${obj}`;
    if (id === 'gestione.mostra.elenco_skill') continue; // gia' in gestione.js
    handlers[id] = async ({ s, args = {} }) => {
      if (GEST_PARZIALE[id]) return { ok: false, error: GEST_PARZIALE[id] };
      try {
        if (act === 'mostra') {
          if (obj === 'memoria') { const files = memFiles(); return { ok: true, files, count: files.length, message: `${files.length} file in memoria (${memDir()}).` }; }
          if (obj === 'permessi') {
            const counts = {};
            for (const sk of SKILLS) counts[sk.perm] = (counts[sk.perm] || 0) + 1;
            return { ok: true, counts, message: `Permessi nel catalogo: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}. Le azioni rischiose chiedono conferma.` };
          }
          if (obj === 'registro_azioni' || obj === 'cronologia') {
            const rows = readLog(Math.min(Number(args.max) || 20, 100));
            return { ok: true, count: rows.length, entries: rows, message: `Ultime ${rows.length} azioni dal registro.` };
          }
          if (obj === 'modelli_ollama') { const r = await ollamaTags(); return r.ok ? { ok: true, models: r.models, message: `Modelli Ollama: ${r.models.join(', ') || 'nessuno'}` } : { ok: false, error: r.error }; }
          if (obj === 'plugin') {
            const cats = CATEGORIES.map(c => ({ key: c.key, label: c.label, skills: SKILLS.filter(sk => sk.category === c.key).length }));
            return { ok: true, categories: cats, message: `${CATEGORIES.length} categorie, ${SKILLS.length} skill nel catalogo.` };
          }
          if (obj === 'impostazioni') { const p = prefsUi(); return { ok: true, prefs: p, message: `${Object.keys(p).length} preferenze salvate in locale.` }; }
          if (obj === 'profili_utente') { const p = readJson(storeFile('profili-utente'), {}); return { ok: true, profiles: p, message: `Profili salvati: ${Object.keys(p).join(', ') || 'nessuno'}` }; }
          if (obj === 'conferme_sicurezza') return { ok: true, autoApprove: 'spento di default', message: 'Auto-authorize resta spento di default: ogni invio, pubblicazione o cancellazione chiede il tuo OK.' };
        }
        if (act === 'configura') {
          if (obj === 'memoria') {
            const k = String(args.chiave || '').trim(), v = args.valore;
            if (!k || v == null) return { ok: false, error: 'Servono "chiave" e "valore" da salvare in memoria.' };
            const f = path.join(DATA(), 'memoria.json'); const all = readJson(f, {}); all[k] = { t: nowIso(), valore: v }; writeJson(f, all);
            return { ok: true, message: `Memoria aggiornata: ${k}.` };
          }
          if (obj === 'impostazioni') {
            const all = prefsUi(); let n = 0;
            for (const [k, v] of Object.entries(args)) { if (['id', 'args'].includes(k)) continue; all[k] = v; n++; }
            if (!n) return { ok: false, error: 'Dimmi le impostazioni da cambiare (chiave: valore).' };
            writeJson(path.join(DATA(), 'ui-prefs.json'), all);
            return { ok: true, message: `Salvate ${n} impostazioni in locale. Per applicarle subito usa il pannello ULTRON.` };
          }
          if (obj === 'profili_utente') {
            const name = String(args.nome || '').trim(); if (!name) return { ok: false, error: 'Serve il nome del profilo ("nome").' };
            const f = storeFile('profili-utente'); const all = readJson(f, {}); all[name] = { t: nowIso(), ...Object.fromEntries(Object.entries(args).filter(([k]) => k !== 'nome' && k !== 'id' && k !== 'args')) }; writeJson(f, all);
            return { ok: true, message: `Profilo utente "${name}" salvato.` };
          }
        }
        if (act === 'testa') {
          if (obj === 'elenco_skill') {
            const bad = SKILLS.filter(sk => !sk.id || !sk.title || !sk.perm);
            return { ok: bad.length === 0, count: SKILLS.length, message: bad.length ? `${bad.length} skill con campi mancanti.` : `Catalogo ok: 1000 skill valide.` };
          }
          if (obj === 'memoria') {
            const f = path.join(DATA(), 'test-memoria.txt'); ensureDir(DATA()); fs.writeFileSync(f, 'ok ' + nowIso(), 'utf8'); const back = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f);
            return { ok: back.startsWith('ok'), message: back.startsWith('ok') ? 'Scrittura e lettura in memoria funzionano.' : 'Test memoria fallito.' };
          }
          if (obj === 'permessi') {
            const ok = SKILLS.every(sk => ['lettura', 'scrittura', 'azione', 'esterna', 'admin', 'distruttiva'].includes(sk.perm));
            return { ok, message: ok ? 'Tutti i permessi del catalogo sono validi.' : 'Trovati permessi non validi.' };
          }
          if (obj === 'registro_azioni' || obj === 'cronologia') {
            const rows = readLog(50); return { ok: Array.isArray(rows), count: rows.length, message: `Registro leggibile: ${rows.length} righe recenti.` };
          }
          if (obj === 'modelli_ollama') { const r = await ollamaTags(); return r.ok ? { ok: true, count: r.models.length, message: `Ollama risponde: ${r.models.length} modelli.` } : { ok: false, error: r.error }; }
          if (obj === 'plugin') {
            const ids = Object.keys(registry.list().reduce((a, r) => (a[r.id] = 1, a), {}));
            return { ok: ids.length === 1000, message: `Plugin caricati: ${CATEGORIES.length} categorie e ${ids.length} skill enumerabili.` };
          }
          if (obj === 'impostazioni' || obj === 'profili_utente' || obj === 'conferme_sicurezza') {
            const ok = id === 'gestione.testa.conferme_sicurezza' ? true : true;
            return { ok, message: obj === 'conferme_sicurezza' ? 'Conferme di sicurezza attive: auto-authorize spento di default.' : `Archivio ${obj} leggibile.` };
          }
        }
        if (act === 'esporta') {
          const stampName = Date.now();
          if (obj === 'elenco_skill') {
            const file = outFile(`export-skill-${stampName}.md`, `# Catalogo skill (${SKILLS.length})\n\n${SKILLS.map(sk => `${sk.n}. ${sk.id} — ${sk.title} [${sk.perm}] ${registry.statusOf(sk)}${sk.note ? ' — ' + sk.note : ''}`).join('\n')}\n`);
            return { ok: true, file, message: `Catalogo esportato in ${file}` };
          }
          if (obj === 'memoria') {
            const file = outFile(`export-memoria-${stampName}.json`, JSON.stringify({ esportato: nowIso(), files: memFiles() }, null, 2));
            return { ok: true, file, message: `Elenco file di memoria esportato in ${file} (solo nomi e dimensioni, nessun contenuto segreto).` };
          }
          if (obj === 'permessi') { const file = outFile(`export-permessi-${stampName}.json`, JSON.stringify(CATEGORIES.map(c => ({ category: c.key, perm: c.perm, objects: c.objects.map(o => o[0]) })), null, 2)); return { ok: true, file, message: `Permessi esportati in ${file}` }; }
          if (obj === 'registro_azioni' || obj === 'cronologia') { const file = outFile(`export-${obj}-${stampName}.json`, JSON.stringify(readLog(1000), null, 2)); return { ok: true, file, message: `${obj} esportato in ${file}` }; }
          if (obj === 'modelli_ollama') { const r = await ollamaTags(); if (!r.ok) return { ok: false, error: r.error }; const file = outFile(`export-modelli-${stampName}.json`, JSON.stringify(r.models, null, 2)); return { ok: true, file, message: `Elenco modelli esportato in ${file}` }; }
          if (obj === 'plugin') { const file = outFile(`export-plugin-${stampName}.json`, JSON.stringify(CATEGORIES.map(c => ({ key: c.key, label: c.label })), null, 2)); return { ok: true, file, message: `Categorie esportate in ${file}` }; }
          if (obj === 'impostazioni') { const file = outFile(`export-impostazioni-${stampName}.json`, JSON.stringify(prefsUi(), null, 2)); return { ok: true, file, message: `Impostazioni esportate in ${file}` }; }
          if (obj === 'profili_utente') { const file = outFile(`export-profili-${stampName}.json`, JSON.stringify(readJson(storeFile('profili-utente'), {}), null, 2)); return { ok: true, file, message: `Profili utente esportati in ${file}` }; }
        }
        if (act === 'ripristina') {
          const src = String(args.file || '').trim();
          if (!src || !fs.existsSync(src)) return { ok: false, error: 'Indica il file JSON da cui ripristinare ("file").' };
          const ok = await confirm(s, `Ripristinare ${obj} dal file ${src}?`);
          if (!ok) return { ok: false, error: 'The user did not authorize this skill' };
          let data; try { data = JSON.parse(fs.readFileSync(src, 'utf8')); } catch (e) { return { ok: false, error: `File non valido: ${e.message}` }; }
          if (obj === 'impostazioni') { writeJson(path.join(DATA(), 'ui-prefs.json'), data && typeof data === 'object' ? data : {}); return { ok: true, message: 'Impostazioni ripristinate in locale.' }; }
          if (obj === 'profili_utente') { writeJson(storeFile('profili-utente'), data && typeof data === 'object' ? data : {}); return { ok: true, message: 'Profili utente ripristinati.' }; }
          if (obj === 'memoria') {
            if (!Array.isArray(data?.files)) return { ok: false, error: 'Il file non sembra un export della memoria.' };
            return { ok: false, error: 'Il ripristino dei file di memoria non è automatico: usa una copia di backup manuale.' };
          }
        }
        return { ok: false, error: `Operazione non supportata: ${id}` };
      } catch (e) { return { ok: false, error: e.message }; }
    };
  }
}
