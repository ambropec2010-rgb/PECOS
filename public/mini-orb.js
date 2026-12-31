// Mini-Nucleo Flottante (#3): finestra HUD compatta sempre pronta con animazione plasma,
// controllo vocale rapido, stato live WebSocket e Screen Co-Pilot 1-clic.

const $ = s => document.querySelector(s);
const canvas = $('#mini-canvas');
const g = canvas.getContext('2d');
const stateEl = $('#mini-state');
const replyEl = $('#mini-reply');
const micBtn = $('#mini-mic');

let ws = null;
let busy = false;
let listening = false;
let rec = null;
let audioEl = null;
let currentReply = '';
let energy = 0.2;

function setState(text, col = '#7fe3ee') {
  stateEl.textContent = text;
  stateEl.style.color = col;
}

function connect() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${location.host}/ws`);
  ws.onopen = () => setState('PRONTO', '#5ef2ff');
  ws.onclose = () => {
    setState('RICOLLEGAMENTO…', '#ffb347');
    setTimeout(connect, 2200);
  };
  ws.onmessage = ev => {
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    if (m.type === 'busy') {
      busy = !!m.busy;
      if (busy) { currentReply = ''; setState('ELABORA…', '#ffb347'); }
      else setState('PRONTO', '#5ef2ff');
    } else if (m.type === 'token' && m.text) {
      currentReply += m.text;
      replyEl.textContent = currentReply.trim();
      replyEl.scrollTop = replyEl.scrollHeight;
      energy = Math.min(1, energy + 0.12);
    } else if (m.type === 'audio' && m.url) {
      try {
        if (audioEl) { audioEl.pause(); audioEl = null; }
        audioEl = new Audio(m.url);
        setState('PARLA', '#ff6b6b');
        audioEl.onended = () => setState(busy ? 'ELABORA…' : 'PRONTO', '#5ef2ff');
        audioEl.play().catch(() => {});
      } catch {}
    } else if (m.type === 'error' && m.message) {
      replyEl.textContent = `Errore: ${m.message}`;
      setState('ERRORE', '#ff5c8a');
    }
  };
}

function sendPrompt(text) {
  const t = String(text || '').trim();
  if (!t) return;
  if (!ws || ws.readyState !== 1) {
    replyEl.textContent = 'Connessione al server in corso… riprova tra un secondo.';
    return;
  }
  currentReply = '';
  replyEl.textContent = `Tu: ${t}\n…`;
  ws.send(JSON.stringify({ type: 'user', text: t }));
}

function stopAll() {
  if (audioEl) { try { audioEl.pause(); } catch {} audioEl = null; }
  if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'cancel' }));
  if (rec) { try { rec.stop(); } catch {} rec = null; }
  listening = false;
  micBtn.classList.remove('on');
  setState('PRONTO', '#5ef2ff');
}

function toggleMic() {
  if (listening && rec) {
    try { rec.stop(); } catch {}
    listening = false;
    micBtn.classList.remove('on');
    setState('PRONTO', '#5ef2ff');
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    replyEl.textContent = 'Riconoscimento vocale browser non disponibile qui: scrivi il comando sotto.';
    return;
  }
  rec = new SR();
  rec.lang = 'it-IT';
  rec.interimResults = false;
  rec.onstart = () => {
    listening = true;
    micBtn.classList.add('on');
    setState('IN ASCOLTO…', '#7dffb2');
  };
  rec.onresult = e => {
    const txt = e.results?.[0]?.[0]?.transcript || '';
    if (txt) sendPrompt(txt);
  };
  rec.onerror = () => { listening = false; micBtn.classList.remove('on'); setState('PRONTO', '#5ef2ff'); };
  rec.onend = () => { listening = false; micBtn.classList.remove('on'); if (!busy) setState('PRONTO', '#5ef2ff'); };
  rec.start();
}

// Mini-Nucleo plasma animato a 60fps
function drawOrb(now) {
  requestAnimationFrame(drawOrb);
  const t = now * 0.001;
  const targetE = listening ? 0.85 : busy ? 0.72 : (audioEl && !audioEl.paused ? 0.92 : 0.24);
  energy += (targetE - energy) * 0.08;

  const W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2;
  g.clearRect(0, 0, W, H);

  // Alone esterno morbido
  const halo = g.createRadialGradient(cx, cy, 24, cx, cy, 148);
  const mainCol = listening ? '94,242,255' : '255,48,48';
  halo.addColorStop(0, `rgba(${mainCol}, ${0.32 + energy * 0.22})`);
  halo.addColorStop(0.55, `rgba(${mainCol}, ${0.09 + energy * 0.08})`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);

  // Sfera di plasma con onde armoniche
  const R = 64 + energy * 8 + Math.sin(t * 2.5) * 2.5;
  const core = g.createRadialGradient(cx - 14, cy - 16, 6, cx, cy, R);
  core.addColorStop(0, '#fff7ed');
  core.addColorStop(0.35, listening ? '#5ef2ff' : '#ff4633');
  core.addColorStop(0.78, listening ? '#0c4f78' : '#7a0612');
  core.addColorStop(1, 'rgba(10, 4, 8, 0.95)');
  g.fillStyle = core;
  g.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const wob = Math.sin(a * 5 + t * 3.2) * (2.5 + energy * 5) + Math.cos(a * 3 - t * 2.4) * 2;
    const x = cx + Math.cos(a) * (R + wob);
    const y = cy + Math.sin(a) * (R + wob);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();

  // Riflesso vetro Fresnel
  g.strokeStyle = `rgba(255, 235, 225, ${0.42 + energy * 0.3})`;
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(cx, cy, R + 7, 0, Math.PI * 2);
  g.stroke();

  // 3 anelli giroscopici 3D simulati in prospettiva ellittica
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(cx, cy);
    g.rotate(t * (0.45 + i * 0.25) * (i % 2 ? -1 : 1) + i * 1.1);
    g.scale(1, 0.38 + i * 0.12);
    g.strokeStyle = i === 0 ? 'rgba(200,225,245,0.55)' : `rgba(${mainCol}, 0.65)`;
    g.lineWidth = i === 0 ? 3.5 : 2;
    g.beginPath();
    g.arc(0, 0, 92 + i * 14, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}

$('#mini-form').onsubmit = e => {
  e.preventDefault();
  const inp = $('#mini-in');
  const v = inp.value.trim();
  if (!v) return;
  inp.value = '';
  sendPrompt(v);
};
micBtn.onclick = toggleMic;
$('#orb-hit').onclick = () => { if (audioEl && !audioEl.paused) stopAll(); else toggleMic(); };
$('#q-stop').onclick = stopAll;
$('#q-screen').onclick = () => sendPrompt('Guarda il mio schermo adesso e dimmi in 2 frasi brevi cosa sto facendo e un suggerimento utile.');
$('#open-full').onclick = () => { window.open('/', 'ultron-main'); };

connect();
requestAnimationFrame(drawOrb);
