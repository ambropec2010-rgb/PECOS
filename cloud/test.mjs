// Test dell'agente cloud con un finto Supabase locale (nessuna rete).
// Esegui con: node cloud/test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-cloud-'));
process.env.ULTRON_SKILLS_DIR = tmp;
delete process.env.ULTRON_CLOUD;
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_PUBLISHABLE_KEY;
delete process.env.SUPABASE_DEVICE_TOKEN;

let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, ms = 1500) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return true; await wait(10); }
  return false;
}

const KEY = 'test-key';
const calls = [];
let nextJob = null;
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', d => { body += d; });
  req.on('end', () => {
    const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
    if (req.headers.apikey !== KEY) return send(401, { message: 'No API key' });
    const name = req.url.split('/').pop();
    const args = body ? JSON.parse(body) : {};
    calls.push({ name, args });
    if (name === 'device_heartbeat') return send(200, { ok: true });
    if (name === 'device_claim') { const out = nextJob ? [nextJob] : []; nextJob = null; return send(200, out); }
    if (name === 'device_complete') return send(200, { ok: true });
    return send(404, { message: 'not found' });
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const cfgFile = path.join(tmp, 'cloud.json');

const cloud = await import('./index.js');

// --- Non configurato ---
check(cloud.loadConfig() === null, 'senza cloud.json non e configurato');
check(cloud.configured() === false, 'configured false');
const off = cloud.startAgent({ intervalMs: 10 });
check(cloud.status().on === false, 'agente spento se non configurato');
off.stop();

// --- Configurato ---
fs.writeFileSync(cfgFile, JSON.stringify({ url: `http://127.0.0.1:${port}`, publishableKey: KEY, deviceToken: 'tok-123' }));
const cfg = cloud.loadConfig();
check(cfg && cfg.url === `http://127.0.0.1:${port}` && cfg.deviceToken === 'tok-123', 'config letta da cloud.json');
check(cloud.configured() === true, 'configured true');

const agent = cloud.startAgent({ intervalMs: 20 });
check(await until(() => calls.filter(c => c.name === 'device_claim').length >= 1), 'heartbeat e claim partiti');
check(calls.some(c => c.name === 'device_heartbeat' && c.args.p_token === 'tok-123'), 'heartbeat col token');
check(cloud.status().on === true && cloud.status().lastBeat > 0, 'stato agente acceso con battito');

// --- Lavoro save_datetime ---
nextJob = { id: 'job-1', kind: 'save_datetime', payload: {} };
check(await until(() => calls.some(c => c.name === 'device_complete')), 'lavoro preso e completato');
await wait(50);
const done = calls.find(c => c.name === 'device_complete' && c.args.p_job === 'job-1');
check(done && done.args.p_ok === true && done.args.p_result && typeof done.args.p_result.saved_at === 'string', 'save_datetime completato con data e ora');
check(cloud.status().done === 1 && cloud.status().failed === 0 && cloud.status().lastJob.id === 'job-1', `stato dopo lavoro: ${JSON.stringify(cloud.status())}`);

// --- Azione non collegata: fallisce ma il giro continua ---
nextJob = { id: 'job-2', kind: 'boh', payload: {} };
check(await until(() => calls.some(c => c.name === 'device_complete' && c.args.p_job === 'job-2')), 'azione sconosciuta chiusa come errore');
const bad = calls.find(c => c.name === 'device_complete' && c.args.p_job === 'job-2');
check(bad && bad.args.p_ok === false && /non collegata/.test(bad.args.p_error), 'errore azione sconosciuta riportato');
check(cloud.status().failed === 1 && cloud.status().done === 1, 'contatori dopo errore');

// --- Handler personalizzato ---
let gotPayload = null;
agent.stop();
const agent2 = cloud.startAgent({ intervalMs: 20, handlers: { prova: async p => { gotPayload = p; return { ok: true, result: { echo: p.x } }; } } });
nextJob = { id: 'job-3', kind: 'prova', payload: { x: 42 } };
check(await until(() => calls.some(c => c.name === 'device_complete' && c.args.p_job === 'job-3')), 'handler personalizzato eseguito');
check(gotPayload && gotPayload.x === 42, 'payload passato all handler');
check(cloud.status().done === 2, 'contatore done aggiornato');
agent2.stop();
check(cloud.status().on === false, 'stop spegne l agente');

// --- Registro azioni ---
check(fs.existsSync(path.join(tmp, 'actions.jsonl')), 'registro azioni scritto');
const log = fs.readFileSync(path.join(tmp, 'actions.jsonl'), 'utf8');
check(/cloud\.save_datetime/.test(log) && /cloud\.boh/.test(log), 'azioni cloud nel registro');

// --- Token rifiutato dal server ---
fs.writeFileSync(cfgFile, JSON.stringify({ url: `http://127.0.0.1:${port}`, publishableKey: 'wrong', deviceToken: 'tok-123' }));
const agent3 = cloud.startAgent({ intervalMs: 20 });
check(await until(() => /No API key/.test(cloud.status().lastError)), `errore chiave sbagliata: ${cloud.status().lastError}`);
agent3.stop();

server.close();
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(`ok: ${passed} controlli superati${process.exitCode ? ' (con errori)' : ''}`);
