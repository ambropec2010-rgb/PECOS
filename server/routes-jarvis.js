// Router HTTP modulare per tutte le funzioni JARVIS & Vita Quotidiana (101-130).
import path from 'node:path';
import * as tutor from '../lib/tutor.js';
import * as codeReview from '../lib/code-review.js';
import * as jumpcut from '../lib/jumpcut.js';
import * as creator from '../lib/creator-tools.js';
import * as life from '../lib/life.js';
import * as protocols from '../lib/protocols.js';
import * as dream from '../lib/dream.js';
import * as story from '../lib/stats-story.js';
import * as gaming from '../lib/gaming.js';
import * as smarthome from '../lib/smarthome.js';
import * as macros from '../lib/macros.js';
import * as automations from '../lib/automations.js';
import * as plugins from '../lib/plugins.js';

export async function handleJarvisRoutes(req, res, p, url, ctx) {
  const { json, readJson, memDir, root, shortsDir, pluginsDir, ownerState, company, studio, chatOnce, model, notifyEveryone, broadcast, setVolume, setPersona, saveMemory, openApp, openUrl } = ctx;

  // #109: Tutor & Flashcard
  if (p === '/api/jarvis/flashcards') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add') return json(res, 200, tutor.addCard(memDir, b)), true;
      if (b.op === 'review') return json(res, 200, tutor.reviewCard(memDir, b.id, { correct: b.correct !== false })), true;
      if (b.op === 'remove') return json(res, 200, tutor.removeCard(memDir, b.id)), true;
      return json(res, 400, { ok: false, error: 'Operazione flashcard sconosciuta' }), true;
    }
    const due = url.searchParams.get('due') === '1';
    return json(res, 200, due ? { ok: true, cards: tutor.dueCards(memDir) } : { ok: true, ...tutor.listCards(memDir) }), true;
  }

  // #110: Code Reviewer pre-commit
  if (p === '/api/jarvis/review') {
    return json(res, 200, await codeReview.reviewRepo(root)), true;
  }

  // #114: Auto Jump-Cut video (shorts/)
  if (p === '/api/jarvis/jumpcut' && req.method === 'POST') {
    const b = await readJson(req);
    const name = path.basename(String(b.file || '').trim());
    if (!name) return json(res, 400, { ok: false, error: 'Specifica il nome del video in shorts/' }), true;
    const full = path.join(shortsDir, name);
    const r = await jumpcut.autoJumpCut(full, { noiseDb: Number(b.noiseDb) || -32, minSilenceSec: Number(b.minSilenceSec) || 0.55 });
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #118: Banca delle Idee vocale
  if (p === '/api/jarvis/ideas') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      if (b.op === 'add') return json(res, 200, creator.addIdea(memDir, b)), true;
      if (b.op === 'remove') return json(res, 200, creator.removeIdea(memDir, b.id)), true;
      return json(res, 400, { ok: false, error: 'Operazione idee sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, ideas: creator.listIdeas(memDir) }), true;
  }

  // #116: Simulatore 3 Commentatori pre-pubblicazione
  if (p === '/api/jarvis/simulate' && req.method === 'POST') {
    const b = await readJson(req);
    const r = await creator.simulateViewers(b, prompt => chatOnce(model, [{ role: 'user', content: prompt }], { options: { temperature: 0.7, num_predict: 320 } }));
    return json(res, r.ok ? 200 : 400, r), true;
  }

  // #121, #122, #124: Vita Quotidiana (Abbonamenti, Lista Spesa, Habit Tracker)
  if (p === '/api/jarvis/life') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const op = String(b.op || '');
      if (op === 'sub_add') return json(res, 200, life.addSubscription(memDir, b)), true;
      if (op === 'sub_remove') return json(res, 200, life.removeSubscription(memDir, b.id)), true;
      if (op === 'shop_add') return json(res, 200, life.addShoppingItem(memDir, b)), true;
      if (op === 'shop_toggle') return json(res, 200, life.toggleShoppingItem(memDir, b.id)), true;
      if (op === 'shop_clear') return json(res, 200, life.clearDoneShopping(memDir)), true;
      if (op === 'habit_add') return json(res, 200, life.addHabit(memDir, b)), true;
      if (op === 'habit_check') return json(res, 200, life.checkHabit(memDir, b.id || b.name)), true;
      if (op === 'habit_remove') return json(res, 200, life.removeHabit(memDir, b.id)), true;
      return json(res, 400, { ok: false, error: 'Operazione life sconosciuta' }), true;
    }
    return json(res, 200, { ok: true, ...life.lifeSnapshot(memDir) }), true;
  }

  // #125: Protocolli di Emergenza (Privacy, Casa, Lavoro, Cinema)
  if (p === '/api/jarvis/protocol') {
    if (req.method === 'POST') {
      const b = await readJson(req);
      const r = await protocols.runProtocol(b.id || b.name, {
        setGaming: on => gaming.setGamingManual(on),
        setVolume,
        setPersona,
        broadcast,
        notify: msg => notifyEveryone(msg, 'protocol'),
        smartHome: args => smarthome.callSmartHome(memDir, args),
        runMacro: id => macros.runMacro(memDir, id, { openApp, openUrl, notify: m => notifyEveryone(m, 'macro') }),
      });
      return json(res, r.ok ? 200 : 400, r), true;
    }
    return json(res, 200, { ok: true, protocols: protocols.PROTOCOLS }), true;
  }

  // #129: Modalita' Dream / Manutenzione Notturna
  if (p === '/api/jarvis/dream') {
    if (req.method === 'POST') {
      const r = await dream.runDreamCycle({ memDir, pluginsDir, ownerState, saveMemoryFn: saveMemory });
      return json(res, 200, r), true;
    }
    return json(res, 200, { ok: true, last: dream.lastDreamReport(memDir) }), true;
  }

  // #23: Modalita' "Piano prima di agire" (Plan Mode)
  if (p === '/api/jarvis/plan' && req.method === 'POST') {
    const b = await readJson(req);
    const prompt = String(b.prompt || '').trim().slice(0, 1200);
    if (!prompt) return json(res, 400, { ok: false, error: 'Scrivi un obiettivo da pianificare.' }), true;
    const sys = 'Sei l\'architetto di ULTRON. Rispondi SOLO con JSON valido: {"goal":"...","steps":[{"title":"breve titolo passo","detail":"dettaglio concreto in 1 frase"}]}. Genera tra 3 e 6 passi chiari, ordinati e pratici in italiano.';
    const r = await chatOnce(model, [{ role: 'system', content: sys }, { role: 'user', content: prompt }], { options: { temperature: 0.25, num_predict: 500 } });
    let steps = [];
    let goal = prompt;
    if (r?.ok && r.text) {
      const m = r.text.match(/\{[\s\S]*\}/);
      if (m) {
        try {
          const j = JSON.parse(m[0]);
          if (typeof j.goal === 'string' && j.goal.trim()) goal = j.goal.trim().slice(0, 180);
          if (Array.isArray(j.steps)) {
            steps = j.steps
              .filter(x => x && typeof x.title === 'string' && x.title.trim())
              .slice(0, 7)
              .map(x => ({ title: x.title.trim().slice(0, 100), detail: String(x.detail || '').trim().slice(0, 180) }));
          }
        } catch {}
      }
    }
    if (!steps.length) {
      steps = [
        { title: 'Analizza richiesta e contesto', detail: prompt.slice(0, 120) },
        { title: 'Esegui l\'operazione principale', detail: 'Usa i tool o le skill adatte con controllo sicurezza' },
        { title: 'Verifica il risultato e riepiloga', detail: 'Controlla l\'esito e conferma all\'utente' },
      ];
    }
    return json(res, 200, { ok: true, goal, steps }), true;
  }

  // #130: Storia di ULTRON (Livelli, XP, Medaglie)
  if (p === '/api/jarvis/story') {
    const s = story.buildUltronStory({
      memDir,
      ownerState,
      companySnap: company.snapshot(),
      studioSnap: studio.status(),
      automationsCount: automations.listRules(memDir).rules.length,
      pluginsCount: plugins.status().count,
      habitsCount: life.listHabits(memDir).length,
    });
    return json(res, 200, s), true;
  }

  return false;
}
