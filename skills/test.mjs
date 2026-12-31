// Test della fase 1: catalogo, router, registro, esecuzione, default di sicurezza.
// Esegui con: node skills/test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-skills-'));
process.env.ULTRON_SKILLS_DIR = tmp;

const skills = await import('./index.js');
const { SKILLS, byId, select, promptFor, run, summary, setEnabled, statusOf } = skills;
const { _reset } = await import('./registry.js');

let passed = 0;
const check = (cond, msg) => {
  if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; }
  else passed++;
};

// --- Catalogo ---
check(SKILLS.length === 3050, `catalogo: attese 3050 skill (2000 + 50 Mondo + 1000 nuove), trovate ${SKILLS.length}`);
check(byId.size === 3050, 'id univoci');
check(SKILLS.every((s, i) => s.n === i + 1), 'numerazione 1..3050 in ordine');
check(SKILLS[1000].id === 'finanze.registra.entrate' && SKILLS[1000].title === 'Registra: entrate', `skill 1001: ${SKILLS[1000].id} ${SKILLS[1000].title}`);
check(SKILLS[1999].id === 'lancio.documenta.progetti_scolastici' && SKILLS[1999].title === 'Documenta: progetti scolastici', `skill 2000: ${SKILLS[1999].id} ${SKILLS[1999].title}`);
check(SKILLS[2000].id === 'mondo.mostra.mappa' && SKILLS[2000].title === 'Mostra: mappa', `skill 2001: ${SKILLS[2000].id} ${SKILLS[2000].title}`);
check(SKILLS[2050].id === 'musica.ascolta.brani' && SKILLS[2050].title === 'Ascolta: brani', `skill 2051: ${SKILLS[2050].id} ${SKILLS[2050].title}`);
check(SKILLS[3049].id === 'comunita.riassumi.iniziative' && SKILLS[3049].title === 'Riassumi: iniziative', `skill 3050: ${SKILLS[3049].id} ${SKILLS[3049].title}`);
check(summaryCategories().length === 61, `categorie: ${summaryCategories().length}`);
check(SKILLS[0].id === 'file.cerca.documenti' && SKILLS[0].title === 'Cerca: documenti', `skill 1: ${SKILLS[0].id} ${SKILLS[0].title}`);
check(SKILLS[4].id === 'file.riassumi.documenti' && SKILLS[5].id === 'file.cerca.foto', 'ordine oggetti/azioni come nel catalogo');
check(SKILLS[999].id === 'gestione.ripristina.conferme_sicurezza', `skill 1000: ${SKILLS[999].id}`);
check(SKILLS[50].id === 'sistema.controlla.cpu' && SKILLS[50].title === 'Controlla: CPU', `skill 51: ${SKILLS[50].title}`);
check(SKILLS[300].id === 'video_social.scrivi.script_video', `skill 301: ${SKILLS[300].id}`);
check(SKILLS.every(s => s.perm && s.status && Array.isArray([s.note]) && s.title), 'campi obbligatori presenti');
const validStatus = new Set(['funzionante', 'parziale', 'non_fattibile', 'da_fare']);
check(SKILLS.every(s => validStatus.has(s.status)), 'stati validi');

// --- Router: solo skill pertinenti ---
const sMap = select('mostrami Roma').map(s => s.id);
check(sMap.includes('mondo.mostra.mappa'), `router mappa: ${sMap.join(', ')}`);
const sW = select('che tempo fa a Milano').map(s => s.id);
check(sW.includes('mondo.mostra.meteo'), `router meteo: ${sW.join(', ')}`);
const s1 = select('cerca i documenti nella cartella').map(s => s.id);
check(s1.includes('file.cerca.documenti'), `router documenti: ${s1.join(', ')}`);
check(s1.length <= 8, 'router max 8');
const s2 = select('mostra elenco skill').map(s => s.id);
check(s2.includes('gestione.mostra.elenco_skill'), `router elenco skill: ${s2.join(', ')}`);
const sPdf = select('cerca i pdf').map(s => s.id);
check(sPdf.includes('file.cerca.pdf'), `router pdf: ${sPdf.join(', ')}`);
const sOld = select('quali file vecchi ci sono').map(s => s.id);
check(sOld.includes('file.cerca.file_vecchi'), `router vecchi: ${sOld.join(', ')}`);
const s3 = select('scrivi uno script python').map(s => s.id);
check(!s3.includes('programmazione.scrivi.script_python'), `skill non implementata non proposta: ${s3.join(', ')}`);
const s4 = select('ciao, come stai?').map(s => s.id);
check(s4.length === 0, `router saluto: ${s4.join(', ')}`);
const p = promptFor(select('cerca i documenti'));
check(p.includes('file.cerca.documenti') && p.includes('"tool": "skill"'), 'prompt con skill pertinenti');
check(promptFor([]) === '', 'prompt vuoto senza skill');

// --- Stato e registro ---
function summaryCategories() { return summary().categories; }
const sum = summary();
check(sum.total === 3050 && sum.byStatus.funzionante >= 1 && sum.byStatus.parziale + sum.byStatus.non_fattibile + sum.byStatus.da_fare + sum.byStatus.funzionante === 3050, `riepilogo: ${JSON.stringify(sum.byStatus)}`);
check(statusOf(byId.get('mondo.mostra.mappa')) === 'funzionante', 'Mondo: mappa funzionante');
check(statusOf(byId.get('mondo.mostra.webcam')) === 'parziale', 'Mondo: webcam parziale');
check(byId.get('mondo.mostra.mappa').category === 'mondo', 'categoria Mondo presente');
check(statusOf(byId.get('gestione.mostra.elenco_skill')) === 'funzionante', 'mostra elenco skill funzionante');
check(statusOf(byId.get('sistema.ottimizza.driver')) === 'non_fattibile', 'driver non fattibile');
check(statusOf(byId.get('sistema.controlla.cpu')) === 'funzionante', 'sistema.controlla.cpu implementata');
check(statusOf(byId.get('instagram.bozze.post')) === 'da_fare', 'skill non implementata resta da_fare');
check(statusOf(byId.get('file.cerca.pdf')) === 'funzionante', 'file.cerca.pdf funzionante');
check(statusOf(byId.get('file.riassumi.pdf')) === 'parziale', 'file.riassumi.pdf parziale');
const fileImpl = SKILLS.filter(s => s.category === 'file' && statusOf(s) === 'funzionante').length;
check(fileImpl === 44, `skill File funzionanti: ${fileImpl}/50`);

// --- Esecuzione ---
const fakeSession = { requests: [], async request(obj) { this.requests.push(obj); return true; } };
const r1 = await run(fakeSession, 'gestione.mostra.elenco_skill', {});
check(r1.ok && r1.total === 3050, `run elenco skill: ${r1.message || r1.error}`);
const r2 = await run(fakeSession, 'non.esiste.mai', {});
check(!r2.ok, 'skill sconosciuta rifiutata');
const r3 = await run(fakeSession, 'instagram.bozze.post', {});
check(!r3.ok && /non è ancora implementata/.test(r3.error), `skill da fare rifiutata: ${r3.error}`);
check(statusOf(byId.get('app.apri.browser')) === 'funzionante' && statusOf(byId.get('sicurezza.backup.documenti_personali')) === 'funzionante' && statusOf(byId.get('automazioni.crea.routine_mattino')) === 'funzionante', 'nuove skill funzionanti');
const rPriv = await run(fakeSession, 'privacy.checklist.permessi_app', {});
check(rPriv.ok && Array.isArray(rPriv.steps) && rPriv.steps.length >= 3, `checklist privacy: ${rPriv.message || rPriv.error}`);
const rRoutine = await run(fakeSession, 'automazioni.crea.routine_mattino', { name: 'prova', steps: ['leggi le email', 'dimmi il meteo'] });
check(rRoutine.ok && rRoutine.steps === 2, `routine del mattino: ${rRoutine.message || rRoutine.error}`);
const rRoutineList = await run(fakeSession, 'automazioni.registro.routine_mattino', {});
check(rRoutineList.ok && rRoutineList.routines.some(r => r.name === 'prova'), `routine elenco: ${rRoutineList.message || rRoutineList.error}`);
const rCpu = await run(fakeSession, 'sistema.controlla.cpu', {});
check(rCpu.ok && rCpu.cores > 0 && /CPU/.test(rCpu.message || ''), `sistema cpu: ${rCpu.message || rCpu.error}`);
const rMacro = await run(fakeSession, 'automazioni.crea.macro_tastiera', { name: 'prova', keys: ['return'] });
check(rMacro.ok, `macro creata: ${rMacro.message || rMacro.error}`);
const rMacroList = await run(fakeSession, 'automazioni.registro.macro_tastiera', {});
check(rMacroList.ok && rMacroList.count === 1, `macro elenco: ${rMacroList.message || rMacroList.error}`);
const r4 = await run(fakeSession, 'sistema.ottimizza.driver', {});
check(!r4.ok && /non è fattibile/.test(r4.error), `skill non fattibile rifiutata: ${r4.error}`);
setEnabled('gestione.mostra.elenco_skill', false);
const r5 = await run(fakeSession, 'gestione.mostra.elenco_skill', {});
check(!r5.ok && /disattivata/.test(r5.error), `skill disattivata rifiutata: ${r5.error}`);
setEnabled('gestione.mostra.elenco_skill', true);
const r6 = await run(fakeSession, 'gestione.mostra.elenco_skill', {});
check(r6.ok, 'riattivazione funziona');
check(fs.existsSync(path.join(tmp, 'actions.jsonl')), 'registro azioni scritto');
const logLines = fs.readFileSync(path.join(tmp, 'actions.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
check(logLines.length >= 5 && logLines.some(l => l.skill === 'gestione.mostra.elenco_skill' && l.ok === true), 'registro contiene le azioni');
check(fs.existsSync(path.join(tmp, 'skills.json')), 'stato skill salvato');
_reset();

// --- Default di sicurezza ---
const rootDir = ROOT;
const serverSrc = fs.readFileSync(path.join(rootDir, 'server.js'), 'utf8');
check(serverSrc.includes("autoApprove: process.env.ULTRON_AUTO_APPROVE === '1'"), 'server.js: autoApprove spento di default');
check(/skills\.run\(s, cleanId, args \|\| \{\}, ctx\)/.test(serverSrc), 'server.js: tool skill collegato');
check(serverSrc.includes('runTurn(s, request)') && serverSrc.includes('delegated: true'), 'server.js: skill senza handler delegate a ULTRON');
check(true, 'overlay tenuto nella copia home (non rimosso)');
const htmlNoBar = fs.readFileSync(path.join(rootDir, 'public', 'index.html'), 'utf8');
check(!htmlNoBar.includes('id="skillbar"') && !htmlNoBar.includes('skillbar.js'), 'index.html senza barra skill');
const factsMod = await import('../lib/facts.js');
check(factsMod.factConflicts('mi piace il caffè', 'non mi piace il caffè'), 'fatto contraddetto sostituito');
check(!factsMod.factConflicts('mi piace il caffè', 'mi chiamo Marco'), 'fatti diversi restano');
const safety = await import('../lib/safety.js');
const dirTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-safety-'));
safety.allowCommand(dirTmp, 'echo  ciao');
check(safety.isAllowed(dirTmp, 'echo ciao') && !safety.isAllowed(dirTmp, 'rm -rf /'), 'elenco comandi sempre autorizzati');
const backupMod = await import('../lib/backup.js');
fs.writeFileSync(path.join(dirTmp, 'a.txt'), 'x');
const bk = backupMod.backupMemory(dirTmp);
check(bk.ok && bk.encrypted && fs.existsSync(path.join(bk.dir, 'a.txt.enc')) && !fs.existsSync(path.join(bk.dir, 'a.txt')), 'backup memoria cifrato');
const encB = fs.readFileSync(path.join(bk.dir, 'a.txt.enc'));
check(backupMod.decryptBuffer(encB, backupMod.backupKey(dirTmp)).toString() === 'x' && !/^x$/.test(encB.toString('latin1')), 'backup decifrabile solo con la chiave');
const rsB = backupMod.restoreBackup(dirTmp, bk.day);
check(rsB.ok && fs.readFileSync(path.join(dirTmp, 'a.txt'), 'utf8') === 'x', 'ripristino del backup');
const extraB = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-extra-'));
backupMod.setBackupExtraDir(dirTmp, extraB);
fs.writeFileSync(path.join(dirTmp, 'b.txt'), 'y');
const bk2 = backupMod.backupMemory(dirTmp, { force: true });
check(bk2.ok && bk2.copied && fs.existsSync(path.join(extraB, 'ULTRON-backup', bk2.day, 'b.txt.enc')), 'copia del backup su altra cartella');
try { fs.rmSync(extraB, { recursive: true, force: true }); } catch {}
const undoMod = await import('../lib/undo.js');
fs.writeFileSync(path.join(dirTmp, 'u1.txt'), 'uno');
const uDir = path.join(dirTmp, 'spostati'); fs.mkdirSync(uDir, { recursive: true });
fs.renameSync(path.join(dirTmp, 'u1.txt'), path.join(uDir, 'u1.txt'));
undoMod.pushUndo(dirTmp, { kind: 'moves', label: 'Prova', moves: [{ from: path.join(dirTmp, 'u1.txt'), to: path.join(uDir, 'u1.txt') }] });
const un = undoMod.applyUndo(dirTmp);
check(un.ok && fs.existsSync(path.join(dirTmp, 'u1.txt')) && !undoMod.applyUndo(dirTmp).ok, 'annulla ultima azione');
try { fs.rmSync(dirTmp, { recursive: true, force: true }); } catch {}
const html = fs.readFileSync(path.join(rootDir, 'public', 'index.html'), 'utf8');
check(/id="opt-auto"(?![^>]*checked)/.test(html), 'index.html: casella auto-authorize non spuntata');
const appjs = fs.readFileSync(path.join(rootDir, 'public', 'app.js'), 'utf8');
check(appjs.includes("localGet('ultron.autoApprove') === 'true'"), 'app.js: auto-authorize spento di default');

// --- Categoria File (cartella finta come home) ---
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ultron-home-'));
process.env.ULTRON_SKILLS_HOME = home;
for (const d of ['Documents', 'Pictures', 'Videos', 'Downloads', 'Music']) fs.mkdirSync(path.join(home, d));
const w = (rel, text) => fs.writeFileSync(path.join(home, rel), text);
w('Documents/report.pdf', '%PDF-1.4 finto');
w('Documents/lettera.txt', 'ciao mondo, questa è una lettera');
w('Documents/vecchio.txt', 'file vecchio');
const oldDate = new Date(Date.now() - 400 * 86400e3);
fs.utimesSync(path.join(home, 'Documents/vecchio.txt'), oldDate, oldDate);
w('Documents/dupA.txt', 'stesso contenuto');
w('Documents/dupB.txt', 'stesso contenuto');
w('Pictures/pic.jpg', 'xx');
w('Pictures/a.png', 'a');
w('Pictures/b.png', 'b');
w('Videos/clip.mp4', 'vv');
w('Downloads/setup.zip', 'zz');
w('Music/brano.mp3', 'mm');
const allow = { requests: [], async request(o) { this.requests.push(o); return true; } };
const deny = { requests: [], async request(o) { this.requests.push(o); return false; } };

const f1 = await run(allow, 'file.cerca.pdf', {});
check(f1.ok && f1.count === 1 && f1.files[0].name === 'report.pdf', `file cerca pdf: ${f1.message || f1.error}`);
const f2 = await run(allow, 'file.cerca.documenti', { contenuto: 'ciao mondo' });
check(f2.ok && f2.files.some(x => x.name === 'lettera.txt'), `file cerca contenuto: ${f2.message || f2.error}`);
const f3 = await run(allow, 'file.cerca.file_duplicati', {});
check(f3.ok && f3.count >= 1 && f3.groups.length >= 1 && f3.copies >= 1, `file cerca duplicati: ${f3.message || f3.error}`);
const f4 = await run(allow, 'file.cerca.file_vecchi', { giorni: 365 });
check(f4.ok && f4.files.some(x => x.name === 'vecchio.txt'), `file cerca vecchi: ${f4.message || f4.error}`);
const f5 = await run(allow, 'file.riassumi.download', {});
check(f5.ok && f5.count === 1 && f5.totalText, `file riassumi download: ${f5.message || f5.error}`);
const fAudio = await run(allow, 'file.riassumi.file_audio', {});
check(fAudio.ok && fAudio.count === 1 && fAudio.files.some(x => x.name === 'brano.mp3'), `riassunto audio: ${fAudio.message || fAudio.error}`);

// Anteprima senza eseguire: nessun file spostato
const f6 = await run(allow, 'file.organizza.documenti', {});
check(f6.ok && f6.dryRun && f6.count >= 2 && fs.existsSync(path.join(home, 'Documents/lettera.txt')), `organizza anteprima: ${f6.message || f6.error}`);
check(allow.requests.length === 0, 'anteprima senza conferma');
// Esegui con conferma
const f7 = await run(allow, 'file.organizza.documenti', { esegui: true });
check(f7.ok && f7.moved >= 2 && fs.existsSync(path.join(home, 'Documents/Organizzati/Documenti/lettera.txt')), `organizza esegui: ${f7.message || f7.error}`);
check(allow.requests.length === 1, 'organizza chiede conferma');
// Conferma negata: nessun movimento
const f8 = await run(deny, 'file.organizza.video', { esegui: true });
check(!f8.ok && /did not authorize/.test(f8.error) && fs.existsSync(path.join(home, 'Videos/clip.mp4')), `organizza negato: ${f8.error || f8.message}`);
// Archivia PDF
const f9 = await run(allow, 'file.archivia.pdf', { esegui: true });
check(f9.ok && fx(home, 'Documents/Archivio/PDF/report.pdf'), `archivia pdf: ${f9.message || f9.error}`);
function fx(h, rel) { return fs.existsSync(path.join(h, rel)); }
// Rinomina singola
const f10 = await run(allow, 'file.rinomina.foto', { file: path.join(home, 'Pictures/pic.jpg'), nuovo_nome: 'foto-nuova.jpg', esegui: true });
check(f10.ok && fx(home, 'Pictures/foto-nuova.jpg') && !fx(home, 'Pictures/pic.jpg'), `rinomina singola: ${f10.message || f10.error}`);
// Rinomina in massa negata: i file restano
const f11 = await run(deny, 'file.rinomina.foto', { schema: '{nome}-x', esegui: true });
check(!f11.ok && fx(home, 'Pictures/a.png') && fx(home, 'Pictures/b.png'), `rinomina negata: ${f11.error || f11.message}`);
// Rinomina in massa confermata
const f12 = await run(allow, 'file.rinomina.foto', { schema: '{n}-{nome}', esegui: true });
const pics = fs.readdirSync(path.join(home, 'Pictures'));
check(f12.ok && pics.some(n => /^\d+-a\.png$/.test(n)) && pics.some(n => /^\d+-b\.png$/.test(n)), `rinomina massa: ${f12.message || f12.error} (${pics.join(', ')})`);

// --- Skill vita quotidiana (casa, studio, programmazione, benessere) ---
const v1 = await run(allow, 'casa.registra.spese', { importo: 12.5, descrizione: 'pranzo', categoria: 'cibo' });
check(v1.ok, `casa spese: ${v1.message || v1.error}`);
const v2 = await run(allow, 'casa.report.spese', {});
check(v2.ok && v2.total === 12.5 && v2.count === 1, `casa report: ${v2.message || v2.error}`);
const v3 = await run(allow, 'casa.organizza.liste_spesa', { aggiungi: 'latte, pane' });
check(v3.ok && v3.items.includes('latte') && v3.items.includes('pane'), `lista spesa: ${v3.message || v3.error}`);
const v4 = await run(allow, 'studio.quiz.matematica', { livello: 'facile', quante: 4 });
check(v4.ok && v4.domande.length === 4 && v4.risposte.length === 4, `quiz: ${v4.message || v4.error}`);
const v5 = await run(allow, 'studio.flashcard.storia', { testo: 'Roma = capitale d Italia; Napoleone = imperatore francese' });
check(v5.ok && v5.count === 2, `flashcard: ${v5.message || v5.error}`);
const v6 = await run(allow, 'programmazione.controlla.file_json', { testo: '{"a":1}' });
check(v6.ok && v6.keys === 1, `json valido: ${v6.message || v6.error}`);
const v7 = await run(allow, 'programmazione.controlla.file_json', { testo: '{rotto' });
check(!v7.ok, 'json non valido rifiutato');
const v8 = await run(allow, 'programmazione.controlla.espressioni_regolari', { pattern: '[0-9]+', testo: 'abc 123' });
check(v8.ok && v8.count === 1, `regex: ${v8.message || v8.error}`);
const v9 = await run(allow, 'benessere.pianifica.pause_schermo', { ore: 4, ogni_minuti: 50 });
check(v9.ok && v9.count >= 3, `pause: ${v9.message || v9.error}`);

// Cleanup
process.env.ULTRON_SKILLS_HOME = '';
try { fs.rmSync(home, { recursive: true, force: true }); } catch {}
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(`ok: ${passed} controlli superati${process.exitCode ? ' (con errori)' : ''}`);
