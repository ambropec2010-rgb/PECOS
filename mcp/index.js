// Client MCP (Model Context Protocol) su trasporto stdio JSON-RPC 2.0, zero dipendenze.
// Configurazione in memory/mcp.json (ignorato da Git):
// { "servers": { "nome": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-everything"], "env": {}, "enabled": true } } }
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { memDir, logAction, redact } from '../skills/log.js';
import { writeJsonAtomicSync } from '../lib/atomic.js';

const PROTOCOL_VERSION = '2024-11-05';
const CONFIG_FILE = () => path.join(memDir(), 'mcp.json');
const NAME_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/i;

// Preset MCP pronti con 1 clic (#71).
export const MCP_PRESETS = [
  { key: 'filesystem', name: 'filesystem', label: 'Filesystem (workspace)', command: process.platform === 'win32' ? 'npx.cmd' : 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', './workspace'], description: 'Legge e gestisce file nella cartella workspace' },
  { key: 'memory', name: 'memory', label: 'Memory Graph', command: process.platform === 'win32' ? 'npx.cmd' : 'npx', args: ['-y', '@modelcontextprotocol/server-memory'], description: 'Grafo di entità e relazioni persistente' },
  { key: 'fetch', name: 'fetch', label: 'Fetch Web', command: process.platform === 'win32' ? 'npx.cmd' : 'npx', args: ['-y', '@modelcontextprotocol/server-fetch'], description: 'Scarica e converte pagine web in Markdown' },
  { key: 'thinking', name: 'thinking', label: 'Sequential Thinking', command: process.platform === 'win32' ? 'npx.cmd' : 'npx', args: ['-y', '@modelcontextprotocol/server-sequential-thinking'], description: 'Ragionamento strutturato passo-passo' },
  { key: 'github', name: 'github', label: 'GitHub', command: process.platform === 'win32' ? 'npx.cmd' : 'npx', args: ['-y', '@modelcontextprotocol/server-github'], description: 'Repository, issue e PR GitHub (usa GITHUB_PERSONAL_ACCESS_TOKEN)' },
];

const CLIENTS = new Map(); // serverName -> McpStdioClient

function loadConfig() {
  try {
    const j = JSON.parse(fs.readFileSync(CONFIG_FILE(), 'utf8'));
    if (j && typeof j.servers === 'object' && j.servers) return j;
  } catch { /* non configurato */ }
  return { servers: {} };
}

function saveConfig(cfg) {
  writeJsonAtomicSync(CONFIG_FILE(), cfg, { mode: 0o600 });
}

class McpStdioClient {
  constructor(name, spec) {
    this.name = name;
    this.spec = spec;
    this.proc = null;
    this.seq = 0;
    this.pending = new Map();
    this.buf = '';
    this.tools = [];
    this.ready = false;
    this.lastError = '';
    this.serverInfo = null;
  }

  async connect(timeoutMs = 15000) {
    if (this.ready && this.proc && !this.proc.killed) return this.tools;
    this.close();
    const { command, args = [], env = {}, cwd } = this.spec;
    if (!command) throw new Error(`Server MCP "${this.name}" senza comando`);

    this.proc = spawn(command, Array.isArray(args) ? args.map(String) : [], {
      cwd: cwd || undefined,
      env: { ...process.env, ...(env && typeof env === 'object' ? env : {}) },
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });

    this.buf = '';
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', chunk => this.onData(chunk));
    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', chunk => {
      const msg = String(chunk || '').trim();
      if (msg) this.lastError = msg.slice(0, 300);
    });
    this.proc.on('error', e => {
      this.lastError = e.message;
      this.failAll(e);
      this.ready = false;
    });
    this.proc.on('close', code => {
      this.ready = false;
      this.failAll(new Error(`Server MCP "${this.name}" chiuso (codice ${code})`));
    });

    const init = await this.request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      clientInfo: { name: 'ultron', version: '1.0.0' },
    }, timeoutMs);
    this.serverInfo = init?.serverInfo || null;
    this.notify('notifications/initialized', {});

    const listed = await this.request('tools/list', {}, timeoutMs).catch(() => ({ tools: [] }));
    this.tools = Array.isArray(listed?.tools) ? listed.tools : [];
    this.ready = true;
    this.lastError = '';
    return this.tools;
  }

  onData(chunk) {
    this.buf += chunk;
    let idx;
    while ((idx = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, idx).trim();
      this.buf = this.buf.slice(idx + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id != null && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        clearTimeout(timer);
        if (msg.error) reject(new Error(msg.error.message || `MCP error ${msg.error.code || ''}`));
        else resolve(msg.result);
      }
    }
  }

  failAll(err) {
    for (const { reject, timer } of this.pending.values()) {
      clearTimeout(timer);
      reject(err);
    }
    this.pending.clear();
  }

  notify(method, params = {}) {
    if (!this.proc || !this.proc.stdin || this.proc.stdin.destroyed) return;
    this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
  }

  request(method, params = {}, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      if (!this.proc || !this.proc.stdin || this.proc.stdin.destroyed) {
        return reject(new Error(`Server MCP "${this.name}" non connesso`));
      }
      const id = ++this.seq;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timeout MCP "${this.name}" su ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      } catch (e) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(e);
      }
    });
  }

  async callTool(toolName, args = {}, timeoutMs = 30000) {
    if (!this.ready) await this.connect();
    return this.request('tools/call', { name: String(toolName), arguments: args || {} }, timeoutMs);
  }

  close() {
    this.ready = false;
    this.failAll(new Error('Connessione MCP chiusa'));
    if (this.proc) {
      try { this.proc.kill(); } catch {}
      this.proc = null;
    }
  }
}

export function listConfigured() {
  const cfg = loadConfig();
  return Object.entries(cfg.servers).map(([name, spec]) => {
    const cli = CLIENTS.get(name);
    return {
      name,
      command: spec.command || '',
      args: Array.isArray(spec.args) ? spec.args : [],
      enabled: spec.enabled !== false,
      connected: !!(cli && cli.ready),
      toolsCount: cli ? cli.tools.length : 0,
      tools: cli ? cli.tools.map(t => ({ name: t.name, description: String(t.description || '').slice(0, 140) })) : [],
      serverInfo: cli ? cli.serverInfo : null,
      lastError: cli ? cli.lastError : '',
    };
  });
}

export function status() {
  const servers = listConfigured();
  return {
    configured: servers.length > 0,
    servers,
    presets: MCP_PRESETS.map(p => ({ key: p.key, name: p.name, label: p.label, description: p.description, installed: servers.some(s => s.name === p.name) })),
    totalTools: servers.reduce((n, s) => n + s.toolsCount, 0),
  };
}

export function addPreset(key) {
  const p = MCP_PRESETS.find(x => x.key === String(key || '').trim());
  if (!p) return { ok: false, error: `Preset MCP "${key}" non trovato` };
  return addServer({ name: p.name, command: p.command, args: p.args, enabled: true });
}

export function addServer({ name, command, args = [], env = {}, cwd = '', enabled = true } = {}) {
  const clean = String(name || '').trim();
  if (!NAME_RE.test(clean)) return { ok: false, error: 'Nome server MCP non valido (lettere, numeri, - o _)' };
  const cmd = String(command || '').trim();
  if (!cmd) return { ok: false, error: 'Manca il comando del server MCP' };
  const cfg = loadConfig();
  cfg.servers[clean] = {
    command: cmd,
    args: Array.isArray(args) ? args.map(String) : String(args || '').split(/\s+/).filter(Boolean),
    env: env && typeof env === 'object' ? env : {},
    ...(cwd ? { cwd: String(cwd) } : {}),
    enabled: enabled !== false,
  };
  saveConfig(cfg);
  if (CLIENTS.has(clean)) { CLIENTS.get(clean).close(); CLIENTS.delete(clean); }
  return { ok: true, name: clean };
}

export function removeServer(name) {
  const clean = String(name || '').trim();
  const cfg = loadConfig();
  if (!(clean in cfg.servers)) return { ok: false, error: `Server MCP "${clean}" non trovato` };
  delete cfg.servers[clean];
  saveConfig(cfg);
  if (CLIENTS.has(clean)) { CLIENTS.get(clean).close(); CLIENTS.delete(clean); }
  return { ok: true, name: clean };
}

export function setEnabled(name, enabled) {
  const clean = String(name || '').trim();
  const cfg = loadConfig();
  if (!(clean in cfg.servers)) return { ok: false, error: `Server MCP "${clean}" non trovato` };
  cfg.servers[clean].enabled = !!enabled;
  saveConfig(cfg);
  if (!enabled && CLIENTS.has(clean)) { CLIENTS.get(clean).close(); CLIENTS.delete(clean); }
  return { ok: true, name: clean, enabled: !!enabled };
}

export async function connectServer(name) {
  const clean = String(name || '').trim();
  const cfg = loadConfig();
  const spec = cfg.servers[clean];
  if (!spec) return { ok: false, error: `Server MCP "${clean}" non configurato` };
  if (spec.enabled === false) return { ok: false, error: `Server MCP "${clean}" disattivato` };
  let cli = CLIENTS.get(clean);
  if (!cli) { cli = new McpStdioClient(clean, spec); CLIENTS.set(clean, cli); }
  try {
    const tools = await cli.connect();
    return { ok: true, name: clean, tools: tools.map(t => ({ name: t.name, description: t.description || '' })) };
  } catch (e) {
    cli.lastError = e.message;
    return { ok: false, error: e.message };
  }
}

export async function connectAll() {
  const cfg = loadConfig();
  const out = [];
  for (const [name, spec] of Object.entries(cfg.servers)) {
    if (spec.enabled === false) continue;
    out.push({ name, ...(await connectServer(name)) });
  }
  return out;
}

export async function callTool(serverName, toolName, args = {}) {
  const clean = String(serverName || '').trim();
  const tool = String(toolName || '').trim();
  if (!clean || !tool) return { ok: false, error: 'Specifica server e name dello strumento MCP' };
  const cfg = loadConfig();
  const spec = cfg.servers[clean];
  if (!spec) return { ok: false, error: `Server MCP "${clean}" non configurato` };
  if (spec.enabled === false) return { ok: false, error: `Server MCP "${clean}" disattivato` };

  let cli = CLIENTS.get(clean);
  if (!cli) { cli = new McpStdioClient(clean, spec); CLIENTS.set(clean, cli); }
  try {
    const res = await cli.callTool(tool, args);
    const parts = Array.isArray(res?.content)
      ? res.content.map(c => (c.type === 'text' ? c.text : JSON.stringify(c))).join('\n')
      : JSON.stringify(res ?? {});
    const isErr = !!res?.isError;
    logAction({ skill: `mcp.${clean}.${tool}`, args: redact(args), ok: !isErr, message: isErr ? undefined : parts.slice(0, 200), error: isErr ? parts.slice(0, 300) : undefined });
    return { ok: !isErr, server: clean, tool, output: parts.slice(0, 4000), ...(isErr ? { error: parts.slice(0, 600) } : {}) };
  } catch (e) {
    logAction({ skill: `mcp.${clean}.${tool}`, args: redact(args), ok: false, error: e.message });
    return { ok: false, server: clean, tool, error: e.message };
  }
}

export function listTools() {
  const out = [];
  for (const [name, cli] of CLIENTS.entries()) {
    if (!cli.ready) continue;
    for (const t of cli.tools) {
      out.push({ server: name, name: t.name, description: String(t.description || '').slice(0, 140), inputSchema: t.inputSchema || null });
    }
  }
  return out;
}

export function promptFor() {
  const tools = listTools();
  if (!tools.length) return '';
  const lines = tools.slice(0, 24).map(t => `- ${t.server}/${t.name}${t.description ? ` — ${t.description}` : ''}`);
  return [
    'Strumenti MCP esterni collegati (per chiamarli usa mcp_call):',
    '<action>{"tool": "mcp_call", "args": {"server": "SERVER", "name": "TOOL", "arguments": {...}}}</action>',
    ...lines,
  ].join('\n');
}

export function shutdownAll() {
  for (const cli of CLIENTS.values()) cli.close();
  CLIENTS.clear();
}
