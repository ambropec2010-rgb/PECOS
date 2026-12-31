// Test delle nuove funzionalita': SQLite FTS5, Automazioni Trigger->Azione,
// Native Tool Calling schemas e Storyboard modificabile Studio Video AI.
// Esegui con: node lib/features-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-feat-'));
let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

try {
  // --- 1. SQLite locale + FTS5 ---
  const { UltronDb, sqliteAvailable } = await import('./db.js');
  const dbDir = path.join(tmp, 'db');
  const db = new UltronDb(dbDir);
  if (sqliteAvailable()) {
    check(db.enabled === true, 'SQLite attivato su Node con node:sqlite');
    db.seedFromLegacy({
      log: [
        { t: 1000, role: 'user', text: 'Vorrei pianificare una vacanza in Giappone a maggio' },
        { t: 2000, role: 'assistant', text: 'Perfetto, Kyoto e Tokyo sono splendide in primavera.' },
      ],
      facts: [{ id: 1, text: 'Preferisco il tema scuro', time: 1000 }],
      journal: [{ t: 2500, from: 1000, to: 2000, summary: 'Discussione viaggio Giappone' }],
    });
    db.addMessage({ t: 3000, role: 'user', text: 'Ricordami la fattura del commercialista' });
    const hits1 = db.searchMessages('Giappone', { beforeT: 2500, limit: 5 });
    check(hits1.length === 1 && hits1[0].t === 1000, 'ricerca FTS5 trova messaggio storico');
    const hits2 = db.searchMessages('commercialista', { beforeT: 2500, limit: 5 });
    check(hits2.length === 0, 'filtro beforeT esclude messaggi gia nel contesto recente');
    const hits3 = db.searchMessages('commercialista', { beforeT: Infinity, limit: 5 });
    check(hits3.length === 1 && hits3[0].t === 3000, 'ricerca FTS5 trova nuovo messaggio');
    db.syncFacts([{ id: 1, text: 'Tema scuro', time: 1000 }, { id: 2, text: 'Usa Whisper', time: 2000 }]);
    const st = db.stats();
    check(st.messages === 3 && st.facts === 2 && st.journal === 1, 'conteggi SQLite corretti');
    db.close();
  } else {
    check(db.enabled === false, 'fallback no-op pulito su Node senza node:sqlite');
  }

  // --- 2. Motore Automazioni Trigger -> Azione ---
  const auto = await import('./automations.js');
  const autoDir = path.join(tmp, 'auto');
  fs.mkdirSync(autoDir, { recursive: true });

  check(!auto.addRule(autoDir, { name: '' }).ok, 'automazione senza nome rifiutata');
  check(!auto.addRule(autoDir, { name: 'Bad', trigger: { type: 'daily', time: '99:99' }, action: { type: 'notify', message: 'x' } }).ok, 'orario daily non valido rifiutato');

  const rDaily = auto.addRule(autoDir, {
    name: 'Mattino',
    trigger: { type: 'daily', time: '08:00' },
    action: { type: 'notify', message: 'Buongiorno!' },
  });
  check(rDaily.ok && rDaily.rules.length === 1, 'automazione daily salvata');

  const rCpu = auto.addRule(autoDir, {
    name: 'Allarme CPU',
    trigger: { type: 'cpu_high', threshold: 80 },
    action: { type: 'notify', message: 'CPU alta', urgent: true },
  });
  const rGmail = auto.addRule(autoDir, {
    name: 'Fatture Gmail',
    trigger: { type: 'gmail', query: 'fattura' },
    action: { type: 'company_task', department: 'finance', prompt: 'Controlla la fattura' },
  });
  check(rCpu.ok && rGmail.ok, 'automazioni cpu_high e gmail salvate');

  const notified = [];
  const assigned = [];
  const handlers = {
    notify: async (msg, meta) => notified.push({ msg, urgent: meta.urgent }),
    companyTask: async req => { assigned.push(req); return { ok: true, output: 'Fattura analizzata' }; },
    gmailCheck: async (_q, lastId) => (lastId === 'm1' ? null : { id: 'm1', from: 'billing@example.com', subject: 'Fattura #42' }),
  };

  // Simula le 09:00 con CPU 90% e 1 nuova email Gmail
  const nineAm = new Date();
  nineAm.setHours(9, 0, 0, 0);
  const tick1 = await auto.tickAutomations(autoDir, handlers, { now: nineAm.getTime(), cpuPct: 90 });
  check(tick1.fired.length === 3, 'tick esegue daily + cpu_high + gmail');
  check(notified.length === 2 && assigned.length === 1 && /Fattura #42/.test(assigned[0].prompt), 'azioni eseguite con contesto reale');

  // Secondo tick subito dopo: nessuna deve riscattare (daily gia fatto oggi, cpu in cooldown, gmail stesso id)
  const tick2 = await auto.tickAutomations(autoDir, handlers, { now: nineAm.getTime() + 5000, cpuPct: 95 });
  check(tick2.fired.length === 0, 'cooldown e deduplicazione impediscono doppioni');

  // Avvio manuale + pausa + rimozione
  const manual = await auto.runRuleNow(autoDir, rDaily.rule.id, handlers, 'test');
  check(manual.ok && manual.rule.runs === 2, 'esecuzione manuale aggiorna contatore');
  check(auto.toggleRule(autoDir, rCpu.rule.id, false).ok, 'pausa automazione');
  check(auto.removeRule(autoDir, rCpu.rule.id).ok && auto.listRules(autoDir).rules.length === 2, 'rimozione automazione');

  // --- 3. Native Tool Calling schemas ---
  const schemas = await import('./tool-schemas.js');
  const ownerDefs = schemas.selectToolDefs({ guest: false, googleConnected: true, hasMcp: true });
  const guestDefs = schemas.selectToolDefs({ guest: true, googleConnected: true, hasMcp: true });
  check(ownerDefs.some(t => t.name === 'gmail_list') && ownerDefs.some(t => t.name === 'mcp_call'), 'proprietario riceve tool Google e MCP');
  check(!guestDefs.some(t => t.name === 'run_command') && !guestDefs.some(t => t.name === 'gmail_list') && !guestDefs.some(t => t.name === 'mcp_call'), 'ospite non riceve tool shell, Google o MCP');
  const ol = schemas.toOllamaTools(ownerDefs);
  const gm = schemas.toGeminiTools(ownerDefs);
  check(ol.length === ownerDefs.length && ol[0].type === 'function' && ol[0].function.name, 'conversione schema Ollama valida');
  check(Array.isArray(gm) && gm[0].functionDeclarations.length === ownerDefs.length, 'conversione schema Gemini valida');
  check(schemas.toolCallToActionTag('world_show', { place: 'Roma' }).includes('"tool":"world_show"'), 'toolCallToActionTag compatibile con StreamParser');

  // --- 4. Studio Video AI: normalizzazione copione modificato ---
  const studio = await import('../studio.js');
  const norm = studio.normalizeDraftStory({
    title: 'Avventura su Marte',
    style: '3D cartoon',
    characters: [{ name: 'Eva', gender: 'female', kind: 'robot' }, { name: 'Leo', gender: 'male', kind: 'human' }],
    scenes: [
      { speaker: 'Eva', line: 'Guarda quel cratere enorme!', action: 'point', background: 'Mars surface' },
      { speaker: 'Leo', line: 'Saltiamo subito dentro!', action: 'jump', background: 'Mars crater' },
    ],
  }, 'avventura su marte', 'it');
  check(norm.title === 'Avventura su Marte' && norm.scenes.length === 2 && norm.scenes[0].speaker === 'Eva' && norm.scenes[1].action === 'jump', 'copione modificato normalizzato correttamente');

  // --- 5. Profili: nuovi endpoint e tool riservati al proprietario ---
  const profiles = await import('./profiles.js');
  check(
    profiles.guestApiBlocked('/api/automations', 'GET')
    && profiles.guestApiBlocked('/api/doctor', 'GET')
    && profiles.guestApiBlocked('/api/plugins', 'GET')
    && profiles.guestApiBlocked('/api/sysmon', 'GET')
    && profiles.guestToolBlocked('plugin_call', {}),
    'endpoint e tool Ondata 1 riservati al proprietario',
  );

  // --- 6. Persona Switcher (#28) ---
  const personas = await import('./personas.js');
  check(personas.PERSONAS.length >= 6 && personas.getPersona('dev').id === 'dev' && personas.personaPrompt('dev').length > 20, 'persona switcher pronto');
  check(personas.getPersona('inesistente').id === 'default' && personas.personaPrompt('default') === '', 'fallback persona default');

  // --- 7. File Watcher trigger nelle Automazioni (#73) ---
  const watchDir = path.join(tmp, 'watch');
  fs.mkdirSync(watchDir, { recursive: true });
  fs.writeFileSync(path.join(watchDir, 'vecchio.txt'), 'old');
  const fwRule = auto.addRule(autoDir, {
    name: 'Osserva cartella',
    trigger: { type: 'file_watch', dir: watchDir, pattern: '.txt' },
    action: { type: 'notify', message: 'Arrivato file' },
  });
  check(fwRule.ok, 'automazione file_watch creata');
  const fwNotes = [];
  const fwHandlers = { notify: async msg => fwNotes.push(msg) };
  // Primo tick: memorizza stato iniziale senza falsi allarmi
  await auto.tickAutomations(autoDir, fwHandlers, { now: Date.now() });
  check(fwNotes.length === 0, 'file_watch non scatta su file preesistenti');
  // Nuovo file aggiunto con mtime futuro
  const newFile = path.join(watchDir, 'nuovo.txt');
  fs.writeFileSync(newFile, 'ciao');
  const future = new Date(Date.now() + 5000);
  fs.utimesSync(newFile, future, future);
  await auto.tickAutomations(autoDir, fwHandlers, { now: Date.now() + 6000 });
  check(fwNotes.length === 1 && /nuovo\.txt/.test(fwNotes[0]), 'file_watch rileva nuovo file aggiunto');

  // --- 8. Plugin esterni (#99) ---
  const plugins = await import('./plugins.js');
  const pStatus = await plugins.loadPlugins(path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'plugins'));
  check(pStatus.count >= 1 && pStatus.totalTools >= 2, 'plugin di esempio caricato da plugins/');
  const pwRes = await plugins.runPluginTool('utilita', 'genera_password', { length: 20 });
  check(pwRes.ok && pwRes.password.length === 20, 'tool plugin eseguito correttamente');
  check(plugins.promptFor().includes('utilita/genera_password'), 'promptFor plugin generato');

  // --- 9. Self-Doctor (#100) + Monitoraggio Hardware (#46) ---
  const doctor = await import('./doctor.js');
  const docMem = path.join(tmp, 'docmem');
  fs.mkdirSync(docMem, { recursive: true });
  fs.writeFileSync(path.join(docMem, 'memory.json'), '{"facts":[]}');
  fs.writeFileSync(path.join(docMem, 'stale.tmp'), 'tmp');
  const rep = doctor.autoRepair({ memDir: docMem });
  check(rep.ok && !fs.existsSync(path.join(docMem, 'stale.tmp')), 'Self-Doctor rimuove file .tmp e crea backup');
  const diag = await doctor.runDoctor({ memDir: docMem, ollamaUrl: 'http://127.0.0.1:1', model: 'x', pluginsCount: pStatus.count });
  check(diag.ok && typeof diag.score === 'number' && diag.checks.some(c => c.key === 'json_integrity' && c.ok), 'Self-Doctor produce punteggio e controlli');

  const sysmon = await import('./sysmon.js');
  const hw = await sysmon.hardwareSnapshot({ force: true });
  check(hw.ram && hw.ram.totalGB > 0 && hw.cores >= 1, 'monitoraggio hardware legge RAM e core');
} finally {
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}

if (!process.exitCode) console.log(`ok: ${passed} controlli superati`);
