// Modalita' Self-Doctor (#100): diagnosi completa di ULTRON + auto-riparazione sicura.
// Controlla Node, SQLite FTS5, Ollama, Whisper, ffmpeg, integrita' dei file JSON in memory/,
// freschezza dei backup cifrati e stato dei plugin.
import fs from 'node:fs';
import path from 'node:path';
import { checkTools } from './health.js';
import { sqliteAvailable } from './db.js';
import { listBackups, backupMemory } from './backup.js';

const JSON_FILES = ['memory.json', 'company.json', 'prefs.json', 'gui.json', 'automations.json', 'devices.json', 'mcp.json'];

export async function runDoctor({ memDir, ollamaUrl, model, pluginsCount = 0 } = {}) {
  const checks = [];
  const add = (key, label, ok, detail, fix = '') => checks.push({ key, label, ok: !!ok, detail: String(detail || ''), fix: String(fix || '') });

  // 1. Versione Node.js e SQLite FTS5
  const nodeMajor = parseInt(process.versions.node.split('.')[0], 10) || 0;
  add('node', 'Node.js', nodeMajor >= 20, `v${process.versions.node}`, nodeMajor < 20 ? 'Aggiorna Node.js alla versione 20 o superiore.' : '');
  add('sqlite', 'SQLite locale (FTS5)', sqliteAvailable(), sqliteAvailable() ? 'Attivo (node:sqlite integrato)' : 'Non disponibile su questa versione di Node (usa fallback JSON)', '');

  // 2. Strumenti esterni (Ollama, ffmpeg, Python, Whisper, voci)
  try {
    const h = await checkTools({ ollamaUrl, model });
    for (const t of h.tools || []) {
      add(`tool_${t.key}`, t.label, t.ok, t.detail || (t.ok ? 'OK' : 'Non trovato'), t.ok ? '' : (t.repair || ''));
    }
  } catch (e) {
    add('tools', 'Controllo strumenti', false, e.message);
  }

  // 3. Integrita' JSON in memory/
  if (memDir && fs.existsSync(memDir)) {
    const broken = [];
    for (const name of JSON_FILES) {
      const f = path.join(memDir, name);
      if (!fs.existsSync(f)) continue;
      try { JSON.parse(fs.readFileSync(f, 'utf8')); }
      catch { broken.push(name); }
    }
    add('json_integrity', 'Integrità file memoria', broken.length === 0,
      broken.length ? `File corrotti: ${broken.join(', ')}` : 'Tutti i file JSON sono validi',
      broken.length ? 'Ripristina dall\'ultimo backup cifrato nel pannello Memoria.' : '');

    // 4. Backup cifrato recente
    const bks = listBackups(memDir);
    const today = new Date().toLocaleDateString('sv-SE');
    const fresh = bks.length > 0 && bks[0] === today;
    add('backup', 'Backup cifrato giornaliero', bks.length > 0,
      fresh ? `Aggiornato oggi (${bks[0]}, ${bks.length} copie)` : bks.length ? `Ultimo backup: ${bks[0]}` : 'Nessun backup ancora creato',
      bks.length ? '' : 'Esegui "Ripara ora" per creare subito il primo backup cifrato.');
  }

  // 5. Plugin locali
  add('plugins', 'Plugin locali (plugins/)', true, `${pluginsCount} plugin caricati`);

  const okCount = checks.filter(c => c.ok).length;
  const score = checks.length ? Math.round((okCount / checks.length) * 100) : 100;
  return {
    ok: true,
    score,
    healthy: score >= 80,
    okCount,
    total: checks.length,
    checks,
    checkedAt: Date.now(),
  };
}

// Auto-riparazione sicura: crea cartelle mancanti, ripulisce .tmp residui, forza un backup cifrato.
export function autoRepair({ memDir, pluginsDir } = {}) {
  const actions = [];
  if (memDir) {
    fs.mkdirSync(memDir, { recursive: true });
    let cleaned = 0;
    for (const f of fs.readdirSync(memDir)) {
      if (f.endsWith('.tmp')) {
        try { fs.rmSync(path.join(memDir, f), { force: true }); cleaned++; } catch {}
      }
    }
    if (cleaned) actions.push(`Rimossi ${cleaned} file temporanei residui`);
    const bk = backupMemory(memDir, { force: true });
    if (bk.ok) actions.push(`Backup cifrato aggiornato (${bk.files} file, ${bk.day})`);
  }
  if (pluginsDir && !fs.existsSync(pluginsDir)) {
    fs.mkdirSync(pluginsDir, { recursive: true });
    actions.push('Creata cartella plugins/');
  }
  return { ok: true, actions };
}
