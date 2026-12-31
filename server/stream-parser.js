// Parser dello stream LLM (<action>, <think>, ```code```) e utilità di parsing/testo vocale.
// Estratto da server.js per mantenere il server principale snello e modulare.

export const BLOCKS = [
  { open: '<action>', close: '</action>', kind: 'action' },
  { open: '<think>', close: '</think>', kind: 'think' },
  { open: '```', close: '```', kind: 'code' },
];

export function cleanForSpeech(t) {
  return String(t || '')
    .replace(/https?:\/\/\S+/g, ' link ')
    .replace(/[*_#>`~|\[\]{}]/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export class StreamParser {
  constructor(onText, onBlock) {
    this.onText = onText;
    this.onBlock = onBlock;
    this.buf = '';
    this.block = null;
  }
  push(chunk) { this.buf += chunk; this.process(false); }
  end() { this.process(true); }
  process(final) {
    while (this.buf) {
      if (this.block) {
        const i = this.buf.indexOf(this.block.close);
        if (i < 0) {
          if (final) { this.onBlock(this.block.kind, this.buf); this.buf = ''; }
          return;
        }
        this.onBlock(this.block.kind, this.buf.slice(0, i));
        this.buf = this.buf.slice(i + this.block.close.length);
        this.block = null;
        continue;
      }
      let best = null, at = Infinity;
      for (const b of BLOCKS) {
        const i = this.buf.indexOf(b.open);
        if (i >= 0 && i < at) { at = i; best = b; }
      }
      if (best) {
        if (at > 0) this.onText(this.buf.slice(0, at));
        this.buf = this.buf.slice(at + best.open.length);
        this.block = best;
        continue;
      }
      if (!final) {
        // Hold back a possible partial opener at the end of the buffer.
        for (let k = Math.min(8, this.buf.length); k > 0; k--) {
          const tail = this.buf.slice(-k);
          if (BLOCKS.some(b => b.open.startsWith(tail))) {
            if (this.buf.length > k) this.onText(this.buf.slice(0, -k));
            this.buf = tail;
            return;
          }
        }
      }
      this.onText(this.buf);
      this.buf = '';
    }
  }
}

// LLMs sometimes put raw newlines inside JSON strings; escape them.
export function escapeControlInStrings(s) {
  let out = '', inStr = false, esc = false;
  for (const ch of String(s || '')) {
    if (inStr) {
      if (esc) { esc = false; out += ch; continue; }
      if (ch === '\\') { esc = true; out += ch; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') continue;
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out;
}

export function parseActionWith(body, tools, skillsById) {
  const t = String(body || '').trim().replace(/^json\s*/i, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try {
    const j = JSON.parse(escapeControlInStrings(t.slice(a, b + 1)));
    const key = ['tool', 'action', 'function', 'name'].find(k => typeof j[k] === 'string' && tools?.[j[k]]);
    if (!key) {
      const sid = ['tool', 'action', 'function', 'name'].map(k => j[k]).find(v => typeof v === 'string' && skillsById?.has(v));
      if (!sid) return null;
      const skillArgs = j.args && typeof j.args === 'object' ? j.args : {};
      return { tool: 'skill', args: { id: sid, args: skillArgs } };
    }
    let args = j.args ?? j.arguments ?? j.parameters ?? j.input;
    if (typeof args === 'string') { try { args = JSON.parse(args); } catch { args = {}; } }
    if (!args || typeof args !== 'object') { args = { ...j }; delete args[key]; }
    return { tool: j[key], args };
  } catch { return null; }
}

export const APP_ALIASES = {
  'vscode': 'Visual Studio Code', 'vs code': 'Visual Studio Code', 'code': 'Visual Studio Code',
  'visual studio': 'Visual Studio Code', 'chrome': 'Google Chrome', 'google': 'Google Chrome',
  'settings': 'System Settings', 'system preferences': 'System Settings', 'mail': 'Mail',
  'messages': 'Messages', 'music': 'Music', 'terminal': 'Terminal', 'finder': 'Finder',
};

export const appName = n => APP_ALIASES[String(n || '').trim().toLowerCase()] || String(n || '').trim();

export const slugify = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export function normalizeUrl(u) {
  u = String(u || '').trim();
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  return u;
}
