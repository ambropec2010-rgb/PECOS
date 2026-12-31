// Osservabilita' locale di ULTRON: traccia latenze per turno (TTFT, LLM, tool, totale),
// token/s e tasso di successo/errore di ogni tool. Tutto in memoria, zero dipendenze.

const MAX_TURNS = 100;
const MAX_TOOL_SAMPLES = 50;

const state = {
  startedAt: Date.now(),
  turns: [],
  totals: { turns: 0, errors: 0, tools: 0, toolErrors: 0 },
  tools: new Map(), // name -> { calls, ok, fail, totalMs, samples[], lastError, lastAt }
};

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Math.round(sorted[idx]);
}

function avg(arr) {
  if (!arr.length) return 0;
  return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
}

export function recordTurn(entry = {}) {
  state.totals.turns++;
  if (entry.error) state.totals.errors++;
  const rec = {
    t: Date.now(),
    model: String(entry.model || ''),
    totalMs: Math.max(0, Math.round(Number(entry.totalMs) || 0)),
    firstTokenMs: entry.firstTokenMs != null ? Math.max(0, Math.round(Number(entry.firstTokenMs) || 0)) : null,
    toolMs: Math.max(0, Math.round(Number(entry.toolMs) || 0)),
    tokensPerSec: Number.isFinite(entry.tokensPerSec) ? Number(entry.tokensPerSec.toFixed(1)) : null,
    steps: Number(entry.steps) || 1,
    actions: Number(entry.actions) || 0,
    guest: !!entry.guest,
    error: entry.error ? String(entry.error).slice(0, 200) : null,
  };
  state.turns.push(rec);
  if (state.turns.length > MAX_TURNS) state.turns.shift();
  return rec;
}

export function recordTool(name, { ok = true, ms = 0, error = '' } = {}) {
  const key = String(name || 'unknown');
  state.totals.tools++;
  if (!ok) state.totals.toolErrors++;
  let t = state.tools.get(key);
  if (!t) {
    t = { name: key, calls: 0, ok: 0, fail: 0, totalMs: 0, samples: [], lastError: '', lastAt: 0 };
    state.tools.set(key, t);
  }
  const dur = Math.max(0, Math.round(Number(ms) || 0));
  t.calls++;
  if (ok) t.ok++; else { t.fail++; t.lastError = String(error || '').slice(0, 200); }
  t.totalMs += dur;
  t.lastAt = Date.now();
  t.samples.push(dur);
  if (t.samples.length > MAX_TOOL_SAMPLES) t.samples.shift();
}

export function snapshot() {
  const totalMs = state.turns.map(x => x.totalMs).filter(n => n > 0);
  const ttftMs = state.turns.map(x => x.firstTokenMs).filter(n => n != null && n > 0);
  const tps = state.turns.map(x => x.tokensPerSec).filter(n => n != null && n > 0);
  const tools = [...state.tools.values()]
    .map(t => ({
      name: t.name,
      calls: t.calls,
      ok: t.ok,
      fail: t.fail,
      successRate: t.calls ? Math.round((t.ok / t.calls) * 100) : 100,
      avgMs: t.calls ? Math.round(t.totalMs / t.calls) : 0,
      p95Ms: percentile(t.samples, 95),
      lastError: t.lastError || null,
      lastAt: t.lastAt || null,
    }))
    .sort((a, b) => b.calls - a.calls);

  return {
    uptimeSec: Math.round((Date.now() - state.startedAt) / 1000),
    memoryMB: Math.round(process.memoryUsage().rss / 1048576),
    totals: {
      ...state.totals,
      toolSuccessRate: state.totals.tools ? Math.round(((state.totals.tools - state.totals.toolErrors) / state.totals.tools) * 100) : 100,
    },
    latency: {
      turnAvgMs: avg(totalMs),
      turnP95Ms: percentile(totalMs, 95),
      ttftAvgMs: avg(ttftMs),
      ttftP95Ms: percentile(ttftMs, 95),
      avgTokensPerSec: tps.length ? Number((tps.reduce((a, b) => a + b, 0) / tps.length).toFixed(1)) : null,
    },
    tools: tools.slice(0, 40),
    recentTurns: state.turns.slice(-20).reverse(),
  };
}

export function _reset() {
  state.startedAt = Date.now();
  state.turns = [];
  state.totals = { turns: 0, errors: 0, tools: 0, toolErrors: 0 };
  state.tools.clear();
}
