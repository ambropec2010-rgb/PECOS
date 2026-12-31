// Creator Studio 2.0: Banca delle Idee vocale (#118) e Simulatore 3 Commentatori (#116).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const fileOf = memDir => path.join(memDir, 'ideas.json');

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    return Array.isArray(j) ? j : [];
  } catch { return []; }
}

function save(memDir, list) {
  writeJsonAtomicSync(fileOf(memDir), list.slice(0, 200));
}

export function addIdea(memDir, { title, hook = '', score = 7, tags = [] } = {}) {
  const clean = String(title || '').trim().slice(0, 180);
  if (!clean) return { ok: false, error: 'Scrivi o detta il titolo dell\'idea.' };
  const list = load(memDir);
  const item = {
    id: crypto.randomBytes(4).toString('hex'),
    title: clean,
    hook: String(hook || '').trim().slice(0, 220),
    score: Math.max(1, Math.min(10, Math.round(Number(score) || 7))),
    tags: Array.isArray(tags) ? tags.map(t => String(t).trim()).filter(Boolean).slice(0, 6) : [],
    status: 'nuova',
    createdAt: Date.now(),
  };
  list.unshift(item);
  save(memDir, list);
  return { ok: true, idea: item, ideas: list };
}

export function listIdeas(memDir) {
  return load(memDir);
}

export function removeIdea(memDir, id) {
  const list = load(memDir);
  const next = list.filter(x => x.id !== String(id || ''));
  if (next.length === list.length) return { ok: false, error: 'Idea non trovata.' };
  save(memDir, next);
  return { ok: true, ideas: next };
}

// #116: Simulatore di 3 spettatori (Fan, Critico, Algoritmo YouTube) su un'idea o copione.
export async function simulateViewers({ title = '', hook = '' } = {}, chatOnceFn = null) {
  const t = String(title || '').trim();
  const h = String(hook || '').trim();
  if (!t && !h) return { ok: false, error: 'Inserisci un titolo o hook da testare.' };
  const brief = `Titolo: ${t || '(non indicato)'}\nPrimi 3 secondi / Hook: ${h || '(non indicato)'}`;

  if (typeof chatOnceFn === 'function') {
    const prompt = `Simula 3 brevi reazioni realistiche in italiano a questo YouTube Short (1 frase ciascuna, formato JSON {"fan":"...","critico":"...","algoritmo":"..."}):\n${brief}`;
    const r = await chatOnceFn(prompt).catch(() => ({ ok: false }));
    if (r && r.ok && r.text) {
      const a = r.text.indexOf('{'), b = r.text.lastIndexOf('}');
      if (a >= 0 && b > a) {
        try {
          const j = JSON.parse(r.text.slice(a, b + 1));
          if (j.fan || j.critico || j.algoritmo) {
            return { ok: true, feedback: [
              { role: 'Fan entusiasta', text: String(j.fan || '') },
              { role: 'Spettatore critico', text: String(j.critico || '') },
              { role: 'Algoritmo YouTube', text: String(j.algoritmo || '') },
            ] };
          }
        } catch {}
      }
    }
  }

  // Fallback deterministico istantaneo (zero dipendenze, funziona anche offline).
  const hasQuestion = /[?!]/.test(t + h);
  return {
    ok: true,
    feedback: [
      { role: 'Fan entusiasta', text: `L'idea "${t || h.slice(0, 40)}" mi incuriosisce subito — fai vedere il risultato entro i primi 2 secondi!` },
      { role: 'Spettatore critico', text: hasQuestion ? 'Buon gancio iniziale, ma taglia subito eventuali saluti o introduzioni lente.' : 'Manca tensione nei primi 2 secondi: apri con una domanda forte o un colpo di scena visivo.' },
      { role: 'Algoritmo YouTube', text: `Titolo ${t.length <= 55 ? 'di lunghezza ideale per Shorts' : 'un po\' lungo (accorcia sotto 55 caratteri)'}; chiudi con un loop che fa riguardare il video.` },
    ],
  };
}
