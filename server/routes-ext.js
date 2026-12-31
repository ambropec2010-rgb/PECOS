// Router HTTP modulare per le estensioni di ULTRON (Parti 1-10 della roadmap).
// Estratto da server.js per mantenere il file principale snello e manutenibile (#91).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as providers from '../lib/providers.js';
import * as budget from '../lib/budget.js';
import * as kb from '../lib/kb.js';
import * as memTools from '../lib/memory-tools.js';
import * as macros from '../lib/macros.js';
import * as clipboard from '../lib/clipboard.js';
import * as gaming from '../lib/gaming.js';
import * as companyExt from '../lib/company-ext.js';
import * as studioExt from '../lib/studio-ext.js';
import * as smarthome from '../lib/smarthome.js';
import * as gitTools from '../lib/git-tools.js';
import * as finance from '../lib/finance.js';
import * as wol from '../lib/wol.js';
import * as audit from '../lib/audit.js';
import * as automations from '../lib/automations.js';
import { listBackupFiles, restoreBackupFile } from '../lib/backup.js';

export async function handleExtRoutes(req, res, p, url, ctx) {
  const { json, readJson, memDir, root, shortsDir, ttsDir, ollamaUrl, st, guest, chatOnce, model, edge, company, studio, notifyEveryone, openApp, openUrl, automationHandlers, saveMemory, teamRunModel } = ctx;

  // #74: Webhook locale/Tailscale per attivare un'automazione con token segreto (memory/webhook-token)
  if (p.startsWith('/api/webhook/') && req.method === 'POST') {
    const tokenFile = path.join(memDir, 'webhook-token');
    let expected = '';
    try { expected = fs.readFileSync(tokenFile, 'utf8').trim(); } catch {}
    const given = decodeURIComponent(p.slice('/api/webhook/'.length));
    if (!expected || given !== expected) return json(res, 403, { ok: false, error: 'Token webhook non valido' }), true;
    const b = await readJson(req);
    const id = String(b.ruleId || b.id || '');
    const msg = String(b.text || b.message || 'Webhook ricevuto');
    if (id) {
      const r = await automations.runRuleNow(memDir, id, automationHandlers(), msg);
      audit.appendAudit(memDir, { actor: 'webhook', action: 'automation.run', target: id, ok: !!r.ok, detail: msg });
      return json(res, r.ok ? 200 : 400, r), true;
    }
    notifyEveryone(`Webhook: ${msg}`, 'automation');
    audit.appendAudit(memDir, { actor: 'webhook', action: 'notify', target: 'all', ok: true, detail: msg });
    return json(res, 200, { ok: true, message: msg }), true;
  }

  // #22: Provider AI multipli (OpenAI, Anthropic, Groq, OpenRouter, LM Studio)
  if (p === '/api/providers') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const r = providers.saveProvider(memDir, b.id, { apiKey: b.apiKey, baseUrl: b.baseUrl, enabled: b.enabled !== false });
      return json(res, r.ok ? 200 : 400, { ...r, providers: providers.providerStatus(memDir) }), true;
    }
    return json(res, 200, { ok: true, providers: providers.providerStatus(memDir) }), true;
  }

  // #29: Controllo budget e costi stimati API
  if (p === '/api/budget') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      return json(res, 200, { ok: true, ...budget.setBudgetLimit(memDir, b.limitUsd) }), true;
    }
    return json(res, 200, { ok: true, ...budget.budgetStatus(memDir) }), true;
  }

  // #26: Gestore modelli Ollama (elenco con dimensione, pull, delete)
  if (p === '/api/ollama/models') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const name = String(b.name || '').trim();
      if (!name) return json(res, 400, { ok: false, error: 'Specifica il nome del modello Ollama.' }), true;
      if (b.op === 'delete') {
        const r = await fetch(`${ollamaUrl}/api/delete`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) }).catch(e => ({ ok: false, statusText: e.message }));
        return json(res, r.ok ? 200 : 400, { ok: !!r.ok, deleted: name }), true;
      }
      if (b.op === 'pull') {
        // Avvia pull in background senza bloccare la richiesta HTTP.
        fetch(`${ollamaUrl}/api/pull`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, stream: false }) }).catch(() => {});
        return json(res, 200, { ok: true, started: true, message: `Download di "${name}" avviato su Ollama in background.` }), true;
      }
      return json(res, 400, { ok: false, error: 'Operazione Ollama sconosciuta' }), true;
    }
    try {
      const r = await fetch(`${ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(4000) });
      const j = r.ok ? await r.json() : { models: [] };
      const models = (j.models || []).map(m => ({
        name: m.name,
        sizeGB: Math.round((Number(m.size || 0) / 1073741824) * 10) / 10,
        family: m.details?.family || '',
        params: m.details?.parameter_size || '',
      }));
      return json(res, 200, { ok: true, models }), true;
    } catch (e) {
      return json(res, 200, { ok: false, models: [], error: e.message }), true;
    }
  }

  // #27: Confronto risposte A/B tra due modelli in parallelo
  if (p === '/api/ab-compare' && req.method === 'POST') {
    const b = await readJson(req);
    const prompt = String(b.prompt || '').trim();
    const mA = String(b.modelA || model).trim();
    const mB = String(b.modelB || model).trim();
    if (!prompt) return json(res, 400, { ok: false, error: 'Scrivi una domanda da confrontare.' }), true;
    const runOne = async m => {
      const t0 = Date.now();
      const r = await chatOnce(m, [{ role: 'user', content: prompt }], { options: { num_predict: 500 } });
      return { model: m, ms: Date.now() - t0, ok: !!r.ok, text: r.ok ? r.text : (r.error || 'Errore') };
    };
    const [a, bRes] = await Promise.all([runOne(mA), runOne(mB)]);
    return json(res, 200, { ok: true, prompt, results: [a, bRes] }), true;
  }

  // #18: Traduttore vocale/testuale rapido
  if (p === '/api/translate' && req.method === 'POST') {
    const b = await readJson(req);
    const text = String(b.text || '').trim();
    const to = String(b.to || 'en').trim();
    if (!text) return json(res, 400, { ok: false, error: 'Testo vuoto' }), true;
    const langName = { it: 'italiano', en: 'English', es: 'español', fr: 'français', de: 'Deutsch' }[to] || to;
    const r = await chatOnce(model, [{ role: 'user', content: `Traduci in ${langName} in modo naturale. Rispondi SOLO con la traduzione:\n\n${text}` }], { options: { temperature: 0.2, num_predict: 600 } });
    return json(res, r.ok ? 200 : 500, r.ok ? { ok: true, translated: r.text, to } : r), true;
  }

  // #20: Podcast mattutino audio sintetizzato con Edge TTS
  if (p === '/api/podcast' && req.method === 'POST') {
    const snap = company.snapshot();
    const facts = (st.mem?.facts || []).slice(-6).map(f => f.text).join('; ');
    const scriptPrompt = `Scrivi un breve notiziario audio del mattino in italiano (massimo 90 parole, tono caldo da radio personale, senza simboli né elenchi puntati). Dati: oggi è ${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}; compiti in attesa nella Company: ${snap.totals?.pending || 0}; fatti recenti utente: ${facts || 'nessuno'}.`;
    const r = await chatOnce(model, [{ role: 'user', content: scriptPrompt }], { options: { temperature: 0.7, num_predict: 260 } });
    const script = r.ok && r.text ? r.text : `Buongiorno! Oggi è ${new Date().toLocaleDateString('it-IT')}. Hai ${snap.totals?.pending || 0} attività in attesa nella tua Company. Buona giornata!`;
    const name = `podcast-${Date.now()}.mp3`;
    const outPath = path.join(ttsDir, name);
    const audioOk = edge.available() ? await edge.synth(script, 'it-IT-IsabellaNeural', outPath) : false;
    return json(res, 200, { ok: true, script, audioUrl: audioOk ? `/tts/${name}` : null }), true;
  }

  // #31: Base di conoscenza locale RAG su cartelle documenti
  if (p === '/api/kb') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add') return json(res, 200, kb.indexFolder(memDir, b.folder)), true;
      if (b.op === 'remove') return json(res, 200, kb.removeFolder(memDir, b.folder)), true;
      if (b.op === 'reindex') return json(res, 200, kb.reindexAll(memDir)), true;
      if (b.op === 'search') return json(res, 200, { ok: true, hits: kb.searchKb(memDir, b.query, 6) }), true;
      return json(res, 400, { ok: false, error: 'Operazione KB sconosciuta' }), true;
    }
    const q = url.searchParams.get('q') || '';
    return json(res, 200, { ok: true, ...kb.kbStatus(memDir), ...(q ? { hits: kb.searchKb(memDir, q, 6) } : {}) }), true;
  }

  // #38, #39, #97: Export Obsidian, Pulizia duplicati memoria, Ripristino selettivo backup
  if (p === '/api/memory/obsidian') {
    const bmFile = path.join(path.dirname(st.memFile), 'bookmarks.json');
    let bookmarks = [];
    try { bookmarks = JSON.parse(fs.readFileSync(bmFile, 'utf8')); } catch {}
    const md = memTools.exportObsidianMarkdown({ facts: st.mem?.facts || [], journal: st.journal || [], bookmarks });
    res.writeHead(200, { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': 'attachment; filename="ultron-memoria.md"' });
    return res.end(md), true;
  }
  if (p === '/api/memory/dedupe' && req.method === 'POST') {
    const r = memTools.dedupeFacts(st.mem?.facts || []);
    st.mem.facts = r.kept;
    saveMemory(st);
    return json(res, 200, { ok: true, removed: r.removed, count: r.kept.length }), true;
  }
  if (p === '/api/memory/backup-files') {
    if (guest) return json(res, 403, { ok: false, error: 'Riservato al proprietario' }), true;
    if (req.method === 'POST') {
      const b = await readJson(req);
      const r = restoreBackupFile(memDir, b.day, b.file);
      audit.appendAudit(memDir, { actor: 'owner', action: 'backup.restore_file', target: `${b.day}/${b.file}`, ok: !!r.ok });
      return json(res, r.ok ? 200 : 400, r), true;
    }
    const day = url.searchParams.get('day') || '';
    return json(res, 200, { ok: true, day, files: listBackupFiles(memDir, day) }), true;
  }

  // #44 & #45: Macro registrabili e Workspace intelligenti
  if (p === '/api/macros') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add') return json(res, 200, macros.saveMacro(memDir, b)), true;
      if (b.op === 'remove') return json(res, 200, macros.removeMacro(memDir, b.id)), true;
      if (b.op === 'run') {
        const r = await macros.runMacro(memDir, b.id || b.name, { openApp, openUrl, notify: m => notifyEveryone(m, 'macro') });
        return json(res, r.ok ? 200 : 400, r), true;
      }
      return json(res, 400, { ok: false, error: 'Operazione macro sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, macros: macros.listMacros(memDir) }), true;
  }

  // #47: Cronologia appunti
  if (p === '/api/clipboard') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'clear') { clipboard.clearClipboardHistory(); return json(res, 200, { ok: true, items: [] }), true; }
      if (b.op === 'push') { clipboard.pushClipboard(b.text); return json(res, 200, { ok: true, items: clipboard.listClipboard() }), true; }
    }
    return json(res, 200, { ok: true, items: clipboard.listClipboard(url.searchParams.get('q') || '') }), true;
  }

  // #49: Modalita' Gaming / Non disturbare
  if (p === '/api/gaming') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      return json(res, 200, { ok: true, ...gaming.setGamingManual(!!b.on) }), true;
    }
    return json(res, 200, { ok: true, ...(await gaming.detectGamesOnce()) }), true;
  }

  // #51, #54, #55: Estensioni Company (Handoff, Template azienda, Agenti personalizzati)
  if (p === '/api/company-ext') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add_agent') return json(res, 200, companyExt.addCustomAgent(memDir, b)), true;
      if (b.op === 'remove_agent') return json(res, 200, companyExt.removeCustomAgent(memDir, b.key)), true;
      if (b.op === 'apply_template') {
        const r = companyExt.applyTemplate(memDir, b.id, (dept, goal) => company.setDeptGoal?.(dept, goal));
        return json(res, r.ok ? 200 : 400, r), true;
      }
      if (b.op === 'handoff') {
        const r = await companyExt.runHandoff(b.steps, reqStep => company.assign(reqStep, teamRunModel));
        return json(res, r.ok ? 200 : 400, r), true;
      }
      return json(res, 400, { ok: false, error: 'Operazione company-ext sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, ...companyExt.extStatus(memDir) }), true;
  }

  // #61, #62, #64, #66: Estensioni Studio Video AI
  if (p === '/api/studio-ext') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'save_preset') return json(res, 200, studioExt.saveCharacterPreset(memDir, b)), true;
      if (b.op === 'remove_preset') return json(res, 200, studioExt.removeCharacterPreset(memDir, b.id)), true;
      if (b.op === 'batch_add') {
        const r = studioExt.enqueueBatch(memDir, b.items);
        if (r.ok && !studio.status().active) {
          const next = studioExt.popNextBatch(memDir);
          if (next) studio.start(next);
        }
        return json(res, r.ok ? 200 : 400, r), true;
      }
      if (b.op === 'batch_clear') return json(res, 200, studioExt.clearDoneBatch(memDir)), true;
      if (b.op === 'thumbnails') return json(res, 200, { ok: true, variants: studioExt.buildThumbnailIdeas(b.topic) }), true;
      return json(res, 400, { ok: false, error: 'Operazione studio-ext sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, ...studioExt.studioExtStatus(memDir, shortsDir) }), true;
  }

  // #75: Smart Home (Home Assistant)
  if (p === '/api/smarthome') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'config') return json(res, 200, smarthome.saveSmartHome(memDir, b)), true;
      if (b.op === 'call') return json(res, 200, await smarthome.callSmartHome(memDir, b)), true;
      return json(res, 400, { ok: false, error: 'Operazione smarthome sconosciuta' }), true;
    }
    const cfg = smarthome.loadSmartHome(memDir);
    const states = cfg.configured ? await smarthome.listSmartHomeStates(memDir) : { entities: [] };
    return json(res, 200, { ok: true, configured: cfg.configured, url: cfg.url, entities: states.entities || [] }), true;
  }

  // #78: Assistente Git locale
  if (p === '/api/git') {
    return json(res, 200, await gitTools.gitSummary(root, { limit: Number(url.searchParams.get('limit')) || 10 })), true;
  }

  // #80: Budget Tracker spese personali
  if (p === '/api/finance') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add') return json(res, 200, finance.addExpense(memDir, b)), true;
      if (b.op === 'remove') return json(res, 200, finance.removeExpense(memDir, b.id)), true;
      if (b.op === 'budget') return json(res, 200, finance.setMonthlyBudget(memDir, b.amount)), true;
      return json(res, 400, { ok: false, error: 'Operazione finance sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, ...finance.financeSummary(memDir, url.searchParams.get('month') || undefined) }), true;
  }

  // #85: Wake-on-LAN
  if (p === '/api/wol' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await wol.sendWakeOnLan(b.mac, { address: b.address, port: b.port });
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #96: Audit Log immutabile SHA-256
  if (p === '/api/audit') {
    const verify = audit.verifyAuditChain(memDir);
    const entries = audit.queryAudit(memDir, {
      actor: url.searchParams.get('actor') || '',
      action: url.searchParams.get('action') || '',
      onlyErrors: url.searchParams.get('errors') === '1',
      limit: Math.min(200, Number(url.searchParams.get('limit')) || 60),
    });
    return json(res, 200, { ok: true, verify, entries }), true;
  }

  // #74: Genera o legge lo stato del token webhook
  if (p === '/api/webhook-config') {
    const tokenFile = path.join(memDir, 'webhook-token');
    if (req.method === 'POST') {
      const tok = crypto.randomBytes(16).toString('hex');
      fs.writeFileSync(tokenFile, tok, { mode: 0o600 });
      return json(res, 200, { ok: true, token: tok, path: `/api/webhook/${tok}` }), true;
    }
    let set = false;
    try { set = !!fs.readFileSync(tokenFile, 'utf8').trim(); } catch {}
    return json(res, 200, { ok: true, configured: set }), true;
  }

  return false;
}
