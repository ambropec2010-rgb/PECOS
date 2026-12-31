// Funzioni di supporto per OCR/PDF/YouTube/data breach.
// Nessuna chiave API obbligatoria: pdftotext o pypdf per i PDF, YouTube pubblico per i sottotitoli,
// Have I Been Pwned Pwned Passwords (k-anonymity, senza inviare la password) per le violazioni.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';

const PY = process.platform === 'win32' ? 'python' : 'python3';
const run = (cmd, args, timeout = 90000) => new Promise(res => {
  execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 16 * 1024 * 1024 }, (e, out, err) => res({ ok: !e, out: String(out || ''), err: String(err || '') }));
});

const cleanText = t => String(t || '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export async function extractPdfText(file) {
  let r = await run('pdftotext', ['-layout', '-enc', 'UTF-8', file, '-'], 60000);
  if (r.ok) {
    const text = cleanText(r.out);
    if (text.length > 20) return { ok: true, engine: 'pdftotext', text };
    return { ok: false, error: 'Il PDF non contiene testo selezionabile (forse è una scansione o solo immagini).' };
  }
  const code = [
    'import sys',
    'text = ""',
    'try:',
    '    from pypdf import PdfReader',
    'except Exception:',
    '    try:',
    '        from PyPDF2 import PdfReader',
    '    except Exception:',
    '        PdfReader = None',
    'if PdfReader is not None:',
    '    rd = PdfReader(sys.argv[1])',
    '    text = "\\n\\n".join((p.extract_text() or "") for p in rd.pages)',
    'else:',
    '    import fitz',
    '    doc = fitz.open(sys.argv[1])',
    '    text = "\\n\\n".join(p.get_text() for p in doc)',
    'print(text)',
  ].join('\n');
  const t = await run(PY, ['-c', code, file], 90000);
  if (t.ok) {
    const text = cleanText(t.out);
    if (text.length > 20) return { ok: true, engine: 'python', text };
    if (!t.out.trim()) return { ok: false, error: 'Il PDF non contiene testo selezionabile (forse è una scansione).' };
  }
  return { ok: false, error: `Per leggere i PDF serve pdftotext (Poppler) oppure il modulo Python pypdf: ${PY} -m pip install --user pypdf` };
}

export function decodeHtml(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
}

const ytHeaders = {
  'accept-language': 'it-IT,it;q=0.9,en;q=0.8',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  cookie: 'CONSENT=YES+cb; PREF=hl=it&gl=IT',
};
const ytFetch = url => fetch(url, { headers: ytHeaders, signal: AbortSignal.timeout(12000) });

export function ytId(input) {
  const s = String(input || '').trim();
  let m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
  if (m) return m[1];
  if (/^[\w-]{11}$/.test(s)) return s;
  return null;
}

async function fetchCaptions(url) {
  try {
    const u = url + (/fmt=/.test(url) ? '' : '&fmt=json3');
    const r = await fetch(u, { headers: { 'accept-language': ytHeaders['accept-language'], 'user-agent': ytHeaders['user-agent'] }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) return '';
    const txt = await r.text();
    if (txt.trim().startsWith('{')) {
      try {
        const j = JSON.parse(txt);
        const out = (j.events || []).map(e => (e.segs || []).map(sg => sg.utf8 || '').join('')).join(' ').replace(/\s+/g, ' ').trim();
        if (out) return out.slice(0, 18000);
      } catch {}
    }
    if (/<text[\s>]/.test(txt)) {
      const out = decodeHtml(txt.replace(/<text[^>]*>([\s\S]*?)<\/text>/g, (m, t) => ' ' + t + ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      return out.slice(0, 18000);
    }
    return '';
  } catch { return ''; }
}

async function transcriptViaPython(id) {
  const code = [
    'import sys',
    'from youtube_transcript_api import YouTubeTranscriptApi',
    'api = YouTubeTranscriptApi()',
    'vid = sys.argv[1]',
    'try:',
    '    tr = api.fetch(vid, languages=["it", "en"])',
    'except Exception:',
    '    tl = api.list(vid)',
    '    tr = next(iter(tl)).fetch()',
    'print(" ".join(s.text for s in tr))',
  ].join('\n');
  const r = await run(PY, ['-c', code, id], 60000);
  const text = String(r.out || '').replace(/\s+/g, ' ').trim();
  return r.ok && text.length > 20 ? text.slice(0, 18000) : '';
}

export async function youtubeInfo(input) {
  const q = String(input || '').trim();
  if (!q) return { ok: false, error: 'Dammi un link YouTube o il titolo di un video.' };
  let id = ytId(q);
  if (!id) {
    const r = await ytFetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=it`);
    if (!r.ok) return { ok: false, error: `YouTube non risponde (${r.status}).` };
    const html = await r.text();
    const m = html.match(/"videoId":"([\w-]{11})"/);
    if (m) id = m[1];
  }
  if (!id) return { ok: false, error: `Nessun video trovato per "${q}".` };
  const r = await ytFetch(`https://www.youtube.com/watch?v=${id}&hl=it&gl=IT`);
  if (!r.ok) return { ok: false, error: `YouTube non risponde (${r.status}).` };
  const html = await r.text();
  const meta = key => {
    const m = html.match(new RegExp(`"${key}":"((?:[^"\\\\]|\\\\.)*)"`));
    if (!m) return '';
    try { return JSON.parse(`"${m[1]}"`); } catch { return m[1]; }
  };
  const title = meta('title') || decodeHtml((html.match(/<title>([^<]+)<\/title>/) || [])[1] || '');
  const author = meta('ownerChannelName') || meta('author') || '';
  const description = meta('shortDescription') || '';
  const lengthSeconds = Number(meta('lengthSeconds')) || 0;
  let transcript = '', lang = '';
  const region = html.match(/"captionTracks":\[(.*?)\]/s);
  if (region) {
    const block = region[1];
    const urls = [...block.matchAll(/"baseUrl":"((?:[^"\\]|\\.)*)"/g)].map(m => { try { return JSON.parse(`"${m[1]}"`); } catch { return m[1]; } });
    const langs = [...block.matchAll(/"languageCode":"([^"]+)"/g)].map(m => m[1]);
    let idx = langs.findIndex(l => l === 'it' || l.startsWith('it-'));
    if (idx < 0) idx = langs.findIndex(l => l === 'en' || l.startsWith('en-'));
    if (idx < 0) idx = 0;
    const u = urls[idx] || urls[0];
    lang = langs[idx] || '';
    if (u) transcript = await fetchCaptions(u);
  }
  let transcriptSource = transcript ? 'youtube' : '';
  // YouTube often returns empty captions without a PO token: use youtube-transcript-api (Python) as fallback.
  if (!transcript) {
    transcript = await transcriptViaPython(id);
    if (transcript) { transcriptSource = 'youtube-transcript-api'; lang = lang || 'auto'; }
  }
  return {
    ok: true, videoId: id, url: `https://www.youtube.com/watch?v=${id}`,
    title: decodeHtml(title), author, description: decodeHtml(description).slice(0, 8000), lengthSeconds,
    transcript, transcriptSource, lang,
  };
}

export async function breachEmail(email, key = '') {
  const e = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)) return { ok: false, error: 'Indirizzo email non valido.' };
  if (key) {
    try {
      const r = await fetch(`https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(e)}?truncateResponse=true`, { headers: { 'hibp-api-key': key, 'user-agent': 'ULTRON-local-breach-check' }, signal: AbortSignal.timeout(10000) });
      if (r.status === 404) return { ok: true, count: 0, breaches: [], source: 'hibp', message: `Nessuna violazione nota per ${e} (Have I Been Pwned).` };
      if (r.status === 401 || r.status === 403) return { ok: false, error: 'Chiave Have I Been Pwned non valida o scaduta.' };
      if (r.status === 429) return { ok: false, error: 'Troppe richieste a Have I Been Pwned: riprova tra poco.' };
      if (r.ok) {
        const j = await r.json().catch(() => []);
        const names = (Array.isArray(j) ? j : []).map(x => x && (x.Name || x)).filter(Boolean).slice(0, 30);
        return { ok: true, count: names.length, breaches: names, source: 'hibp', message: `${e} compare in ${names.length} violazioni note (Have I Been Pwned): ${names.join(', ')}. Cambia la password dei servizi coinvolti.` };
      }
    } catch {}
    // HIBP non raggiungibile: usa il servizio gratuito qui sotto.
  }
  try {
    const r = await fetch(`https://api.xposedornot.com/v1/check-email/${encodeURIComponent(e)}`, { headers: { 'user-agent': 'ULTRON-local-breach-check' }, signal: AbortSignal.timeout(12000) });
    if (r.status === 404 || r.status === 400) return { ok: true, count: 0, breaches: [], source: 'xposedornot', message: `Nessuna violazione nota per ${e}.` };
    if (!r.ok) return { ok: false, error: `Controllo non riuscito (${r.status}).` };
    const j = await r.json().catch(() => ({}));
    if (j.Error) return { ok: true, count: 0, breaches: [], source: 'xposedornot', message: `Nessuna violazione nota per ${e}.` };
    const names = [].concat(...(Array.isArray(j.breaches) ? j.breaches : [])).map(String).filter(Boolean).slice(0, 30);
    return { ok: true, count: names.length, breaches: names, source: 'xposedornot', message: names.length ? `${e} compare in ${names.length} violazioni note: ${names.join(', ')}. Cambia la password dei servizi coinvolti.` : `Nessuna violazione nota per ${e}.` };
  } catch (err) { return { ok: false, error: `Controllo non riuscito: ${err.message}` }; }
}

export async function breachPassword(pw) {
  const p = String(pw || '');
  if (p.length < 4) return { ok: false, error: 'Password troppo corta (almeno 4 caratteri).' };
  const hash = crypto.createHash('sha1').update(p).digest('hex').toUpperCase();
  const prefix = hash.slice(0, 5), suffix = hash.slice(5);
  try {
    const r = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { headers: { 'user-agent': 'ULTRON-local-breach-check' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return { ok: false, error: `Controllo non riuscito (${r.status}).` };
    const txt = await r.text();
    let count = 0;
    for (const line of txt.split('\n')) {
      const [s, c] = line.trim().split(':');
      if (s === suffix) { count = Number(c) || 0; break; }
    }
    return { ok: true, count };
  } catch (e) { return { ok: false, error: `Controllo non riuscito: ${e.message}` }; }
}
