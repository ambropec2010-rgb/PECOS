// Grafo Costellazione della Memoria (#32): visualizza fatti, diario e segnalibri come nodi
// interattivi raggruppati per argomento, con ricerca live, ispezione e azioni rapide.

const $ = s => document.querySelector(s);

const CLUSTERS = [
  { key: 'progetti', label: 'Progetti & Codice', color: '#7fe3ee', re: /codice|sito|app|progett|server|github|node|python|ultron|bug|script/i },
  { key: 'youtube', label: 'YouTube & Video', color: '#ffb733', re: /youtube|video|short|canale|miniatura|montagg|studio|creator|tiktok/i },
  { key: 'finanza', label: 'Finanza & Lavoro', color: '#a6e22e', re: /euro|soldi|spes|budget|fattur|client|lavoro|azienda|email|mail/i },
  { key: 'preferenze', label: 'Preferenze & Stile', color: '#ff6fb5', re: /mi piace|odio|prefer|colore|tema|voce|stile|chiamami|nome/i },
  { key: 'persone', label: 'Persone & Eventi', color: '#ff8f3a', re: /amico|mamma|papà|famiglia|appuntament|compleann|riunion|chiamat/i },
  { key: 'diario', label: 'Diario', color: '#b48eff', re: /^$/ },
  { key: 'segnalibri', label: 'Segnalibri ★', color: '#ffcf4d', re: /^$/ },
  { key: 'generale', label: 'Memoria Generale', color: '#5ef2ff', re: /.*/ },
];

function pickCluster(kind, text) {
  if (kind === 'journal') return CLUSTERS.find(c => c.key === 'diario');
  if (kind === 'bookmark') return CLUSTERS.find(c => c.key === 'segnalibri');
  for (const c of CLUSTERS) {
    if (c.key === 'diario' || c.key === 'segnalibri') continue;
    if (c.re.test(text)) return c;
  }
  return CLUSTERS[CLUSTERS.length - 1];
}

let open = false;
let raf = 0;
let nodes = [];
let edges = [];
let selected = null;
let hovered = null;
let query = '';
let cam = { x: 0, y: 0, zoom: 1, drag: false, moved: false, px: 0, py: 0 };

async function loadData() {
  const [mem, bm] = await Promise.all([
    fetch('/api/memory', { cache: 'no-store' }).then(r => r.json()).catch(() => ({})),
    fetch('/api/bookmarks', { cache: 'no-store' }).then(r => r.json()).catch(() => ({})),
  ]);
  const facts = Array.isArray(mem.facts) ? mem.facts : [];
  const journal = Array.isArray(mem.journal) ? mem.journal.slice(-24) : [];
  const bookmarks = Array.isArray(bm.bookmarks) ? bm.bookmarks.slice(0, 24) : [];

  nodes = [];
  edges = [];
  const root = { id: 'root', kind: 'root', label: 'ULTRON', text: `${facts.length} fatti · ${journal.length} voci diario · ${bookmarks.length} segnalibri`, color: '#ff3b3b', x: 0, y: 0, r: 22, phase: 0 };
  nodes.push(root);

  const byCluster = new Map();
  const pushItem = (kind, item) => {
    const text = String(item.text || item.summary || '').trim();
    if (!text) return;
    const cl = pickCluster(kind, text);
    if (!byCluster.has(cl.key)) byCluster.set(cl.key, { cl, items: [] });
    byCluster.get(cl.key).items.push({ kind, id: item.id, text, time: item.time || item.t || Date.now(), cl });
  };
  for (const f of facts) pushItem('fact', f);
  for (const j of journal) pushItem('journal', j);
  for (const b of bookmarks) pushItem('bookmark', b);

  const groups = [...byCluster.values()];
  groups.forEach((g, gi) => {
    const ang = (gi / Math.max(1, groups.length)) * Math.PI * 2 - Math.PI / 2;
    const dist = 148;
    const hx = Math.cos(ang) * dist;
    const hy = Math.sin(ang) * dist;
    const hub = {
      id: `hub:${g.cl.key}`, kind: 'hub', label: g.cl.label,
      text: `${g.items.length} elementi in "${g.cl.label}"`,
      color: g.cl.color, x: hx, y: hy, bx: hx, by: hy, r: 13, phase: gi * 1.1,
    };
    nodes.push(hub);
    edges.push({ a: root, b: hub, color: g.cl.color, alpha: 0.35 });

    const spread = Math.min(Math.PI * 0.9, 0.35 + g.items.length * 0.14);
    g.items.forEach((it, ii) => {
      const frac = g.items.length === 1 ? 0 : (ii / (g.items.length - 1)) - 0.5;
      const a2 = ang + frac * spread;
      const d2 = 76 + (ii % 3) * 34;
      const nx = hx + Math.cos(a2) * d2;
      const ny = hy + Math.sin(a2) * d2;
      const n = {
        id: `${it.kind}:${it.id ?? ii}`, kind: it.kind, rawId: it.id,
        cluster: g.cl.label, label: it.text.slice(0, 26), text: it.text,
        time: it.time, color: g.cl.color, x: nx, y: ny, bx: nx, by: ny,
        r: it.kind === 'bookmark' ? 7.5 : 6.2, phase: gi * 2 + ii * 0.7,
      };
      nodes.push(n);
      edges.push({ a: hub, b: n, color: g.cl.color, alpha: 0.24 });
    });
  });

  const stat = $('#mg-stat');
  if (stat) stat.textContent = `${facts.length} fatti · ${journal.length} diario · ${bookmarks.length} segnalibri`;
  renderInspector(selected);
}

function renderInspector(node) {
  const box = $('#mg-info');
  if (!box) return;
  if (!node) {
    box.innerHTML = '<div class="mg-hint">Clicca un nodo della costellazione per leggere il ricordo, copiarlo o chiederlo a ULTRON.</div>';
    return;
  }
  const dt = node.time ? new Date(node.time).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  box.innerHTML = `
    <div class="mg-info-head">
      <span class="mg-dot" style="background:${node.color}"></span>
      <b>${esc(node.cluster || node.label)}</b>
      <small>${esc(dt)}</small>
    </div>
    <p class="mg-info-text">${esc(node.text)}</p>
    <div class="mg-info-actions">
      <button type="button" class="btn" id="mg-copy">Copia</button>
      <button type="button" class="btn" id="mg-ask">Chiedi a ULTRON</button>
      ${node.kind === 'fact' && node.rawId != null ? '<button type="button" class="btn danger" id="mg-del">Dimentica</button>' : ''}
    </div>
  `;
  $('#mg-copy')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(node.text).catch(() => {});
  });
  $('#mg-ask')?.addEventListener('click', () => {
    closeGraph();
    const inp = $('#input');
    if (inp) {
      inp.value = `Approfondisci questo ricordo: "${node.text.slice(0, 140)}"`;
      inp.focus();
    }
  });
  $('#mg-del')?.addEventListener('click', async () => {
    await fetch(`/api/memory/fact/${encodeURIComponent(node.rawId)}`, { method: 'DELETE' }).catch(() => {});
    selected = null;
    await loadData();
  });
}

function screenToWorld(canvas, sx, sy) {
  return {
    x: (sx - canvas.width / 2 - cam.x) / cam.zoom,
    y: (sy - canvas.height / 2 - cam.y) / cam.zoom,
  };
}

function draw(now) {
  if (!open) return;
  raf = requestAnimationFrame(draw);
  const canvas = $('#mg-canvas');
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(300, Math.floor(canvas.clientWidth * dpr));
  const ch = Math.max(240, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const g = canvas.getContext('2d');
  const t = now * 0.001;

  g.clearRect(0, 0, cw, ch);
  // Sfondo stellato profondo
  const bg = g.createRadialGradient(cw / 2, ch / 2, 10, cw / 2, ch / 2, Math.max(cw, ch) * 0.7);
  bg.addColorStop(0, '#091524');
  bg.addColorStop(1, '#02050c');
  g.fillStyle = bg;
  g.fillRect(0, 0, cw, ch);

  const q = query.trim().toLowerCase();
  for (const n of nodes) {
    if (n.bx != null) {
      n.x = n.bx + Math.sin(t * 0.6 + n.phase) * 4.5;
      n.y = n.by + Math.cos(t * 0.5 + n.phase * 1.2) * 4.5;
    }
  }

  g.save();
  g.translate(cw / 2 + cam.x, ch / 2 + cam.y);
  g.scale(cam.zoom * dpr, cam.zoom * dpr);

  // Collegamenti
  for (const e of edges) {
    const matchB = !q || e.b.text.toLowerCase().includes(q) || (e.b.cluster || '').toLowerCase().includes(q);
    g.strokeStyle = e.color;
    g.globalAlpha = matchB ? e.alpha : 0.05;
    g.lineWidth = e.a.kind === 'root' ? 1.5 : 1;
    g.beginPath();
    g.moveTo(e.a.x, e.a.y);
    g.lineTo(e.b.x, e.b.y);
    g.stroke();
  }

  // Nodi
  g.font = '600 11px "Saira Condensed", "Segoe UI", sans-serif';
  g.textAlign = 'center';
  for (const n of nodes) {
    const matched = !q || n.kind === 'root' || n.text.toLowerCase().includes(q) || (n.cluster || '').toLowerCase().includes(q);
    const isSel = selected === n;
    const isHov = hovered === n;
    g.globalAlpha = matched ? 1 : 0.14;

    // Alone
    const haloR = n.r * (isSel ? 3.2 : isHov ? 2.6 : 2.0);
    const gr = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, haloR);
    gr.addColorStop(0, n.color + 'aa');
    gr.addColorStop(1, n.color + '00');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(n.x, n.y, haloR, 0, Math.PI * 2);
    g.fill();

    // Nucleo del nodo
    g.fillStyle = isSel || isHov ? '#ffffff' : n.color;
    g.beginPath();
    g.arc(n.x, n.y, n.r + (isSel ? 2 : 0), 0, Math.PI * 2);
    g.fill();

    if (n.kind === 'root' || n.kind === 'hub' || isSel || isHov || (q && matched)) {
      g.fillStyle = isSel || isHov ? '#ffffff' : '#dce8f4';
      g.fillText(n.label, n.x, n.y + n.r + 14);
    }
  }
  g.restore();
}

function hitTest(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = screenToWorld(canvas, (clientX - rect.left) * dpr, (clientY - rect.top) * dpr);
  const wx = w.x / dpr, wy = w.y / dpr;
  let best = null, bestD = Infinity;
  for (const n of nodes) {
    const d = Math.hypot(wx - n.x, wy - n.y);
    if (d <= Math.max(14, n.r + 8) && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export async function openGraph() {
  const modal = $('#mem-graph');
  if (!modal) return;
  open = true;
  modal.hidden = false;
  cam = { x: 0, y: 0, zoom: 1, drag: false, moved: false, px: 0, py: 0 };
  selected = null;
  await loadData();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(draw);
}

export function closeGraph() {
  const modal = $('#mem-graph');
  if (modal) modal.hidden = true;
  open = false;
  cancelAnimationFrame(raf);
}

function wire() {
  $('#mem-graph-btn')?.addEventListener('click', () => openGraph());
  $('#mg-close')?.addEventListener('click', () => closeGraph());
  $('#mg-refresh')?.addEventListener('click', () => loadData());
  $('#mg-search')?.addEventListener('input', e => { query = e.target.value || ''; });

  const canvas = $('#mg-canvas');
  if (canvas) {
    canvas.addEventListener('pointerdown', e => {
      cam.drag = true; cam.moved = false; cam.px = e.clientX; cam.py = e.clientY;
    });
    canvas.addEventListener('pointermove', e => {
      if (cam.drag) {
        const dx = e.clientX - cam.px, dy = e.clientY - cam.py;
        if (Math.abs(dx) + Math.abs(dy) > 3) cam.moved = true;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cam.x += dx * dpr; cam.y += dy * dpr;
        cam.px = e.clientX; cam.py = e.clientY;
      } else {
        hovered = hitTest(canvas, e.clientX, e.clientY);
        canvas.style.cursor = hovered ? 'pointer' : 'grab';
      }
    });
    const up = e => {
      if (!cam.drag) return;
      cam.drag = false;
      if (!cam.moved) {
        selected = hitTest(canvas, e.clientX, e.clientY);
        renderInspector(selected);
      }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      cam.zoom = Math.max(0.45, Math.min(2.6, cam.zoom * (e.deltaY > 0 ? 0.9 : 1.1)));
    }, { passive: false });
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) closeGraph(); });
}

window.ultronMemoryGraph = { open: openGraph, close: closeGraph };
wire();
