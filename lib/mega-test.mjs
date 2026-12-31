// Suite test completa per tutte le estensioni Parti 1-10 della roadmap ULTRON.
// Esegui con: node lib/mega-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-mega-'));
let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

try {
  // 1. Provider multipli (#22)
  const prov = await import('./providers.js');
  check(prov.parseProviderModel('openai/gpt-4o-mini')?.provider === 'openai', 'parseProviderModel riconosce openai');
  check(prov.parseProviderModel('anthropic/claude-3-5-haiku-latest')?.provider === 'anthropic', 'parseProviderModel riconosce anthropic');
  check(prov.parseProviderModel('gemma3:12b') === null, 'modelli Ollama restano su Ollama');
  check(prov.saveProvider(tmp, 'groq', { apiKey: 'test-key' }).ok, 'salvataggio provider atomico');
  check(prov.providerStatus(tmp).find(p => p.id === 'groq')?.configured === true, 'stato provider configurato');

  // 2. Smart Routing (#21)
  const router = await import('./router-llm.js');
  check(router.pickSmartModel('scrivi una funzione javascript', { defaultModel: 'gemma3:12b', coderModel: 'qwen2.5-coder:14b', enabled: true }).model === 'qwen2.5-coder:14b', 'smart router sceglie coderModel per codice');
  check(router.pickSmartModel('ciao come va?', { defaultModel: 'gemma3:12b', fastModel: 'gemma3:4b', enabled: true }).model === 'gemma3:4b', 'smart router sceglie fastModel per frasi brevi');
  check(router.pickSmartModel('scrivi codice', { defaultModel: 'gemma3:12b', coderModel: 'qwen', enabled: false }).model === 'gemma3:12b', 'smart router spento usa default');

  // 3. Budget API (#29)
  const budget = await import('./budget.js');
  check(budget.estimateCostUsd('gemma3:12b', 10000, 5000) === 0, 'modelli Ollama locali costo 0');
  check(budget.estimateCostUsd('openai/gpt-4o', 100000, 100000) > 0, 'modelli cloud stimano costo > 0');
  budget.setBudgetLimit(tmp, 0.01);
  const bAfter = budget.recordUsage(tmp, { model: 'openai/gpt-4o', inTokens: 10000, outTokens: 10000 });
  check(bAfter.calls === 1 && bAfter.exceeded === true, 'budget supera soglia correttamente');

  // 4. RRF (#37) + KB RAG locale (#31) + Memory tools (#36, #38, #39)
  const { rrfMerge } = await import('./rrf.js');
  const merged = rrfMerge([[{ key: 'a' }, { key: 'b' }], [{ key: 'b' }, { key: 'c' }]], { limit: 3 });
  check(merged[0].key === 'b' && merged.length === 3, 'RRF promuove elemento presente in entrambe le liste');

  const kb = await import('./kb.js');
  const docsDir = path.join(tmp, 'mydocs');
  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, 'contratto.md'), 'Contratto di affitto Milano 2026 canone mensile 950 euro.', 'utf8');
  const idx = kb.indexFolder(tmp, docsDir);
  check(idx.ok && idx.chunksCount >= 1, 'KB indicizza cartella documenti');
  const kbHits = kb.searchKb(tmp, 'canone Milano', 3);
  check(kbHits.length === 1 && kbHits[0].name === 'contratto.md', 'KB ricerca documenti funziona');

  const mt = await import('./memory-tools.js');
  check(mt.extractTags('Nuovo video YouTube sul mio budget #custom').includes('#youtube') && mt.extractTags('Nuovo video YouTube #custom').includes('#custom'), 'estrazione tag automatici ed espliciti');
  const ded = mt.dedupeFacts([{ id: 1, text: 'Mi piace il caffè', time: 10 }, { id: 2, text: 'mi piace il caffe!', time: 20 }]);
  check(ded.kept.length === 1 && ded.removed === 1 && ded.kept[0].id === 2, 'deduplicazione fatti mantiene il piu recente');
  const md = mt.exportObsidianMarkdown({ facts: ded.kept, journal: [{ from: Date.now(), summary: 'Giornata ottima' }], bookmarks: [{ who: 'ultron', text: 'Nota chiave' }] });
  check(md.includes('---') && md.includes('# Memoria ULTRON') && md.includes('Segnalibri'), 'export Obsidian Markdown valido');

  // 5. Macro & Workspace (#44, #45), Clipboard (#47), Gaming (#49)
  const macros = await import('./macros.js');
  check(macros.listMacros(tmp).length >= 3, 'workspace predefiniti presenti');
  const sm = macros.saveMacro(tmp, { name: 'Mia Routine', steps: [{ kind: 'notify', target: 'Partito!' }] });
  check(sm.ok, 'macro salvata');
  let macroNotified = '';
  const mr = await macros.runMacro(tmp, 'Mia Routine', { notify: async m => { macroNotified = m; } });
  check(mr.ok && macroNotified === 'Partito!', 'macro eseguita correttamente');
  check(macros.removeMacro(tmp, sm.macro.id).ok, 'macro rimossa');

  const cb = await import('./clipboard.js');
  cb.clearClipboardHistory();
  cb.pushClipboard('primo testo copiato');
  cb.pushClipboard('secondo link https://ultron.local');
  check(cb.listClipboard().length === 2 && cb.listClipboard('ultron').length === 1, 'cronologia appunti ricerca ok');

  const gm = await import('./gaming.js');
  check(gm.setGamingManual(true).active === true && gm.setGamingManual(false).active === false, 'modalita gaming toggle ok');

  // 6. Company ext (#51, #54, #55) + Studio ext (#62, #64, #66)
  const ce = await import('./company-ext.js');
  const goals = {};
  const at = ce.applyTemplate(tmp, 'creator_yt', (d, g) => { goals[d] = g; });
  check(at.ok && goals.youtube && goals.research, 'template azienda applicato');
  const ca = ce.addCustomAgent(tmp, { name: 'Analista SEO', department: 'youtube', role: 'SEO' });
  check(ca.ok && ca.customAgents.length === 1, 'agente personalizzato aggiunto');
  const ho = await ce.runHandoff(
    [{ department: 'research', prompt: 'Trova trend' }, { department: 'youtube', prompt: 'Scrivi script' }],
    async req => ({ ok: true, task: { output: `OK:${req.department}:${req.prompt.slice(0, 20)}` } }),
  );
  check(ho.ok && ho.results.length === 2 && ho.finalOutput.includes('youtube'), 'handoff tra reparti eseguito');

  const se = await import('./studio-ext.js');
  check(se.saveCharacterPreset(tmp, { name: 'Mascotte', style: '3D', characters: [{ name: 'Bot' }] }).ok, 'preset personaggi salvato');
  const ba = se.enqueueBatch(tmp, ['Idea 1', 'Idea 2']);
  check(ba.ok && ba.added.length === 2 && se.popNextBatch(tmp)?.prompt === 'Idea 1', 'coda batch video FIFO');
  check(se.buildThumbnailIdeas('AI locale').length === 3, '3 varianti miniature generate');

  // 7. Smart Home (#75), Git (#78), Finance (#80), Wake-on-LAN (#85)
  const sh = await import('./smarthome.js');
  check(sh.saveSmartHome(tmp, { url: 'http://ha.local:8123', token: 'tok123' }).ok, 'Smart Home configurato');
  const shCall = await sh.callSmartHome(tmp, { domain: 'light', service: 'turn_off', entity_id: 'light.stanza' }, async () => ({ ok: true, status: 200 }));
  check(shCall.ok && shCall.service === 'turn_off', 'chiamata Home Assistant riuscita');

  const git = await import('./git-tools.js');
  const gs = await git.gitSummary(process.cwd(), { limit: 3 });
  check(gs.ok && gs.branch && gs.commits.length >= 1, 'assistente Git legge la repository corrente');

  const fin = await import('./finance.js');
  fin.setMonthlyBudget(tmp, 100);
  fin.addExpense(tmp, { amount: 45.5, category: 'spesa', note: 'supermercato' });
  const f2 = fin.addExpense(tmp, { amount: 70, category: 'bollette', note: 'luce' });
  check(f2.ok && f2.expenses === 115.5 && f2.overBudget === true && f2.byCategory.spesa === 45.5, 'budget tracker calcola categorie e sforamento');

  const wol = await import('./wol.js');
  const pkt = wol.buildMagicPacket('AA:BB:CC:DD:EE:FF');
  check(pkt && pkt.length === 102 && pkt[0] === 0xff && pkt[6] === 0xaa && wol.buildMagicPacket('invalido') === null, 'Wake-on-LAN Magic Packet 102 byte valido');

  // 8. Audit Log SHA-256 (#96), Ripristino selettivo (#97), Permessi granulari guest (#86)
  const audit = await import('./audit.js');
  audit.appendAudit(tmp, { actor: 'owner', action: 'tool.open_app', target: 'Spotify', ok: true });
  audit.appendAudit(tmp, { actor: 'guest:Marco', action: 'tool.run_command', target: 'dir', ok: false, detail: 'blocked' });
  check(audit.verifyAuditChain(tmp).intact === true && audit.verifyAuditChain(tmp).entries === 2, 'catena Audit SHA-256 integra');
  check(audit.queryAudit(tmp, { onlyErrors: true }).length === 1, 'filtro errori Audit Log');
  // Simula manomissione di una riga: la verifica deve rilevarla!
  const auditFile = path.join(tmp, 'audit.jsonl');
  fs.writeFileSync(auditFile, fs.readFileSync(auditFile, 'utf8').replace('Spotify', 'Manomesso'), 'utf8');
  check(audit.verifyAuditChain(tmp).intact === false, 'verifica Audit rileva manomissione');

  const backup = await import('./backup.js');
  const bkMem = path.join(tmp, 'bkmem');
  fs.mkdirSync(bkMem, { recursive: true });
  fs.writeFileSync(path.join(bkMem, 'a.json'), '{"v":"origA"}');
  fs.writeFileSync(path.join(bkMem, 'b.json'), '{"v":"origB"}');
  const bk = backup.backupMemory(bkMem, { force: true });
  check(backup.listBackupFiles(bkMem, bk.day).includes('a.json'), 'elenco file nel backup cifrato');
  fs.writeFileSync(path.join(bkMem, 'a.json'), '{"v":"modA"}');
  fs.writeFileSync(path.join(bkMem, 'b.json'), '{"v":"modB"}');
  const sel = backup.restoreBackupFile(bkMem, bk.day, 'a.json');
  check(sel.ok && fs.readFileSync(path.join(bkMem, 'a.json'), 'utf8').includes('origA') && fs.readFileSync(path.join(bkMem, 'b.json'), 'utf8').includes('modB'), 'ripristino selettivo ripristina solo il file scelto');

  const profiles = await import('./profiles.js');
  const gDev = { role: 'guest', permissions: { studio: false, company: true, shell: false } };
  check(!profiles.guestCanUse(gDev, 'studio') && profiles.guestCanUse(gDev, 'company') && !profiles.guestCanUse(gDev, 'shell'), 'permessi granulari per profilo amico');
} finally {
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}

if (!process.exitCode) console.log(`ok: ${passed} controlli superati`);
