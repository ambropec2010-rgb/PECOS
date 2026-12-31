// Controllo budget e costi stimati per le chiamate ai modelli AI (#29).
// I modelli Ollama locali costano 0; per i modelli cloud stima i token e tiene il totale mensile.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

// Costo stimato USD per 1M token (input/output medi).
const RATES_PER_M = {
  'gemini-': { in: 0.15, out: 0.6 },
  'openai/gpt-4o-mini': { in: 0.15, out: 0.6 },
  'openai/gpt-4o': { in: 2.5, out: 10.0 },
  'anthropic/': { in: 1.0, out: 5.0 },
  'groq/': { in: 0.1, out: 0.2 },
  'openrouter/': { in: 0.5, out: 1.5 },
};

const monthKey = () => new Date().toISOString().slice(0, 7);
const fileOf = memDir => path.join(memDir, 'api-budget.json');

export function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || '').length / 4));
}

export function estimateCostUsd(model, inTokens, outTokens) {
  const m = String(model || '').toLowerCase();
  if (!m.includes('/') && !m.startsWith('gemini-')) return 0; // Ollama locale = gratis
  if (m.startsWith('lmstudio/')) return 0;
  for (const [prefix, rate] of Object.entries(RATES_PER_M)) {
    if (m.startsWith(prefix)) {
      return (inTokens * rate.in + outTokens * rate.out) / 1e6;
    }
  }
  return 0;
}

function load(memDir) {
  try {
    const j = JSON.parse(fs.readFileSync(fileOf(memDir), 'utf8'));
    if (j && typeof j === 'object') return j;
  } catch {}
  return { limitUsd: 0, months: {} };
}

export function recordUsage(memDir, { model, inTokens = 0, outTokens = 0 }) {
  const data = load(memDir);
  const mk = monthKey();
  if (!data.months[mk]) data.months[mk] = { calls: 0, inTokens: 0, outTokens: 0, usd: 0 };
  const cur = data.months[mk];
  const cost = estimateCostUsd(model, inTokens, outTokens);
  cur.calls++;
  cur.inTokens += Math.round(inTokens);
  cur.outTokens += Math.round(outTokens);
  cur.usd = Math.round((cur.usd + cost) * 100000) / 100000;
  try { writeJsonAtomicSync(fileOf(memDir), data); } catch {}
  return budgetStatus(memDir);
}

export function setBudgetLimit(memDir, limitUsd) {
  const data = load(memDir);
  data.limitUsd = Math.max(0, Number(limitUsd) || 0);
  writeJsonAtomicSync(fileOf(memDir), data);
  return budgetStatus(memDir);
}

export function budgetStatus(memDir) {
  const data = load(memDir);
  const mk = monthKey();
  const cur = data.months[mk] || { calls: 0, inTokens: 0, outTokens: 0, usd: 0 };
  const limitUsd = Number(data.limitUsd) || 0;
  return {
    month: mk,
    limitUsd,
    spentUsd: cur.usd,
    exceeded: limitUsd > 0 && cur.usd >= limitUsd,
    calls: cur.calls,
    inTokens: cur.inTokens,
    outTokens: cur.outTokens,
  };
}
