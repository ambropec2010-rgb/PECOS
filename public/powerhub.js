// PowerHub ULTRON: pannello a 4 schede compatte nella dock destra per accedere a tutte le
// nuove funzioni (Parti 1-10) senza mai affollare l'interfaccia né coprire il Nucleo.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json());
const get = url => fetch(url).then(r => r.json());

let activeTab = 'ai';

function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('#ph-tabs button').forEach(b => b.classList.toggle('on', b.dataset.ph === tab));
  document.querySelectorAll('.ph-pane').forEach(p => { p.hidden = p.dataset.pane !== tab; });
  refreshTab(tab);
}

async function refreshTab(tab = activeTab) {
  if (tab === 'ai') {
    const [ol, bg] = await Promise.all([get('/api/ollama/models').catch(() => null), get('/api/budget').catch(() => null)]);
    const olBox = $('#ph-ollama-list');
    if (olBox && ol) {
      olBox.innerHTML = (ol.models || []).slice(0, 8).map(m =>
        `<div class="obs-row"><span>${esc(m.name)}</span><small>${m.sizeGB} GB</small></div>`,
      ).join('') || '<div class="obs-empty">Ollama non risponde</div>';
    }
    const bgEl = $('#ph-budget');
    if (bgEl && bg?.ok) bgEl.textContent = `Mese ${bg.month}: ${bg.calls} chiamate · $${bg.spentUsd} stimati${bg.limitUsd ? ` / $${bg.limitUsd}` : ''}`;
  } else if (tab === 'pc') {
    const [mc, cb, gm] = await Promise.all([
      get('/api/macros').catch(() => null),
      get('/api/clipboard').catch(() => null),
      get('/api/gaming').catch(() => null),
    ]);
    const mcBox = $('#ph-macros');
    if (mcBox && mc?.ok) {
      mcBox.innerHTML = (mc.macros || []).map(m =>
        `<button type="button" class="chip" data-run-macro="${esc(m.id)}">▶ ${esc(m.name)}</button>`,
      ).join('');
    }
    const cbBox = $('#ph-clip');
    if (cbBox && cb?.ok) {
      cbBox.innerHTML = (cb.items || []).slice(0, 6).map(x =>
        `<div class="obs-row"><span class="obs-name">${esc(x.text.slice(0, 52))}</span><button type="button" class="msg-act" data-copy-clip="${esc(x.text)}">⧉</button></div>`,
      ).join('') || '<div class="obs-empty">Appunti vuoti</div>';
    }
    const gmEl = $('#ph-gaming-st');
    if (gmEl && gm?.ok) gmEl.textContent = gm.active ? `Attiva${gm.detectedGame ? ` (${gm.detectedGame})` : ' (manuale)'}` : 'Spenta';
  } else if (tab === 'kb') {
    const [kb, fin] = await Promise.all([get('/api/kb').catch(() => null), get('/api/finance').catch(() => null)]);
    const kbEl = $('#ph-kb-st');
    if (kbEl && kb?.ok) kbEl.textContent = `${kb.folders.length} cartelle · ${kb.chunksCount} frammenti indicizzati`;
    const finEl = $('#ph-fin-st');
    if (finEl && fin?.ok) finEl.textContent = `${fin.month}: Spese €${fin.expenses} · Entrate €${fin.income} · Saldo €${fin.balance}`;
  } else if (tab === 'audit') {
    const [au, ce] = await Promise.all([get('/api/audit?limit=8').catch(() => null), get('/api/company-ext').catch(() => null)]);
    const auSt = $('#ph-audit-st');
    if (auSt && au?.ok) auSt.textContent = `Catena SHA-256: ${au.verify.intact ? 'INTEGRA ✓' : 'ALTERATA ⚠'} (${au.verify.entries} eventi)`;
    const auList = $('#ph-audit-list');
    if (auList && au?.ok) {
      auList.innerHTML = (au.entries || []).map(e =>
        `<div class="obs-row"><span>${esc(e.action)}</span><small>${e.ok ? 'OK' : 'ERR'} · ${esc(e.actor)}</small></div>`,
      ).join('') || '<div class="obs-empty">Nessun evento audit</div>';
    }
    const tplBox = $('#ph-co-tpls');
    if (tplBox && ce?.ok) {
      tplBox.innerHTML = (ce.templates || []).map(t =>
        `<button type="button" class="chip" data-co-tpl="${esc(t.id)}" title="${esc(t.description)}">${ce.appliedTemplate === t.id ? '✓ ' : ''}${esc(t.name)}</button>`,
      ).join('');
    }
  } else if (tab === 'pro') {
    const [cal, chars] = await Promise.all([
      get('/api/pro/calendar').catch(() => null),
      get('/api/pro/characters').catch(() => null),
    ]);
    const calEl = $('#pro-cal');
    if (calEl && cal?.ok) {
      calEl.innerHTML = Object.entries(cal.days || {}).map(([d, info]) => {
        const cls = info.messages > 0 || info.summaries.length ? ' on' : '';
        const tip = `${d}/${cal.month}: ${info.messages} msg${info.summaries.length ? ` · ${info.summaries[0].slice(0, 80)}` : ''}`;
        return `<span class="cal-day${cls}" title="${esc(tip)}">${d}</span>`;
      }).join('');
    }
    const chEl = $('#pro-chars');
    if (chEl && chars?.ok) {
      chEl.innerHTML = (chars.characters || []).slice(0, 6).map(c =>
        `<div class="obs-row"><span><b>${esc(c.name)}</b> (${esc(c.kind)})</span><button type="button" class="mx" data-ch-del="${esc(c.id)}">×</button></div>`,
      ).join('') || '<div class="obs-empty">Nessun personaggio salvato</div>';
    }
  }
}

function wirePowerHub() {
  const root = $('#sec-powerhub');
  if (!root) return;

  $('#ph-tabs')?.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-ph]');
    if (b) switchTab(b.dataset.ph);
  });

  // Podcast mattutino (#20)
  $('#ph-podcast-btn')?.addEventListener('click', async () => {
    const btn = $('#ph-podcast-btn');
    const out = $('#ph-podcast-out');
    btn.disabled = true;
    out.textContent = 'Genero il podcast del mattino…';
    try {
      const r = await post('/api/podcast', {});
      out.innerHTML = `<div>${esc(r.script || '')}</div>${r.audioUrl ? `<audio controls autoplay src="${esc(r.audioUrl)}" style="width:100%;margin-top:6px"></audio>` : ''}`;
    } catch { out.textContent = 'Errore podcast'; }
    finally { btn.disabled = false; }
  });

  // Traduttore rapido (#18)
  $('#ph-tr-btn')?.addEventListener('click', async () => {
    const txt = $('#ph-tr-in')?.value.trim();
    const to = $('#ph-tr-lang')?.value || 'en';
    const out = $('#ph-tr-out');
    if (!txt) return;
    out.textContent = 'Traduco…';
    const r = await post('/api/translate', { text: txt, to }).catch(() => ({ ok: false }));
    out.textContent = r.ok ? r.translated : (r.error || 'Errore traduzione');
  });

  // Ollama pull (#26)
  $('#ph-ol-pull-btn')?.addEventListener('click', async () => {
    const name = $('#ph-ol-name')?.value.trim();
    if (!name) return;
    const r = await post('/api/ollama/models', { op: 'pull', name }).catch(() => ({ ok: false }));
    const out = $('#ph-budget');
    if (out && r.message) out.textContent = r.message;
  });

  // Macro & Workspace (#44, #45)
  $('#ph-macros')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-run-macro]');
    if (!b) return;
    b.disabled = true;
    await post('/api/macros', { op: 'run', id: b.dataset.runMacro }).catch(() => {});
    b.disabled = false;
  });

  // Copia da Cronologia Appunti (#47)
  $('#ph-clip')?.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-copy-clip]');
    if (b) navigator.clipboard?.writeText(b.dataset.copyClip).catch(() => {});
  });

  // Gaming DND toggle (#49)
  $('#ph-gaming-btn')?.addEventListener('click', async () => {
    const cur = await get('/api/gaming').catch(() => ({ active: false }));
    await post('/api/gaming', { on: !cur.manual });
    refreshTab('pc');
  });

  // Git Summary (#78)
  $('#ph-git-btn')?.addEventListener('click', async () => {
    const out = $('#ph-git-out');
    const r = await get('/api/git?limit=5').catch(() => ({ ok: false }));
    out.textContent = r.ok ? `Branch: ${r.branch} · ${r.changedCount} mod. · Ultimo: ${r.commits?.[0]?.subject || '-'}` : (r.error || 'Git non trovato');
  });

  // Wake-on-LAN (#85)
  $('#ph-wol-btn')?.addEventListener('click', async () => {
    const mac = $('#ph-wol-mac')?.value.trim();
    const out = $('#ph-git-out');
    if (!mac) return;
    const r = await post('/api/wol', { mac }).catch(() => ({ ok: false }));
    out.textContent = r.ok ? `Magic Packet inviato a ${r.mac}` : (r.error || 'Errore WoL');
  });

  // KB RAG folder add & search (#31)
  $('#ph-kb-add')?.addEventListener('click', async () => {
    const folder = $('#ph-kb-dir')?.value.trim();
    if (!folder) return;
    await post('/api/kb', { op: 'add', folder }).catch(() => {});
    refreshTab('kb');
  });
  $('#ph-kb-search')?.addEventListener('click', async () => {
    const query = $('#ph-kb-q')?.value.trim();
    const out = $('#ph-kb-res');
    if (!query) return;
    const r = await post('/api/kb', { op: 'search', query }).catch(() => ({ hits: [] }));
    out.innerHTML = (r.hits || []).slice(0, 4).map(h =>
      `<div class="obs-row"><span><b>${esc(h.name)}:</b> ${esc(h.text.slice(0, 75))}…</span></div>`,
    ).join('') || '<div class="obs-empty">Nessun documento trovato</div>';
  });

  // Obsidian export & dedupe (#38, #39)
  $('#ph-obs-btn')?.addEventListener('click', () => { location.href = '/api/memory/obsidian'; });
  $('#ph-dedupe-btn')?.addEventListener('click', async () => {
    const r = await post('/api/memory/dedupe', {}).catch(() => ({ ok: false }));
    const el = $('#ph-kb-st');
    if (el && r.ok) el.textContent = `Memoria pulita: rimossi ${r.removed} duplicati (${r.count} fatti rimasti).`;
  });

  // Spese personali (#80)
  $('#ph-fin-add')?.addEventListener('click', async () => {
    const amount = Number($('#ph-fin-amt')?.value);
    const category = $('#ph-fin-cat')?.value.trim() || 'altro';
    const note = $('#ph-fin-note')?.value.trim() || '';
    if (!(amount > 0)) return;
    await post('/api/finance', { op: 'add', amount, category, note }).catch(() => {});
    if ($('#ph-fin-amt')) $('#ph-fin-amt').value = '';
    if ($('#ph-fin-note')) $('#ph-fin-note').value = '';
    refreshTab('kb');
  });

  // Template Company (#54) + Thumbnail ideas (#64)
  $('#ph-co-tpls')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-co-tpl]');
    if (!b) return;
    await post('/api/company-ext', { op: 'apply_template', id: b.dataset.coTpl }).catch(() => {});
    refreshTab('audit');
  });
  $('#ph-thumb-btn')?.addEventListener('click', async () => {
    const topic = $('#ph-thumb-in')?.value.trim();
    const out = $('#ph-thumb-out');
    if (!topic) return;
    const r = await post('/api/studio-ext', { op: 'thumbnails', topic }).catch(() => ({ variants: [] }));
    out.innerHTML = (r.variants || []).map(v =>
      `<div class="obs-row"><span><b>${esc(v.variant)}:</b> ${esc(v.headline)} — ${esc(v.sub)}</span></div>`,
    ).join('');
  });

  // --- Pro Suite Tab (#19, #27, #34, #37, #43, #55, #57, #67, #98) ---
  const proOut = msg => { const el = $('#pro-out'); if (el) el.textContent = msg; };
  $('#pro-board-btn')?.addEventListener('click', async () => {
    const topic = $('#pro-topic')?.value.trim();
    if (!topic) return;
    proOut('Convoco CFO, CMO, CTO e Direttore Creativo…');
    const r = await post('/api/pro/boardroom', { topic }).catch(() => ({ ok: false }));
    proOut(r.ok ? `${(r.opinions || []).map(o => `• ${o.role}: ${o.text}`).join('\n')}\n\nDECISIONE CEO:\n${r.decision}` : (r.error || 'Errore Boardroom'));
  });
  $('#pro-devil-btn')?.addEventListener('click', async () => {
    const idea = $('#pro-topic')?.value.trim();
    if (!idea) return;
    proOut('Cerco rischi nascosti e contromisure…');
    const r = await post('/api/pro/devils-advocate', { idea }).catch(() => ({ ok: false }));
    proOut(r.ok ? r.analysis : (r.error || 'Errore analisi'));
  });
  $('#pro-media')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-media]');
    if (!b) return;
    const r = await post('/api/pro/media', { action: b.dataset.media }).catch(() => ({ ok: false }));
    if (r.ok) proOut(`Media PC: ${b.dataset.media} inviato.`);
  });
  $('#pro-bench-btn')?.addEventListener('click', async () => {
    proOut('Benchmark dei modelli Ollama in corso…');
    const r = await post('/api/pro/benchmark', {}).catch(() => ({ ok: false }));
    proOut(r.ok ? (r.results || []).map(x => `${x.model}: ${x.ok ? `${x.tps} tok/s (${x.ms} ms)` : x.error}`).join('\n') : (r.error || 'Errore benchmark'));
  });
  $('#pro-prof-btn')?.addEventListener('click', async () => {
    const r = await get('/api/pro/profiler').catch(() => ({ ok: false }));
    const pr = r.profiler || {};
    proOut(r.ok ? `Turni: ${pr.turns || 0} · Media: ${pr.avgTotalMs || 0} ms · 1° token: ${pr.avgFirstTokenMs || 0} ms · Tool: ${pr.avgToolMs || 0} ms · ${pr.avgTps || 0} tok/s` : 'Profiler non disponibile');
  });
  $('#pro-org-prev')?.addEventListener('click', async () => {
    const dir = $('#pro-org-dir')?.value.trim() || '';
    const r = await post('/api/pro/organize', { dir, apply: false }).catch(() => ({ ok: false }));
    proOut(r.ok ? `Anteprima (${r.dir}): ${r.planned} file pronti da ordinare.\n${(r.items || []).slice(0, 8).map(i => `• ${i.name} → ${i.group}/`).join('\n')}` : (r.error || 'Errore'));
  });
  $('#pro-org-go')?.addEventListener('click', async () => {
    const dir = $('#pro-org-dir')?.value.trim() || '';
    const r = await post('/api/pro/organize', { dir, apply: true }).catch(() => ({ ok: false }));
    proOut(r.ok ? `Fatto! Spostati ${r.moved} file in sottocartelle ordinate.` : (r.error || 'Errore'));
  });
  $('#pro-meet-btn')?.addEventListener('click', async () => {
    const transcript = $('#pro-meet-in')?.value.trim();
    if (!transcript) return;
    proOut('Creo il verbale e gli Action Items…');
    const r = await post('/api/pro/meeting', { transcript }).catch(() => ({ ok: false }));
    proOut(r.ok ? r.minutes : (r.error || 'Errore verbale'));
  });
  $('#pro-ch-add')?.addEventListener('click', async () => {
    const name = $('#pro-ch-name')?.value.trim();
    const bio = $('#pro-ch-bio')?.value.trim();
    if (!name) return;
    await post('/api/pro/characters', { name, bio }).catch(() => {});
    if ($('#pro-ch-name')) $('#pro-ch-name').value = '';
    if ($('#pro-ch-bio')) $('#pro-ch-bio').value = '';
    refreshTab('pro');
  });
  $('#pro-chars')?.addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-ch-del]');
    if (!b) return;
    await post('/api/pro/characters', { op: 'remove', id: b.dataset.chDel }).catch(() => {});
    refreshTab('pro');
  });

  switchTab('ai');
}

window.ultronPowerHub = { refresh: () => refreshTab(activeTab), switchTab };
wirePowerHub();
