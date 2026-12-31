// Test del client MCP (Model Context Protocol) su trasporto stdio JSON-RPC 2.0.
// Usa un mini server MCP finto in Node eseguito come sottoprocesso reale.
// Esegui con: node mcp/test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-mcp-'));
process.env.ULTRON_MEMORY_DIR = tmp;

const mockServerPath = path.join(tmp, 'mock-mcp-server.mjs');
fs.writeFileSync(mockServerPath, `
import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin });
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    process.stdout.write(JSON.stringify({
      jsonrpc: '2.0', id: msg.id,
      result: { protocolVersion: '2024-11-05', serverInfo: { name: 'mock-mcp', version: '0.1.0' }, capabilities: { tools: {} } },
    }) + '\\n');
  } else if (msg.method === 'tools/list') {
    process.stdout.write(JSON.stringify({
      jsonrpc: '2.0', id: msg.id,
      result: {
        tools: [
          { name: 'sum', description: 'Somma due numeri', inputSchema: { type: 'object', properties: { a: { type: 'number' }, b: { type: 'number' } } } },
          { name: 'fail_demo', description: 'Restituisce un errore applicativo' },
        ],
      },
    }) + '\\n');
  } else if (msg.method === 'tools/call') {
    if (msg.params?.name === 'sum') {
      const { a = 0, b = 0 } = msg.params.arguments || {};
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0', id: msg.id,
        result: { content: [{ type: 'text', text: String(Number(a) + Number(b)) }] },
      }) + '\\n');
    } else {
      process.stdout.write(JSON.stringify({
        jsonrpc: '2.0', id: msg.id,
        result: { isError: true, content: [{ type: 'text', text: 'errore di prova' }] },
      }) + '\\n');
    }
  }
});
`, 'utf8');

let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

const mcp = await import('./index.js');

try {
  check(!mcp.status().configured && mcp.promptFor() === '', 'stato iniziale MCP vuoto');
  check(!mcp.addServer({ name: 'bad name!', command: 'node' }).ok, 'nome server non valido rifiutato');
  check(!mcp.addServer({ name: 'demo', command: '' }).ok, 'comando vuoto rifiutato');

  const added = mcp.addServer({ name: 'demo', command: process.execPath, args: [mockServerPath] });
  check(added.ok && mcp.status().configured && mcp.status().servers.length === 1, 'server MCP salvato in memory/mcp.json');

  const conn = await mcp.connectServer('demo');
  check(conn.ok && conn.tools.length === 2, 'handshake initialize + tools/list completato');
  check(mcp.status().totalTools === 2 && mcp.status().servers[0].connected === true, 'stato connesso aggiornato');

  const prompt = mcp.promptFor();
  check(prompt.includes('demo/sum') && prompt.includes('mcp_call'), 'blocco prompt generato per gli strumenti MCP');

  const r1 = await mcp.callTool('demo', 'sum', { a: 19, b: 23 });
  check(r1.ok && r1.output === '42', 'chiamata tools/call riuscita');

  const r2 = await mcp.callTool('demo', 'fail_demo', {});
  check(!r2.ok && /errore di prova/.test(r2.error || ''), 'errore applicativo MCP gestito');

  const r3 = await mcp.callTool('sconosciuto', 'sum', {});
  check(!r3.ok, 'server inesistente rifiutato');

  const dis = mcp.setEnabled('demo', false);
  check(dis.ok && !mcp.status().servers[0].connected && mcp.listTools().length === 0, 'disattivazione disconnette il server');
  check(!(await mcp.callTool('demo', 'sum', { a: 1, b: 1 })).ok, 'chiamata su server disattivato bloccata');

  const rem = mcp.removeServer('demo');
  check(rem.ok && !mcp.status().configured, 'rimozione server MCP');
} finally {
  mcp.shutdownAll();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}

if (!process.exitCode) console.log(`ok: ${passed} controlli superati`);
