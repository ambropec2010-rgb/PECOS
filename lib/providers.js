// Supporto Provider AI multipli (#22): OpenAI, Anthropic Claude, Groq, OpenRouter, LM Studio (compatibile OpenAI).
// Zero dipendenze esterne. Le chiavi stanno in memory/providers.json (ignorato da Git) o in variabili d'ambiente.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

export const PROVIDERS = {
  openai: { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', envKey: 'OPENAI_API_KEY', style: 'openai', defaultModels: ['gpt-4o-mini', 'gpt-4o'] },
  anthropic: { label: 'Anthropic Claude', baseUrl: 'https://api.anthropic.com/v1', envKey: 'ANTHROPIC_API_KEY', style: 'anthropic', defaultModels: ['claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'] },
  groq: { label: 'Groq (veloce)', baseUrl: 'https://api.groq.com/openai/v1', envKey: 'GROQ_API_KEY', style: 'openai', defaultModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'] },
  openrouter: { label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', envKey: 'OPENROUTER_API_KEY', style: 'openai', defaultModels: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet'] },
  lmstudio: { label: 'LM Studio (locale)', baseUrl: 'http://127.0.0.1:1234/v1', envKey: 'LMSTUDIO_API_KEY', style: 'openai', local: true, defaultModels: ['local-model'] },
};

const cfgFile = memDir => path.join(memDir, 'providers.json');

export function loadProviders(memDir) {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(cfgFile(memDir), 'utf8')) || {}; } catch {}
  return saved;
}

export function saveProvider(memDir, id, { apiKey, baseUrl, enabled = true } = {}) {
  if (!PROVIDERS[id]) return { ok: false, error: `Provider sconosciuto: ${id}` };
  const all = loadProviders(memDir);
  all[id] = {
    ...(all[id] || {}),
    ...(apiKey !== undefined ? { apiKey: String(apiKey || '').trim() } : {}),
    ...(baseUrl !== undefined ? { baseUrl: String(baseUrl || '').trim().replace(/\/+$/, '') } : {}),
    enabled: !!enabled,
  };
  writeJsonAtomicSync(cfgFile(memDir), all, { mode: 0o600 });
  return { ok: true, id };
}

export function providerStatus(memDir) {
  const saved = loadProviders(memDir);
  return Object.entries(PROVIDERS).map(([id, def]) => {
    const s = saved[id] || {};
    const key = s.apiKey || process.env[def.envKey] || '';
    return {
      id,
      label: def.label,
      configured: !!key || !!def.local,
      enabled: s.enabled !== false && (!!key || !!def.local),
      baseUrl: s.baseUrl || def.baseUrl,
      models: def.defaultModels.map(m => `${id}/${m}`),
    };
  });
}

// Modelli con prefisso "openai/...", "anthropic/...", "groq/...", "openrouter/...", "lmstudio/..."
export function parseProviderModel(model) {
  const m = String(model || '');
  const idx = m.indexOf('/');
  if (idx <= 0) return null;
  const id = m.slice(0, idx).toLowerCase();
  if (!PROVIDERS[id]) return null;
  return { provider: id, model: m.slice(idx + 1), def: PROVIDERS[id] };
}

export async function* providerChat(memDir, fullModel, messages, { signal, options = {}, stats } = {}) {
  const parsed = parseProviderModel(fullModel);
  if (!parsed) throw new Error(`Modello provider non valido: ${fullModel}`);
  const saved = loadProviders(memDir)[parsed.provider] || {};
  const apiKey = saved.apiKey || process.env[parsed.def.envKey] || (parsed.def.local ? 'lm-studio' : '');
  if (!apiKey) throw new Error(`Manca la chiave API per ${parsed.def.label}`);
  const baseUrl = (saved.baseUrl || parsed.def.baseUrl).replace(/\/+$/, '');
  const t0 = Date.now();
  let tFirst = 0;

  if (parsed.def.style === 'anthropic') {
    const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
    const msgs = messages.filter(m => m.role !== 'system').map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') }));
    const res = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: parsed.model, max_tokens: options.num_predict || 1024, ...(system ? { system } : {}), messages: msgs, stream: true }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const dec = new TextDecoder();
    let buf = '';
    for await (const chunk of res.body) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        try {
          const j = JSON.parse(line.slice(5));
          const txt = j.delta?.text;
          if (txt) {
            if (!tFirst) { tFirst = Date.now(); if (stats) stats.firstTokenMs = tFirst - t0; }
            yield txt;
          }
        } catch {}
      }
    }
    return;
  }

  // OpenAI-compatible (OpenAI, Groq, OpenRouter, LM Studio)
  const cleanMsgs = messages.map(m => ({ role: m.role, content: String(m.content || '') }));
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: parsed.model,
      messages: cleanMsgs,
      temperature: options.temperature ?? 0.7,
      ...(options.num_predict > 0 ? { max_tokens: options.num_predict } : {}),
      stream: true,
    }),
  });
  if (!res.ok) throw new Error(`${parsed.def.label} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const dec = new TextDecoder();
  let buf = '';
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const raw = line.slice(5).trim();
      if (raw === '[DONE]') return;
      try {
        const j = JSON.parse(raw);
        const txt = j.choices?.[0]?.delta?.content;
        if (txt) {
          if (!tFirst) { tFirst = Date.now(); if (stats) stats.firstTokenMs = tFirst - t0; }
          yield txt;
        }
      } catch {}
    }
  }
}
