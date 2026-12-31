// Router HTTP modulare per la Pro Suite (#17, #19, #27, #34, #37, #43, #55, #57, #67, #74, #98).
import path from 'node:path';
import { execFile } from 'node:child_process';
import * as pro from '../lib/pro-suite.js';
import * as metrics from '../lib/metrics.js';

function runMediaKeyWin(action) {
  const codes = { play: 179, next: 176, prev: 177, mute: 173, vol_up: 175, vol_down: 174 };
  const vk = codes[action];
  if (!vk) return Promise.resolve({ ok: false, error: 'Azione media sconosciuta' });
  const ps = `$s=New-Object -ComObject WScript.Shell; $s.SendKeys([char]${vk})`;
  return new Promise(resolve => {
    execFile('powershell', ['-NoProfile', '-Command', ps], { windowsHide: true, timeout: 4000 }, err => {
      resolve(err ? { ok: false, error: err.message } : { ok: true, action });
    });
  });
}

export async function handleProRoutes(req, res, p, url, ctx) {
  const { json, readJson, memDir, workspaceDir, ollamaUrl, ownerState, chatOnce, model, isWin } = ctx;

  // #17 Valutazioni agenti (1-5 stelle)
  if (p === '/api/pro/ratings') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const r = pro.rateAgent(memDir, b);
      return json(res, r.ok ? 200 : 400, r), true;
    }
    return json(res, 200, { ok: true, ...pro.ratingSummary(memDir) }), true;
  }

  // #19 CEO Boardroom (4 Direttori + sintesi CEO)
  if (p === '/api/pro/boardroom' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await pro.runBoardroom(b.topic, prompt => chatOnce(model, [{ role: 'user', content: prompt }], { options: { temperature: 0.55, num_predict: 260 } }));
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #27 Verbale riunione / lezione
  if (p === '/api/pro/meeting' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await pro.summarizeMeeting(b.transcript, prompt => chatOnce(model, [{ role: 'user', content: prompt }], { options: { temperature: 0.25, num_predict: 650 } }));
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #37 Avvocato del Diavolo
  if (p === '/api/pro/devils-advocate' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await pro.runDevilsAdvocate(b.idea, prompt => chatOnce(model, [{ role: 'user', content: prompt }], { options: { temperature: 0.5, num_predict: 450 } }));
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #34 Benchmark locale modelli Ollama
  if (p === '/api/pro/benchmark' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await pro.benchmarkOllama(ollamaUrl, b.models);
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #43 Calendario mensile Diario
  if (p === '/api/pro/calendar') {
    const y = url.searchParams.get('year');
    const m = url.searchParams.get('month');
    const r = pro.buildJournalCalendar(ownerState?.journal, ownerState?.log, y, m);
    return json(res, 200, r), true;
  }

  // #55 Organizzatore cartelle (anteprima sicura o esecuzione)
  if (p === '/api/pro/organize' && req.method === 'POST') {
    const b = await readJson(req);
    const dir = String(b.dir || '').trim() || workspaceDir;
    const r = pro.organizeFolder(path.resolve(dir), { apply: !!b.apply });
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #57 Controlli Media di sistema
  if (p === '/api/pro/media' && req.method === 'POST') {
    const b = await readJson(req);
    if (!isWin) return json(res, 400, { ok: false, error: 'Controllo media rapido disponibile su Windows.' }), true;
    const r = await runMediaKeyWin(String(b.action || ''));
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #67 Character Bible Studio Video AI
  if (p === '/api/pro/characters') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'remove') return json(res, 200, pro.removeCharacter(memDir, b.id)), true;
      const r = pro.saveCharacter(memDir, b);
      return json(res, r.ok ? 200 : 400, r), true;
    }
    return json(res, 200, { ok: true, characters: pro.listCharacters(memDir) }), true;
  }

  // #74 Monitor prezzi prodotti
  if (p === '/api/pro/prices') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'remove') return json(res, 200, pro.removePriceWatch(memDir, b.id)), true;
      const r = pro.addPriceWatch(memDir, b);
      return json(res, r.ok ? 200 : 400, r), true;
    }
    return json(res, 200, { ok: true, items: pro.listPrices(memDir) }), true;
  }

  // #98 Telemetria & Latency Profiler
  if (p === '/api/pro/profiler') {
    const snap = metrics.snapshot ? metrics.snapshot() : {};
    return json(res, 200, { ok: true, profiler: snap }), true;
  }

  return false;
}
