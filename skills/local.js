// Categorie: Sistema, App e finestre, Sicurezza e backup, Gaming, Audio e video, Ricerca web, Casa e spese, Benessere.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CATEGORIES } from './catalog.js';
import {
  DATA, OUT, HOME, ensureDir, listStore, append, nowIso, today, textOf, fmtBytes, safeName,
  outFile, q, shell, shellJson, confirm, walk, hashFile, existsDir, htmlToText, addReminder, readJson, writeJson,
} from './util.js';
import { memDir } from './log.js';

const pexec = promisify(execFile);
export const handlers = {};
const objs = key => CATEGORIES.find(c => c.key === key).objects.map(o => o[0]);
const toArr = v => (Array.isArray(v) ? v : v == null ? [] : [v]);

// ---------- Sistema ----------
const SYS = {
  async cpu() {
    const j = await shellJson("Get-CimInstance Win32_Processor | Select-Object -First 1 Name,NumberOfCores,NumberOfLogicalProcessors,LoadPercentage | ConvertTo-Json -Compress");
    return j ? { nome: j.Name, core: j.NumberOfCores, thread: j.NumberOfLogicalProcessors, caricoPct: j.LoadPercentage ?? null } : {};
  },
  async ram() {
    const j = await shellJson("$o=Get-CimInstance Win32_OperatingSystem; [pscustomobject]@{ totaleGB=[math]::Round($o.TotalVisibleMemorySize/1MB,1); liberaGB=[math]::Round($o.FreePhysicalMemory/1MB,1) } | ConvertTo-Json -Compress");
    if (!j) return {};
    const usataPct = j.totaleGB ? Math.round((1 - j.liberaGB / j.totaleGB) * 100) : null;
    return { totaleGB: j.totaleGB, liberaGB: j.liberaGB, usataPct };
  },
  async disco() {
    const j = await shellJson("Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' | Select-Object DeviceID,@{n='sizeGB';e={[math]::Round($_.Size/1GB,1)}},@{n='freeGB';e={[math]::Round($_.FreeSpace/1GB,1)}} | ConvertTo-Json -Compress");
    return { dischi: toArr(j) };
  },
  async gpu() {
    const j = await shellJson("Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion | ConvertTo-Json -Compress");
    return { gpu: toArr(j) };
  },
  async temperature() {
    try {
      const j = await shellJson("Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction Stop | Select-Object -First 3 -ExpandProperty CurrentTemperature | ConvertTo-Json -Compress", 10000);
      const arr = toArr(j).map(v => Math.round((Number(v) / 10 - 273.15) * 10) / 10).filter(n => Number.isFinite(n));
      return arr.length ? { temperatureC: arr } : { temperatura: 'non disponibile su questo PC' };
    } catch { return { temperatura: 'non disponibile su questo PC' }; }
  },
  async rete_wifi() {
    const j = await shellJson("Get-NetAdapter | Select-Object Name,Status,LinkSpeed,InterfaceDescription | ConvertTo-Json -Compress");
    return { schede: toArr(j) };
  },
  async batterie_periferiche() {
    const j = await shellJson("Get-CimInstance Win32_Battery | Select-Object Name,EstimatedChargeRemaining,BatteryStatus | ConvertTo-Json -Compress");
    return { batterie: toArr(j) };
  },
  async programmi_avvio() {
    const j = await shellJson("Get-CimInstance Win32_StartupCommand | Select-Object Name,Location | ConvertTo-Json -Compress");
    return { programmi: toArr(j) };
  },
  async driver() {
    const j = await shellJson("Get-PnpDevice -PresentOnly | Where-Object { $_.Status -ne 'OK' } | Select-Object -First 15 FriendlyName,Status,Class | ConvertTo-Json -Compress");
    return { problemi: toArr(j) };
  },
  async aggiornamenti_windows() {
    const j = await shellJson("Get-CimInstance Win32_QuickFixEngineering | Sort-Object InstalledOn -Descending | Select-Object -First 10 HotFixID,InstalledOn | ConvertTo-Json -Compress");
    return { aggiornamenti_installati: toArr(j), nota: 'elenco degli aggiornamenti installati; gli aggiornamenti in attesa richiedono il modulo Windows Update' };
  },
};
function sysProblems(obj, data) {
  const p = [];
  if (obj === 'ram' && data.usataPct >= 85) p.push(`RAM usata all'${data.usataPct}%`);
  if (obj === 'cpu' && Number(data.caricoPct) >= 85) p.push(`CPU al ${data.caricoPct}%`);
  if (obj === 'disco') for (const d of data.dischi || []) { const free = d.sizeGB ? (d.freeGB / d.sizeGB) * 100 : 100; if (free < 10) p.push(`Disco ${d.DeviceID} quasi pieno (${free.toFixed(1)}% libero)`); }
  if (obj === 'driver' && (data.problemi || []).length) p.push(`${data.problemi.length} dispositivi con problemi`);
  if (obj === 'temperature' && !(data.temperatureC || []).length) p.push('temperature non leggibili su questo PC');
  if (obj === 'batterie_periferiche' && !(data.batterie || []).length) p.push('nessuna batteria leggibile');
  return p;
}
for (const obj of objs('sistema')) {
  for (const act of ['controlla', 'monitora', 'diagnostica', 'report', 'ottimizza']) {
    handlers[`sistema.${act}.${obj}`] = async ({ s, args = {} }) => {
      try {
        if (act === 'ottimizza') {
          const ok = await confirm(s, `Ottimizzare ${obj}? ULTRON non cambia nulla da solo: mostra solo suggerimenti e applica modifiche sicure con il tuo OK.`);
          if (!ok) return { ok: false, error: 'The user did not authorize this skill' };
          return { ok: true, message: `Nessuna modifica automatica a ${obj}: servono strumenti di sistema e conferma. Suggerimento: usa la modalità mani o un comando PowerShell proposto.`, suggerimenti: ['Controlla prima lo stato con sistema.controlla.' + obj, 'Chiudi i programmi inutili', 'Riavvia il PC dopo modifiche importanti'] };
        }
        const data = await SYS[obj]();
        if (act === 'diagnostica') {
          const problemi = sysProblems(obj, data);
          return { ok: true, data, problemi, message: `Diagnosi ${obj}: ${problemi.length ? problemi.join('; ') : 'nessun problema evidente'}.` };
        }
        if (act === 'report') {
          const file = outFile(`sistema-${obj}-${Date.now()}.md`, `# Report ${obj}\n\nData: ${nowIso()}\n\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\`\n`);
          return { ok: true, data, file, message: `Report su ${obj} salvato in ${file}` };
        }
        return { ok: true, data, message: act === 'monitora' ? `Monitoraggio ${obj} letto alle ${new Date().toLocaleTimeString('it-IT')}.` : `Stato ${obj} letto.` };
      } catch (e) { return { ok: false, error: e.message }; }
    };
  }
}

// ---------- App e finestre ----------
const APP = {
  browser: { open: 'https://www.google.com', close: ['chrome', 'msedge', 'firefox'] },
  editor_codice: { open: 'code', close: ['Code'] },
  programmi_chat: { open: 'whatsapp:', close: ['WhatsApp', 'Telegram', 'Discord'] },
  lettori_multimediali: { open: 'vlc', close: ['vlc'] },
  giochi: { open: 'steam://open/main', close: ['steam'] },
  app_streaming: { open: 'https://www.netflix.com', close: [] },
  cartelle: { open: 'explorer', close: [] },
  app_studio: {}, app_lavoro: {}, monitor_multipli: {},
};
for (const obj of objs('app')) {
  const cfg = APP[obj] || {};
  handlers[`app.apri.${obj}`] = async ({ args = {} }) => {
    try {
      const target = String(args.app || args.programma || cfg.open || '').trim();
      if (!target) return { ok: false, error: `Dimmi quale programma aprire con "app" (es. {"app": "notepad"}).` };
      if (obj === 'cartelle') {
        const dir = path.resolve(String(args.percorso || args.cartella || HOME()));
        if (!existsDir(dir)) return { ok: false, error: `Cartella non trovata: ${dir}` };
        await shell(`Start-Process explorer.exe -ArgumentList ${q(dir)}`);
        return { ok: true, message: `Cartella aperta: ${dir}` };
      }
      if (/^(https?:|steam:|whatsapp:|mailto:|ms-settings:|ms-gamebar:)/i.test(target)) await shell(`Start-Process ${q(target)}`);
      else await shell(`Start-Process ${q(target)}`);
      return { ok: true, message: `Aperto: ${target}` };
    } catch (e) { return { ok: false, error: `Non sono riuscito ad aprire: ${String(e.message).slice(0, 200)}` }; }
  };
  handlers[`app.chiudi.${obj}`] = async ({ args = {} }) => {
    try {
      const names = args.processo ? [String(args.processo)] : (args.app ? [String(args.app)] : (cfg.close || []));
      if (!names.length) return { ok: false, error: 'Nessun programma da chiudere per questo oggetto. Indica "processo".' };
      const filter = names.map(q).join(',');
      const out = await shell(`$p = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -in @(${filter}) }); $n = @($p | Select-Object -ExpandProperty ProcessName -Unique); $p | Stop-Process -Force -ErrorAction SilentlyContinue; $n -join ', '`);
      return out ? { ok: true, message: `Chiusi: ${out}` } : { ok: true, message: `Nessun processo aperto tra: ${names.join(', ')}` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`app.disponi.${obj}`] = async () => ({ ok: false, error: 'Spostare le finestre in automatico non è ancora supportato: usa la modalità mani (trascina la finestra) o chiedi di aprirla.' });
  handlers[`app.salva_layout.${obj}`] = async ({ args = {} }) => {
    try {
      const list = toArr(await shellJson("Get-Process | Where-Object { $_.MainWindowTitle } | Select-Object -First 25 ProcessName,MainWindowTitle | ConvertTo-Json -Compress"));
      if (!list.length) return { ok: true, message: 'Nessuna finestra aperta da salvare.' };
      const name = String(args.nome || obj);
      const all = readJson(path.join(DATA(), 'app-layouts.json'), {});
      all[name] = { t: nowIso(), windows: list };
      writeJson(path.join(DATA(), 'app-layouts.json'), all);
      return { ok: true, layout: list, message: `Layout "${name}" salvato (${list.length} finestre). Nota: salva solo le app, non le posizioni.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`app.ripristina_layout.${obj}`] = async ({ s, args = {} }) => {
    const all = readJson(path.join(DATA(), 'app-layouts.json'), {});
    const name = String(args.nome || obj);
    const saved = all[name];
    if (!saved) return { ok: false, error: `Nessun layout salvato con nome "${name}".` };
    const ok = await confirm(s, `Riaprire le app del layout "${name}"? (${(saved.windows || []).map(w => w.ProcessName).join(', ')})`);
    if (!ok) return { ok: false, error: 'The user did not authorize this skill' };
    const skipped = new Set(['explorer', 'textinputhost', 'applicationframehost', 'searchhost', 'startmenuexperiencehost', 'shellexperiencehost', 'systemsettings', 'lockapp', 'dwm']);
    const procs = [...new Set((saved.windows || []).map(w => w.ProcessName))].filter(n => n && !skipped.has(String(n).toLowerCase()));
    let opened = 0;
    for (const n of procs.slice(0, 10)) { try { await shell(`Start-Process ${q(n)}`); opened++; } catch { /* ignora */ } }
    return { ok: true, message: `Riaperte ${opened} app del layout "${name}". Le posizioni delle finestre non vengono ripristinate.` };
  };
}

// ---------- Sicurezza e backup ----------
const IMG_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.heic', '.tiff'];
const VID_EXT = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.flv', '.m4v'];
const DOC_EXT = ['.doc', '.docx', '.odt', '.rtf', '.txt', '.md', '.pdf', '.xls', '.xlsx', '.ods', '.csv', '.ppt', '.pptx'];
const CODE_EXT = ['.py', '.js', '.mjs', '.ts', '.tsx', '.jsx', '.cs', '.java', '.c', '.cpp', '.h', '.go', '.rs', '.php', '.html', '.css', '.sql', '.json', '.md'];
const SEC_DIRS = {
  documenti_personali: () => [path.join(HOME(), 'Documents'), path.join(HOME(), 'Desktop')],
  foto_famiglia: () => [path.join(HOME(), 'Pictures'), path.join(HOME(), 'OneDrive', 'Pictures')],
  salvataggi_giochi: () => [path.join(HOME(), 'Saved Games'), path.join(HOME(), 'Documents', 'My Games')],
  progetti_codice: () => [path.join(HOME(), 'Projects'), path.join(HOME(), 'Documents', 'Projects'), path.join(HOME(), 'Desktop')],
  configurazioni: () => [path.join(HOME(), 'Documents')],
  segnalibri: () => [],
  chiavi_licenza: () => [path.join(HOME(), 'Documents'), path.join(HOME(), 'Desktop')],
  codici_recupero: () => [path.join(HOME(), 'Documents'), path.join(HOME(), 'Desktop')],
  unita_esterne: () => [],
  cartelle_cloud: () => [path.join(HOME(), 'OneDrive')],
};
const SEC_EXT = {
  documenti_personali: DOC_EXT, foto_famiglia: IMG_EXT, salvataggi_giochi: null, progetti_codice: CODE_EXT,
  configurazioni: ['.json', '.ini', '.cfg', '.conf', '.xml', '.yaml', '.yml'], segnalibri: null,
  chiavi_licenza: null, codici_recupero: null, unita_esterne: null, cartelle_cloud: null,
};
const SEC_NAME = { chiavi_licenza: /(licen|serial|chiav|product.?key)/i, codici_recupero: /(recupero|recovery|backup.?code|codici)/i };
const SEC_EXTRA = {
  segnalibri: () => {
    const la = process.env.LOCALAPPDATA || '';
    const rel = ['Google/Chrome/User Data/Default/Bookmarks', 'Microsoft/Edge/User Data/Default/Bookmarks', 'Mozilla/Firefox/Profiles'];
    return rel.map(r => path.join(la, r)).filter(p => fs.existsSync(p));
  },
};
function secDirs(obj, args) {
  if (args.cartella) return [path.resolve(String(args.cartella))];
  if (obj === 'unita_esterne') {
    if (args.unita) return [path.resolve(String(args.unita))];
    return [];
  }
  return (SEC_DIRS[obj] || []).filter(existsDir);
}
async function secFiles(obj, args = {}) {
  let dirs = secDirs(obj, args);
  if (obj === 'unita_esterne' && !dirs.length) {
    try {
      const raw = await shell("Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=2' | Select-Object -ExpandProperty DeviceID");
      dirs = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(d => d + '\\').filter(existsDir);
    } catch { dirs = []; }
  }
  if (obj === 'segnalibri') {
    const files = [];
    for (const p of SEC_EXTRA.segnalibri()) {
      try {
        if (fs.statSync(p).isDirectory()) files.push(...walk(p, { limit: 50 }).filter(f => f.ext === '.json'));
        else files.push({ path: p, name: path.basename(p), ext: path.extname(p).toLowerCase(), size: fs.statSync(p).size });
      } catch { /* ignora */ }
    }
    return files;
  }
  const exts = SEC_EXT[obj];
  const out = [];
  for (const d of dirs) {
    let files = walk(d, { exts: exts || null, limit: 2000 });
    if (SEC_NAME[obj]) files = files.filter(f => SEC_NAME[obj].test(f.name));
    out.push(...files);
  }
  return out;
}
async function secBackup(obj, args = {}) {
  const files = await secFiles(obj, args);
  const maxMb = Math.max(1, Number(args.maxMb) || 200);
  const capped = [];
  let bytes = 0, skipped = 0;
  for (const f of files) {
    if (bytes + f.size > maxMb * 1024 * 1024) { skipped++; continue; }
    capped.push(f); bytes += f.size;
  }
  const runDir = path.join(memDir(), 'backup', obj, new Date().toISOString().replace(/[:.]/g, '-'));
  ensureDir(runDir);
  const manifest = [];
  for (const f of capped) {
    let rel = path.relative(HOME(), f.path);
    if (rel.startsWith('..') || path.isAbsolute(rel)) rel = f.name;
    const dest = path.join(runDir, rel);
    ensureDir(path.dirname(dest));
    fs.copyFileSync(f.path, dest);
    manifest.push({ rel, size: f.size, sha256: hashFile(dest) });
  }
  writeJson(path.join(runDir, 'manifest.json'), { createdAt: nowIso(), object: obj, files: manifest });
  return { runDir, count: manifest.length, bytes, skipped, truncated: skipped > 0 };
}
function secLatestBackup(obj) {
  const base = path.join(memDir(), 'backup', obj);
  let dirs = [];
  try { dirs = fs.readdirSync(base).sort(); } catch { return null; }
  if (!dirs.length) return null;
  const dir = path.join(base, dirs[dirs.length - 1]);
  const m = readJson(path.join(dir, 'manifest.json'), null);
  return m ? { dir, ...m } : null;
}
for (const obj of objs('sicurezza')) {
  for (const act of ['controlla', 'proteggi', 'backup', 'verifica_ripristino', 'avvisa']) {
    handlers[`sicurezza.${act}.${obj}`] = async ({ s, args = {} }) => {
      try {
        if (act === 'controlla') {
          const files = await secFiles(obj, args);
          const bytes = files.reduce((a, f) => a + f.size, 0);
          const latest = secLatestBackup(obj);
          return { ok: true, files: files.length, size: bytes, lastBackup: latest ? latest.createdAt : null, message: `${files.length} file (${fmtBytes(bytes)}) trovati per ${obj}. ${latest ? `Ultimo backup: ${latest.createdAt}` : 'Nessun backup ancora fatto.'}` };
        }
        if (act === 'avvisa') {
          const latest = secLatestBackup(obj);
          const warn = [];
          if (!latest) warn.push('Nessun backup trovato');
          else {
            const age = (Date.now() - Date.parse(latest.createdAt)) / 86400000;
            if (age > 30) warn.push(`Ultimo backup di ${Math.round(age)} giorni fa`);
          }
          const files = await secFiles(obj, args);
          if (!files.length && obj !== 'unita_esterne') warn.push('Nessun file trovato da controllare');
          return { ok: true, warnings: warn, message: warn.length ? `Avvisi ${obj}: ${warn.join('; ')}` : `Tutto in ordine per ${obj}: ${latest ? 'backup presente' : 'nessun dato'}.` };
        }
        if (act === 'verifica_ripristino') {
          const latest = secLatestBackup(obj);
          if (!latest) return { ok: false, error: `Nessun backup da verificare per ${obj}.` };
          let okCount = 0, bad = [];
          for (const f of latest.files || []) {
            const p = path.join(latest.dir, f.rel);
            if (fs.existsSync(p) && hashFile(p) === f.sha256) okCount++;
            else bad.push(f.rel);
          }
          return { ok: bad.length === 0, message: `Verifica backup ${obj}: ${okCount}/${(latest.files || []).length} file integri${bad.length ? `, ${bad.length} danneggiati o mancanti` : ''}.`, bad };
        }
        // proteggi / backup: copiano in locale, solo con conferma
        const ok = await confirm(s, `Eseguire il backup di ${obj}? Verranno copiati i file in memory/backup/${obj}.`);
        if (!ok) return { ok: false, error: 'The user did not authorize this skill' };
        const res = await secBackup(obj, args);
        return { ok: true, ...res, message: `Backup di ${obj}: ${res.count} file (${fmtBytes(res.bytes)}) salvati in ${res.runDir}${res.truncated ? `; ${res.skipped} file saltati per il limite di dimensione` : ''}.` };
      } catch (e) { return { ok: false, error: e.message }; }
    };
  }
}

// ---------- Gaming ----------
const GAME = {
  libreria_steam: { proc: ['steam'], uri: 'steam://open/main' },
  valorant: { proc: ['VALORANT-Win64-Shipping', 'RiotClientServices'], uri: 'valorant://' },
  rocket_league: { proc: ['RocketLeague'], uri: 'steam://rungameid/252950' },
  warframe: { proc: ['Warframe.x64'], uri: 'steam://rungameid/230410' },
  the_division_2: { proc: ['TheDivision2'], uri: 'steam://rungameid/881600' },
  gray_zone_warfare: { proc: ['GrayZoneWarfare'] },
  minecraft: { proc: ['javaw', 'Minecraft.Windows'], uri: 'minecraft://' },
  clip_gioco: { proc: ['GameBar', 'GameBarFTServer', 'GameBarElevatedFT'], uri: 'ms-gamebar:' },
  mod: {},
  periferiche_gioco: { uri: 'ms-settings:devices' },
};
for (const obj of objs('gaming')) {
  const g = GAME[obj] || {};
  handlers[`gaming.avvia.${obj}`] = async ({ args = {} }) => {
    try {
      const target = String(args.app || args.uri || args.programma || args.percorso || g.uri || '').trim();
      if (!target) return { ok: false, error: `Non conosco il collegamento per ${obj}. Passa "app" o "percorso" (es. il .exe del gioco).` };
      await shell(`Start-Process ${q(target)}`);
      return { ok: true, message: `Avviato: ${obj}${args.app ? ' (' + args.app + ')' : ''}` };
    } catch (e) { return { ok: false, error: `Avvio non riuscito: ${String(e.message).slice(0, 200)}` }; }
  };
  handlers[`gaming.aggiorna.${obj}`] = async ({ args = {} }) => {
    try {
      if (obj === 'libreria_steam' || (g.uri || '').startsWith('steam://')) await shell("Start-Process 'steam://open/downloads'");
      else if (args.app) await shell(`Start-Process ${q(args.app)}`);
      else return { ok: false, error: `Aggiornamento automatico non disponibile per ${obj}: apri il launcher del gioco.` };
      return { ok: true, message: `Aperta la pagina di aggiornamento per ${obj}. L'installazione la confermi tu nel launcher.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`gaming.monitora.${obj}`] = async ({ args = {} }) => {
    try {
      const names = args.processo ? [String(args.processo)] : (g.proc || []);
      if (!names.length) return { ok: true, message: `Nessun processo da monitorare per ${obj}. Passa "processo".`, running: false };
      const raw = await shell("Get-Process -ErrorAction SilentlyContinue | Select-Object -ExpandProperty ProcessName -Unique");
      const set = new Set(raw.split(/\r?\n/).map(s => s.trim().toLowerCase()));
      const found = names.filter(n => set.has(n.toLowerCase()));
      return { ok: true, running: found.length > 0, processi: found, message: found.length ? `${obj} in esecuzione (${found.join(', ')}).` : `${obj} non risulta aperto.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`gaming.organizza.${obj}`] = async ({ args = {} }) => {
    try {
      const dir = path.resolve(String(args.cartella || path.join(HOME(), 'Saved Games')));
      if (!existsDir(dir)) return { ok: true, message: `Cartella ${dir} non trovata: passa "cartella" per organizzare i file locali di ${obj}.`, count: 0 };
      const files = walk(dir, { limit: 800 });
      const bytes = files.reduce((a, f) => a + f.size, 0);
      return { ok: true, count: files.length, size: bytes, message: `In ${dir} ci sono ${files.length} file (${fmtBytes(bytes)}). ULTRON non modifica i file di gioco.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`gaming.crea_profilo.${obj}`] = async ({ args = {} }) => {
    const f = path.join(DATA(), 'gaming-profiles.json');
    const all = readJson(f, {});
    const name = String(args.nome || obj);
    all[name] = { t: nowIso(), object: obj, ...args };
    writeJson(f, all);
    return { ok: true, message: `Profilo "${name}" salvato (file locale, non cambia le impostazioni del gioco).` };
  };
}

// ---------- Audio e video (ffmpeg) ----------
const AUD_EXT = ['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.opus', '.wma'];
const VID_EXT2 = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.flv', '.m4v'];
const MEDIA_EXT = {
  registrazioni_vocali: AUD_EXT, musica_personale: AUD_EXT, clip_gioco: VID_EXT2, video_girati: VID_EXT2,
  screenshot: IMG_EXT, gif: ['.gif'], podcast: AUD_EXT, memo: AUD_EXT,
  tracce_sottotitoli: ['.srt', '.vtt'], registrazioni_schermo: VID_EXT2,
};
function mediaDirs(args = {}) {
  if (args.cartella) return [path.resolve(String(args.cartella))];
  return ['Music', 'Videos', 'Pictures', 'Downloads', 'Desktop'].map(d => path.join(HOME(), d)).filter(existsDir);
}
function mediaFiles(obj, args = {}) {
  const exts = MEDIA_EXT[obj] || null;
  const out = [];
  for (const d of mediaDirs(args)) out.push(...walk(d, { exts, limit: 1500 }));
  return out;
}
function ffmpegBin() {
  const local = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe') : '';
  return local && fs.existsSync(local) ? local : 'ffmpeg';
}
function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    pexec(ffmpegBin(), args, { timeout: 15 * 60 * 1000, maxBuffer: 16 << 20, windowsHide: true })
      .then(r => resolve(r))
      .catch(e => reject(new Error(String(e.stderr || e.message || '').split(/\r?\n/).slice(-3).join(' ').slice(0, 300) || 'ffmpeg non disponibile')));
  });
}
const mediaOut = (name, ext) => path.join(OUT(), 'media', safeName(name + '.' + ext));
for (const obj of objs('media')) {
  handlers[`media.cataloga.${obj}`] = async ({ args = {} }) => {
    try {
      const files = mediaFiles(obj, args);
      const byExt = {};
      let bytes = 0;
      for (const f of files) { byExt[f.ext] = (byExt[f.ext] || 0) + 1; bytes += f.size; }
      const file = outFile(`catalogo-${obj}-${Date.now()}.json`, JSON.stringify({ creato: nowIso(), oggetto: obj, count: files.length, size: bytes, byExt, files: files.slice(0, 500).map(f => ({ name: f.name, size: f.size, path: f.path })) }, null, 2));
      return { ok: true, count: files.length, size: bytes, byExt, file, message: `Catalogati ${files.length} file (${fmtBytes(bytes)}) per ${obj}. Elenco in ${file}` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`media.converti.${obj}`] = async ({ args = {} }) => {
    try {
      const src = String(args.file || args.percorso || '').trim();
      const fmt = String(args.formato || '').replace(/^\./, '').toLowerCase();
      if (!src || !fs.existsSync(src)) return { ok: false, error: 'Serve il file da convertire ("file").' };
      if (!fmt) return { ok: false, error: 'Serve il formato di uscita ("formato"), es. mp3 o mp4.' };
      const ext = path.extname(src).toLowerCase();
      const base = path.basename(src, ext);
      if (obj === 'tracce_sottotitoli' || ext === '.srt' || ext === '.vtt') {
        if (!['srt', 'vtt'].includes(fmt)) return { ok: false, error: 'I sottotitoli si convertono solo tra srt e vtt.' };
      }
      const dest = mediaOut(`${base}-convertito`, fmt);
      ensureDir(path.dirname(dest));
      await runFfmpeg(['-y', '-i', src, dest]);
      return { ok: true, file: dest, message: `Convertito in ${fmt}: ${dest}` };
    } catch (e) { return { ok: false, error: `Conversione non riuscita: ${e.message}` }; }
  };
  handlers[`media.taglia.${obj}`] = async ({ args = {} }) => {
    try {
      const src = String(args.file || args.percorso || '').trim();
      if (!src || !fs.existsSync(src)) return { ok: false, error: 'Serve il file da tagliare ("file").' };
      const da = String(args.da || args.inizio || '0').trim();
      const a = args.a || args.fine, durata = args.durata;
      if (!a && !durata) return { ok: false, error: 'Serve la fine ("a" o "fine") oppure la durata ("durata"), es. 00:00:30.' };
      const ext = path.extname(src).toLowerCase();
      const dest = mediaOut(`${path.basename(src, ext)}-tagliato`, ext.replace('.', '') || 'mp4');
      ensureDir(path.dirname(dest));
      const cut = durata ? ['-t', String(durata)] : ['-to', String(a)];
      await runFfmpeg(['-y', '-ss', da, '-i', src, ...cut, '-c', 'copy', dest]);
      return { ok: true, file: dest, message: `Taglio salvato: ${dest}` };
    } catch (e) { return { ok: false, error: `Taglio non riuscito: ${e.message}` }; }
  };
  handlers[`media.unisci.${obj}`] = async ({ args = {} }) => {
    try {
      const list = (Array.isArray(args.files) ? args.files : String(args.files || args.file || '').split(',')).map(s => s.trim()).filter(Boolean);
      if (list.length < 2) return { ok: false, error: 'Servono almeno 2 file in "files".' };
      for (const f of list) if (!fs.existsSync(f)) return { ok: false, error: `File non trovato: ${f}` };
      const ext = path.extname(list[0]).toLowerCase().replace('.', '') || 'mp4';
      ensureDir(path.join(DATA(), 'media'));
      const listFile = path.join(DATA(), 'media', `concat-${Date.now()}.txt`);
      fs.writeFileSync(listFile, list.map(f => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'), 'utf8');
      const dest = mediaOut(`unito-${Date.now()}`, ext);
      ensureDir(path.dirname(dest));
      await runFfmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', dest]);
      return { ok: true, file: dest, message: `File uniti: ${dest}` };
    } catch (e) { return { ok: false, error: `Unione non riuscita: ${e.message}` }; }
  };
  handlers[`media.comprimi.${obj}`] = async ({ args = {} }) => {
    try {
      const src = String(args.file || args.percorso || '').trim();
      if (!src || !fs.existsSync(src)) return { ok: false, error: 'Serve il file da comprimere ("file").' };
      const ext = path.extname(src).toLowerCase();
      const dest = mediaOut(`${path.basename(src, ext)}-compresso`, ext.replace('.', '') || 'mp4');
      ensureDir(path.dirname(dest));
      const audioOnly = AUD_EXT.includes(ext) || /^(\.mp3|\.aac|\.ogg|\.opus|\.wma)$/.test(ext);
      const codec = audioOnly ? ['-c:a', 'libmp3lame', '-b:a', '128k'] : ext === '.mp4' || ext === '.m4v' || ext === '.mov'
        ? ['-c:v', 'libx264', '-crf', '28', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '128k'] : [];
      if (!codec.length) return { ok: false, error: `Compressione automatica non configurata per ${ext || 'questo formato'}.` };
      const before = fs.statSync(src).size;
      await runFfmpeg(['-y', '-i', src, ...codec, dest]);
      const after = fs.statSync(dest).size;
      return { ok: true, file: dest, before, after, message: `Compresso: ${fmtBytes(before)} → ${fmtBytes(after)} (${dest})` };
    } catch (e) { return { ok: false, error: `Compressione non riuscita: ${e.message}` }; }
  };
}

// ---------- Ricerca web ----------
async function fetchPage(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; UltronLocal/1.0)' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const html = await r.text();
  const title = (String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const text = htmlToText(html);
  return { url: r.url || url, title: title.trim(), text };
}
for (const obj of objs('web')) {
  handlers[`web.salva.${obj}`] = async ({ args = {} }) => {
    const url = String(args.url || '').trim();
    const testo = textOf(args);
    if (!url && !testo) return { ok: false, error: 'Serve un indirizzo ("url") o un testo da salvare.' };
    const entry = { t: nowIso(), object: obj, url, testo: testo.slice(0, 2000), titolo: String(args.titolo || titleFromUrl(url) || '').trim() };
    append(`web-${obj}`, entry);
    return { ok: true, saved: entry, message: `Salvato in ${obj}: ${entry.titolo || url || 'nota'}` };
  };
  handlers[`web.cerca.${obj}`] = async ({ args = {} }) => {
    try {
      const urls = urlsOf(args);
      if (!urls.length) return { ok: false, error: 'La ricerca automatica sul web non è configurata (nessun provider gratuito collegato). Passa uno o più indirizzi in "url" o "urls" e li leggo.' };
      const results = [];
      for (const u of urls.slice(0, 5)) {
        try { const p = await fetchPage(u); results.push({ url: p.url, titolo: p.title, testo: p.text.slice(0, 600), lunghezza: p.text.length }); }
        catch (e) { results.push({ url: u, errore: e.message }); }
      }
      return { ok: true, results, message: `Letti ${results.filter(r => !r.errore).length} indirizzi per ${obj}.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`web.riassumi.${obj}`] = async (ctx) => handlers[`web.cerca.${obj}`](ctx);
  handlers[`web.confronta.${obj}`] = async ({ args = {} }) => {
    try {
      const urls = urlsOf(args);
      if (urls.length < 2) return { ok: false, error: 'Servono almeno 2 indirizzi in "urls" per confrontare.' };
      const results = [];
      for (const u of urls.slice(0, 4)) {
        try { const p = await fetchPage(u); results.push({ url: p.url, titolo: p.title, lunghezza: p.text.length, estratto: p.text.slice(0, 300) }); }
        catch (e) { results.push({ url: u, errore: e.message }); }
      }
      return { ok: true, results, message: `Confrontati ${results.length} indirizzi per ${obj}.` };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  handlers[`web.monitora.${obj}`] = async ({ args = {} }) => {
    try {
      const url = String(args.url || '').trim();
      if (!url) return { ok: false, error: 'Serve un indirizzo ("url") da monitorare.' };
      const p = await fetchPage(url);
      const key = obj + '|' + url;
      const all = readJson(path.join(DATA(), 'web-monitor.json'), {});
      const prev = all[key];
      const hash = hashFileFromText(p.text);
      all[key] = { t: nowIso(), hash, lunghezza: p.text.length, keyword: String(args.keyword || '') };
      writeJson(path.join(DATA(), 'web-monitor.json'), all);
      const kw = String(args.keyword || '').trim();
      if (kw) {
        const present = p.text.toLowerCase().includes(kw.toLowerCase());
        return { ok: true, changed: !!prev && prev.present !== present, present, message: `"${kw}" ${present ? 'è presente' : 'non è presente'} in ${url}.` };
      }
      const changed = !!prev && prev.hash !== hash;
      return { ok: true, changed, first: !prev, message: !prev ? `Primo controllo salvato per ${url}.` : changed ? `${url} è cambiata.` : `${url} non è cambiata.` };
    } catch (e) { return { ok: false, error: `Controllo non riuscito: ${e.message}` }; }
  };
}
function urlsOf(args = {}) {
  const raw = args.urls ?? args.url ?? '';
  const list = Array.isArray(raw) ? raw : String(raw).split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
  return list.filter(u => /^https?:\/\//i.test(u));
}
function titleFromUrl(u) { try { return new URL(u).hostname; } catch { return ''; } }
function hashFileFromText(text) { return cryptoHash(text); }
// tiny hash (evita di importare crypto due volte)
import crypto from 'node:crypto';
function cryptoHash(s) { return crypto.createHash('sha256').update(String(s || '')).digest('hex'); }

// ---------- Casa e spese ----------
const CASA_KEYS = ['importo', 'descrizione', 'categoria', 'data', 'quando', 'scadenza', 'nome', 'luogo', 'quantita', 'prezzo', 'note'];
const pickArgs = args => { const o = {}; for (const k of CASA_KEYS) if (args[k] != null && args[k] !== '') o[k] = args[k]; return o; };
const money = v => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
for (const obj of objs('casa')) {
  const store = `casa-${obj}`;
  handlers[`casa.registra.${obj}`] = async ({ args = {} }) => {
    const picked = pickArgs(args);
    if (!Object.keys(picked).length) return { ok: false, error: 'Dimmi cosa registrare (importo, descrizione, data...).' };
    const entry = { t: nowIso(), ...picked };
    append(store, entry);
    const totale = listStore(store).reduce((a, x) => a + money(x.importo), 0);
    return { ok: true, entry, totale, message: `Registrato in ${obj}${picked.descrizione ? ': ' + picked.descrizione : ''}.${totale ? ` Totale importi: €${totale.toFixed(2)}.` : ''}` };
  };
  handlers[`casa.organizza.${obj}`] = async () => {
    const rows = listStore(store).sort((a, b) => String(b.data || b.t || '').localeCompare(String(a.data || a.t || '')));
    writeJson(path.join(DATA(), `${store}.json`), rows);
    return { ok: true, count: rows.length, message: `${rows.length} voci di ${obj} ordinate per data.` };
  };
  handlers[`casa.riassumi.${obj}`] = async ({ args = {} }) => {
    const rows = listStore(store);
    const totale = rows.reduce((a, x) => a + money(x.importo), 0);
    return { ok: true, count: rows.length, totale, rows: rows.slice(-20), message: rows.length ? `${rows.length} voci per ${obj}${totale ? `, totale €${totale.toFixed(2)}` : ''}.` : `Nessuna voce per ${obj} ancora.` };
  };
  handlers[`casa.ricorda.${obj}`] = async ({ args = {} }) => {
    const r = addReminder(`casa.${obj}`, { ...args, testo: args.testo || args.descrizione || args.titolo || objectLabel('casa', obj) });
    if (!r) return { ok: false, error: 'Dimmi cosa ricordare ("testo") e quando ("quando").' };
    return { ok: true, reminder: r, message: `Promemoria salvato per ${r.testo}${r.quando ? ' (' + r.quando + ')' : ''}.` };
  };
  handlers[`casa.report.${obj}`] = async () => {
    const rows = listStore(store);
    const totale = rows.reduce((a, x) => a + money(x.importo), 0);
    const file = outFile(`report-casa-${obj}-${Date.now()}.md`, `# Report ${obj}\n\nData: ${nowIso()}\nVoci: ${rows.length}\nTotale importi: €${totale.toFixed(2)}\n\n${rows.map(r => `- ${r.data || r.t} ${r.descrizione || r.nome || ''}${r.importo != null ? ' — €' + money(r.importo).toFixed(2) : ''}`).join('\n')}\n`);
    return { ok: true, count: rows.length, totale, file, message: `Report ${obj}: ${rows.length} voci, totale €${totale.toFixed(2)}. Salvato in ${file}` };
  };
}

// ---------- Benessere ----------
for (const obj of objs('benessere')) {
  const store = `benessere-${obj}`;
  handlers[`benessere.pianifica.${obj}`] = async ({ args = {} }) => {
    const testo = textOf(args) || String(args.titolo || '').trim() || `Piano per ${objectLabel('benessere', obj)}`;
    const entry = { t: nowIso(), object: obj, testo, quando: String(args.quando || args.data || args.orario || ''), note: args.note || '' };
    append(store, entry);
    return { ok: true, plan: entry, message: `Piano salvato per ${obj}${entry.quando ? ' (' + entry.quando + ')' : ''}.` };
  };
  handlers[`benessere.ricorda.${obj}`] = async ({ args = {} }) => {
    const r = addReminder(`benessere.${obj}`, { ...args, testo: args.testo || args.titolo || `Ricordati: ${objectLabel('benessere', obj)}` });
    if (!r) return { ok: false, error: 'Dimmi cosa ricordare ("testo") e quando ("quando").' };
    return { ok: true, reminder: r, message: `Promemoria salvato: ${r.testo}${r.quando ? ' (' + r.quando + ')' : ''}.` };
  };
  handlers[`benessere.traccia.${obj}`] = async ({ args = {} }) => {
    const val = args.valore ?? args.minuti ?? args.ore ?? args.testo ?? args.contenuto;
    if (val == null || val === '') {
      if (obj === 'tempo_pc' || obj === 'tempo_social') return { ok: false, error: 'ULTRON non legge il tempo di sistema: passami i minuti ("minuti") e li registro.' };
      return { ok: false, error: 'Dimmi cosa registrare ("valore" o "testo").' };
    }
    const entry = { t: nowIso(), object: obj, valore: val, data: String(args.data || today()) };
    append(store, entry);
    return { ok: true, entry, message: `Registrato per ${obj}: ${val} (${entry.data}).` };
  };
  handlers[`benessere.riassumi.${obj}`] = async () => {
    const rows = listStore(store);
    return { ok: true, count: rows.length, rows: rows.slice(-20), message: rows.length ? `${rows.length} voci per ${obj}. Ultima: ${rows[rows.length - 1].valore ?? rows[rows.length - 1].testo ?? ''}` : `Nessun dato per ${obj} ancora.` };
  };
  handlers[`benessere.suggerisci.${obj}`] = async () => {
    const tips = {
      pause_schermo: 'Fa una pausa di 5 minuti ogni 45-60 minuti davanti allo schermo.',
      postura: 'Porta lo schermo all altezza degli occhi e tieni la schiena dritta.',
      sonno: 'Cerca di dormire 7-8 ore e spegni gli schermi 30 minuti prima.',
      passeggiate: 'Cammina almeno 20 minuti al giorno.',
      stretching: 'Fai 5 minuti di stretching ogni ora di studio o lavoro.',
      lettura: 'Leggi 10-15 minuti al giorno, anche a voce bassa.',
      ordine_scrivania: 'Tieni sulla scrivania solo lo stretto necessario.',
      riposo_occhi: 'Guarda un punto lontano per 20 secondi ogni 20 minuti (regola 20-20-20).',
      tempo_pc: 'Usa pause regolari e non tenere il PC acceso di notte.',
      tempo_social: 'Fissa un limite giornaliero e disattiva le notifiche non urgenti.',
    };
    const rows = listStore(store);
    const s = { t: nowIso(), object: obj, suggerimento: tips[obj] || `Crea un obiettivo piccolo e misurabile per ${obj}.`, vociRegistrate: rows.length };
    append('benessere-suggerimenti', s);
    return { ok: true, suggestion: s.suggerimento, message: s.suggerimento };
  };
}

function objectLabel(cat, key) {
  const c = CATEGORIES.find(x => x.key === cat);
  const o = c && c.objects.find(x => x[0] === key);
  return o ? o[1] : key;
}
