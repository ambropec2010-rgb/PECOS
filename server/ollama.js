// Client Ollama estratto da server.js con supporto Native Function Calling
// e fallback automatico se il modello locale non supporta il parametro `tools`.
import { toOllamaTools, toolCallToActionTag } from '../lib/tool-schemas.js';

const NO_NATIVE_TOOLS = new Set();

export async function* ollamaChat(ollamaUrl, model, messages, { signal, options = {}, stats, numCtx = 16384, tools = null } = {}) {
  const t0 = Date.now();
  const useTools = Array.isArray(tools) && tools.length > 0 && !NO_NATIVE_TOOLS.has(model) && process.env.ULTRON_NATIVE_TOOLS !== '0';

  const buildBody = withTools => JSON.stringify({
    model,
    messages,
    stream: true,
    keep_alive: '30m',
    ...(withTools ? { tools: toOllamaTools(tools) } : {}),
    options: {
      temperature: 0.72, top_p: 0.92, presence_penalty: 0.3,
      num_ctx: numCtx, repeat_penalty: 1.15, repeat_last_n: 512, ...options,
    },
  });

  let res = await fetch(`${ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: buildBody(useTools),
    signal,
  });

  // Se il modello Ollama non supporta native tools (HTTP 400), ricordalo e riprova senza tools.
  if (!res.ok && useTools && res.status === 400) {
    const errBody = await res.text();
    if (/does not support tools|tool|function/i.test(errBody)) {
      NO_NATIVE_TOOLS.add(model);
      res = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: buildBody(false),
        signal,
      });
    } else {
      throw new Error(`Ollama 400: ${errBody.slice(0, 200)}`);
    }
  }

  if (!res.ok) throw new Error(`Ollama ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const decoder = new TextDecoder();
  let buf = '';
  let first = true;
  for await (const chunk of res.body) {
    buf += decoder.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      const j = JSON.parse(line);
      if (j.error) throw new Error(j.error);
      if (j.message?.content) {
        if (first && stats) { stats.firstTokenMs = Date.now() - t0; first = false; }
        yield j.message.content;
      }
      if (Array.isArray(j.message?.tool_calls)) {
        for (const tc of j.message.tool_calls) {
          const fn = tc?.function;
          if (!fn?.name) continue;
          if (first && stats) { stats.firstTokenMs = Date.now() - t0; first = false; }
          let args = fn.arguments;
          if (typeof args === 'string') { try { args = JSON.parse(args); } catch { args = {}; } }
          yield toolCallToActionTag(fn.name, args);
        }
      }
      if (j.done && stats && j.eval_duration) stats.tokensPerSec = j.eval_count / (j.eval_duration / 1e9);
    }
  }
}

export function _resetToolSupportCache() {
  NO_NATIVE_TOOLS.clear();
}
