// Suite test per i moduli JARVIS & Vita Quotidiana (101-130).
// Esegui con: node lib/jarvis-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-jarvis-'));
let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

try {
  // 1. Tutor & Flashcard (#109)
  const tutor = await import('./tutor.js');
  const c1 = tutor.addCard(tmp, { front: 'Cos\'e FTS5?', back: 'Motore di ricerca full-text integrato in SQLite', topic: 'db' });
  check(c1.ok && tutor.dueCards(tmp, { topic: 'db' }).length === 1, 'flashcard aggiunta e subito da ripassare');
  const rev = tutor.reviewCard(tmp, c1.card.id, { correct: true });
  check(rev.ok && rev.card.box === 2 && rev.nextDays === 3, 'ripasso corretto avanza la box Leitner');
  check(tutor.dueCards(tmp, { topic: 'db' }).length === 0, 'flashcard ripassata non piu scaduta');
  check(tutor.removeCard(tmp, c1.card.id).ok, 'flashcard rimossa');

  // 2. Code Reviewer (#110)
  const cr = await import('./code-review.js');
  const badDiff = [
    '+++ b/app.js',
    '+const api_key = "sk-1234567890abcdef12345678";',
    '+eval(userInput);',
  ].join('\n');
  const rBad = cr.reviewDiffText(badDiff);
  check(rBad.ok && !rBad.safeToCommit && rBad.findings.length >= 2, 'code review rileva segreti hardcoded ed eval');
  const rGood = cr.reviewDiffText('+++ b/ok.js\n+const x = 1 + 2;\n');
  check(rGood.ok && rGood.safeToCommit && rGood.score === 100, 'code review promuove codice pulito');

  // 3. Auto Jump-Cut (#114)
  const jc = await import('./jumpcut.js');
  const silences = jc.parseSilences('[silencedetect] silence_start: 2.0\n[silencedetect] silence_end: 4.0\n');
  check(silences.length === 1 && silences[0].start === 2 && silences[0].end === 4, 'parsing silencedetect corretto');
  const keep = jc.computeKeepSegments(silences, 10, 0.1);
  check(keep.length === 2 && keep[0].start === 0 && keep[0].end === 2.1 && keep[1].start === 3.9 && keep[1].end === 10, 'segmenti parlati calcolati correttamente');

  // 4. Banca Idee & Simulatore (#116, #118)
  const ct = await import('./creator-tools.js');
  const id1 = ct.addIdea(tmp, { title: 'Come ho costruito JARVIS in casa', hook: 'Guarda cosa fa in 3 secondi!', score: 9, tags: ['ai', 'shorts'] });
  check(id1.ok && ct.listIdeas(tmp).length === 1, 'idea salvata nella Banca delle Idee');
  const sim = await ct.simulateViewers({ title: 'Come ho costruito JARVIS', hook: 'Guarda qui!' });
  check(sim.ok && sim.feedback.length === 3, 'simulatore genera 3 prospettive');
  check(ct.removeIdea(tmp, id1.idea.id).ok, 'idea rimossa');

  // 5. Vita Quotidiana (#121, #122, #124)
  const life = await import('./life.js');
  const s1 = life.addSubscription(tmp, { name: 'Spotify', price: 10.99, cycle: 'monthly', renewDay: new Date().getDate() });
  check(s1.ok && s1.monthlyTotal === 10.99 && s1.upcoming.length === 1, 'abbonamento e avviso rinnovo imminente');
  const sh1 = life.addShoppingItem(tmp, { item: 'Latte parzialmente scremato', qty: '2L' });
  const sh2 = life.addShoppingItem(tmp, { item: 'Mele verdi' });
  check(sh1.ok && sh1.entry.aisle === 'Latticini & Uova' && sh2.entry.aisle === 'Frutta & Verdura', 'lista spesa classifica corsie automaticamente');
  check(life.toggleShoppingItem(tmp, sh1.entry.id).ok && life.clearDoneShopping(tmp).shopping.length === 1, 'spunta e pulizia lista spesa');
  const h1 = life.addHabit(tmp, { name: 'Palestra' });
  check(h1.ok, 'abitudine creata');
  const hc1 = life.checkHabit(tmp, 'Palestra', '2026-12-29');
  const hc2 = life.checkHabit(tmp, 'Palestra', '2026-12-30');
  check(hc1.ok && hc2.ok && hc2.streak === 2, 'habit tracker calcola streak consecutivi');

  // 6. Protocolli Emergenza (#125)
  const protos = await import('./protocols.js');
  let gamingSet = false;
  const pr = await protos.runProtocol('privacy', { setGaming: v => { gamingSet = v; }, setVolume: async () => {} });
  check(pr.ok && gamingSet === true && pr.actions.length >= 2, 'Protocollo Privacy eseguito');
  check(!(await protos.runProtocol('inesistente', {})).ok, 'protocollo sconosciuto rifiutato');

  // 7. Dream Mode (#129) & Storia ULTRON (#130)
  const dream = await import('./dream.js');
  const drDir = path.join(tmp, 'dream');
  fs.mkdirSync(drDir, { recursive: true });
  const ownerSt = { mem: { facts: [{ id: 1, text: 'Mi piace la pizza', time: 1 }, { id: 2, text: 'mi piace la pizza!', time: 2 }] }, journal: [], log: [] };
  const dr = await dream.runDreamCycle({ memDir: drDir, ownerState: ownerSt });
  check(dr.ok && dr.auditIntact === true && ownerSt.mem.facts.length === 1 && dream.lastDreamReport(drDir)?.ok === true, 'Dream Mode deduplica, fa backup e verifica audit');

  const stMod = await import('./stats-story.js');
  const story = stMod.buildUltronStory({ memDir: drDir, ownerState: { log: new Array(60).fill({ t: Date.now() }), mem: { facts: new Array(12).fill({}) }, journal: [] }, companySnap: { totals: { tasks: 8 } }, studioSnap: { history: [{}] }, automationsCount: 2, pluginsCount: 1, habitsCount: 1 });
  check(story.ok && story.level >= 2 && story.badges.length >= 5, 'Storia ULTRON calcola livello, XP e medaglie');

  // 8. Isolamento guest su /api/jarvis/*
  const profiles = await import('./profiles.js');
  check(profiles.guestApiBlocked('/api/jarvis/dream', 'POST') && profiles.guestToolBlocked('run_protocol', {}), 'route e tool JARVIS bloccati per gli ospiti');
} finally {
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}

if (!process.exitCode) console.log(`ok: ${passed} controlli superati`);
