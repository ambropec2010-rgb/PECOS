// Test dell'azienda di agenti: 40 agenti, compiti, approvazioni, pagina del mattino.
// Esegui con: node company/test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-company-'));
process.env.ULTRON_SKILLS_DIR = tmp;

const company = await import('./index.js');
const { DEPARTMENTS, AGENTS } = await import('./agents.js');

let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

// --- Struttura ---
check(DEPARTMENTS.length >= 4, `reparti: ${DEPARTMENTS.length}`);
check(AGENTS.length === DEPARTMENTS.reduce((n, d) => n + d.agents.length, 0) && AGENTS.length >= 40, `agenti: ${AGENTS.length}`);
check(DEPARTMENTS.every(d => d.agents.length >= 6), 'ogni reparto ha almeno 6 agenti');
check(new Set(AGENTS.map(a => a.key)).size === AGENTS.length, 'chiavi agente uniche');
check(company.LIMITS && company.LIMITS.taskMs > 0 && company.LIMITS.maxTasksPerDay > 0, 'limiti per compito definiti');
check(AGENTS.filter(a => a.approval).length >= 3, 'almeno 3 agenti chiedono sempre l OK');
check(AGENTS.some(a => a.key === 'pubblicazione' && a.approval) && AGENTS.some(a => a.key === 'rimborsi' && a.approval), 'pubblicazione e rimborsi con approvazione');
check(AGENTS.every(a => a.role && a.label && Array.isArray(a.skills)), 'ogni agente ha ruolo, nome e skill');

// --- Assegna un compito normale ---
const fakeModel = async (system, user) => ({ ok: true, text: `Bozza per: ${user}` });
const r1 = await company.assign({ agent: 'scrittore', prompt: 'Scrivi un post di lancio' }, fakeModel);
check(r1.ok && r1.task.status === 'done' && /Bozza per/.test(r1.task.output), `compito normale: ${r1.task && r1.task.status}`);
check(company.decide('nope', true).ok === false, 'approvazione inesistente rifiutata');

// --- Agente con approvazione ---
const r2 = await company.assign({ agent: 'pubblicazione', prompt: 'Prepara il post di domani' }, fakeModel);
check(r2.ok && r2.task.status === 'waiting_approval', `compito esterno in attesa: ${r2.task && r2.task.status}`);
let snap = company.snapshot();
check(snap.totals.agents === AGENTS.length && snap.totals.departments === DEPARTMENTS.length, 'snapshot totals');
check(Array.isArray(snap.activity) && snap.activity.length > 0, 'registro attivita presente');
check(snap.approvals.length === 1 && /pubblicazione/i.test(snap.approvals[0].label), `approvazione presente: ${JSON.stringify(snap.approvals.map(a => a.label))}`);
check(snap.blockers.some(b => /aspettano il tuo OK/.test(b)), 'blocco: richieste in attesa');
check(snap.services.some(s => s.key === 'google' && s.connected === false), 'servizi da collegare');
const pub = snap.departments.find(d => d.key === 'marketing').agents.find(a => a.key === 'pubblicazione');
check(pub && pub.approval && pub.service === 'meta' && pub.serviceConnected === false, 'agente pubblicazione: servizio da collegare');

// Rifiuto: il compito passa a denied
const deny = company.decide(snap.approvals[0].id, false);
check(deny.ok && deny.approval.status === 'denied', 'rifiuto');
snap = company.snapshot();
check(snap.approvals.length === 0, 'nessuna richiesta in attesa dopo il rifiuto');

// Approvazione
const r3 = await company.assign({ agent: 'rimborsi', prompt: 'Rimborso a un cliente' }, fakeModel);
snap = company.snapshot();
const apprId = snap.approvals[0] && snap.approvals[0].id;
const appr = company.decide(apprId, true);
check(appr.ok && appr.approval.status === 'approved', 'approvazione concessa');
check(company.snapshot().tasks.find(t => t.id === r3.task.id).status === 'approved', 'compito approvato');
check(!company.decide(apprId, true).ok, 'non si puo approvare due volte');

// --- Lavoro approvato eseguito davvero (agente senza strumenti: messaggio finale pronto) ---
const rExec = await company.assign({ agent: 'pubblicazione', prompt: 'Pubblica il post di domani' }, fakeModel);
const apExec = company.snapshot().approvals[0];
check(company.decide(apExec.id, true).ok, 'seconda approvazione');
const ex = await company.runApproved(apExec.taskId, fakeModel);
const tExec = company.snapshot().tasks.find(t => t.id === apExec.taskId);
check(ex.ok && tExec.status === 'ready' && /Bozza per/.test(tExec.finalOutput || ''), `lavoro approvato eseguito: ${tExec.status}`);
check(company.snapshot().activity.some(a => a.action === 'execute_end' && a.taskId === apExec.taskId), 'esecuzione nel registro attivita');
check((await company.runApproved(apExec.taskId, fakeModel)).ok === false, 'esecuzione rifiutata se non approvato');

// --- Pagina del mattino ---
check(company.needsMorning() === true, 'pagina del mattino da generare');
const m = await company.buildMorning(fakeModel);
check(m.date && /Bozza|compiti/.test(m.yesterday), `pagina del mattino generata: ${m.yesterday}`);
check(m.agentsDone.length >= 2, `agenti nella pagina: ${m.agentsDone.length}`);
check(company.needsMorning() === false, 'pagina gia fatta oggi');
snap = company.snapshot();
check(snap.morning && snap.morning.date === m.date, 'istantanea con pagina del mattino');
check(snap.handoff.length === 3, 'passaggio alle persone');

// --- Obiettivi ---
company.setGoal({ goal: 'Aprire lo shop online', strategy: 'Prima Instagram, poi email', priority: 'Preparare 5 post' });
snap = company.snapshot();
check(snap.brain.goals.includes('Aprire lo shop online') && snap.brain.strategy.includes('Instagram') && snap.brain.priorities.length === 1, 'obiettivi, strategia e priorita');
check(!snap.blockers.some(b => /Nessun obiettivo/.test(b)), 'nessun blocco obiettivi');

// --- Registro azioni ---
check(fs.existsSync(path.join(tmp, 'actions.jsonl')), 'registro azioni scritto');
check(fs.existsSync(path.join(tmp, 'company.json')), 'stato azienda salvato');

try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(`ok: ${passed} controlli superati${process.exitCode ? ' (con errori)' : ''}`);
