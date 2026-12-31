import { Orb, SECTORS } from './orb.js?v=7';
import { openRoom, closeRoom } from './room.js?v=4';
import { intro, powerOn } from './ultron.js';
import { restoreView } from './deck.js';
import { cue, sfx } from './sfx.js';

const $ = s => document.querySelector(s);
const body = document.body;

const state = {
  ws: null, turn: 0, busy: false, speaking: false, awaiting: false,
  wake: false, always: false, clapWake: false,
  talk: localGet('fri.talk') !== 'false',   // natural conversation: talk over her, follow-ups without a wake word
  convo: false,                             // a voice exchange is in progress, so the mic stays open
  camOn: false, confirmOpen: false, runningActions: new Map(),
};
const wantsContinuous = () => state.wake || state.always;
let onCallElsewhere = null;   // name of the phone a call was picked up on; this screen stays quiet meanwhile

// Audio

let actx, analyser, micAnalyser;
const timeBuf = new Uint8Array(512), freqBuf = new Uint8Array(256);
const orbWave = new Uint8Array(256), orbFreq = new Uint8Array(128);
let queue = [], current = null, playing = false;

// Voice tuning (persisted per browser). pitch & speed also go to the server per sentence.
const voice = {
  pitch: Number(localGet('fri.pitch')) || 1,
  speed: Number(localGet('fri.speed')) || 1,
  volume: localGet('fri.vol') != null ? Number(localGet('fri.vol')) : 1,
};

let voiceGain;
function initAudio() {
  // In the iPhone app her voice plays natively: any web audio would make WebKit take over the
  // iPhone's audio session, which kills the app's mic and stops when the screen locks.
  if (inApp) return;
  actx = new AudioContext();
  analyser = actx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.6;
  voiceGain = actx.createGain();
  voiceGain.gain.value = voice.volume;
  voiceGain.connect(analyser);           // voice -> gain -> analyser -> speakers
  analyser.connect(actx.destination);
}

// Inside the ULTRON iPhone app the native side owns the mic (and speech recognition) and
// plays her voice; it reports back whether she's speaking and how loud, for the bubble.
const inApp = /UltronApp/.test(navigator.userAgent);
const nativeBridge = inApp ? window.webkit.messageHandlers.ultron : null;
let nativeLevel = 0;
if (inApp) {
  window.__ultronSpeaking = on => setSpeaking(!!on);
  window.__ultronLevel = l => { nativeLevel = l; };
  window.__ultronResume = () => send({ type: 'history' });   // catch up on what was said while locked
}

async function initMic() {
  if (inApp) return setPill('mic', true);
  try {
    // Raw mic (no noise suppression) so sharp claps survive for the detector.
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    micAnalyser = actx.createAnalyser();
    micAnalyser.fftSize = 512;
    clapSource = actx.createMediaStreamSource(stream);
    clapSource.connect(micAnalyser);
    setPill('mic', true);
  } catch { setPill('mic', false); }
}

let lastClap = 0, clapCount = 0, clapCooldown = 0, clapNodes = null;
function setClapDetector(on) {
  if (on && !clapNodes && clapSource && actx) {
    const proc = actx.createScriptProcessor(1024, 1, 1);
    const mute = actx.createGain();
    mute.gain.value = 0;              
    clapSource.connect(proc);
    proc.connect(mute);
    mute.connect(actx.destination);
    proc.onaudioprocess = clapProcess;
    clapNodes = { proc, mute };
  } else if (!on && clapNodes) {
    try { clapSource.disconnect(clapNodes.proc); clapNodes.proc.disconnect(); clapNodes.mute.disconnect(); } catch {}
    clapNodes.proc.onaudioprocess = null;
    clapNodes = null;
  }
}
let clapSource = null, clapPrev = 0, clapFloor = 0.01;
let clapDebug = false;   // set ULTRON_CLAP_DEBUG=1 via console to see levels
function clapProcess(e) {
    if (state.speaking) { clapPrev = 0; return; }
    const buf = e.inputBuffer.getChannelData(0);
    let peak = 0, sum = 0;
    for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > peak) peak = a; sum += buf[i] * buf[i]; }
    const rms = Math.sqrt(sum / buf.length);
    const now = performance.now();
    // Track a slow background floor so detection adapts to the room/mic.
    clapFloor = rms > clapFloor ? clapFloor * 0.98 + rms * 0.02 : clapFloor * 0.995 + rms * 0.005;
    // A clap: a loud, sharp, impulsive spike, well above the floor, with a fast onset.
    const impulsive = peak > 0.12 && peak > clapFloor * 10 && peak > clapPrev * 2.2 && peak > rms * 4;
    clapPrev = Math.max(peak, clapPrev * 0.6);
    if (clapDebug && peak > 0.08) console.log(`[clap] peak=${peak.toFixed(3)} rms=${rms.toFixed(3)} floor=${clapFloor.toFixed(3)} ${impulsive ? 'HIT' : ''}`);
    if (!impulsive || now < clapCooldown) return;
    clapCooldown = now + 200;            // ignore the clap's own echo/tail
    flashPill('mic');
    if (now - lastClap < 1600 && now - lastClap > 90) {
      lastClap = 0; clapCooldown = now + 2500; onDoubleClap();
    } else {
      lastClap = now;
      if (clapDebug) console.log('[clap] first clap — waiting for second');
    }
}
window.clapDebug = v => { clapDebug = v !== false; console.log('clap debug', clapDebug); };
function flashPill(name) {
  const el = $(`#pill-${name}`);
  if (!el) return;
  el.style.transition = 'none'; el.style.boxShadow = '0 0 14px var(--cyan)';
  setTimeout(() => { el.style.transition = 'box-shadow .4s'; el.style.boxShadow = ''; }, 60);
}

function onDoubleClap() {
  chime();
  toast('Applauso rilevato — sveglio lo schermo.');
  send({ type: 'wake' });
}

function enqueueAudio(url, turn, rate) {
  if (inApp) return nativeBridge.postMessage({ cmd: 'play', url, rate: rate || 1, turn });
  const buf = fetch(url).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b));
  queue.push({ buf, turn, rate: rate || 1 });
  if (!playing) playNext();
}

async function playNext() {
  const item = queue.shift();
  if (!item) { playing = false; setSpeaking(false); return; }
  playing = true;
  let buffer;
  try { buffer = await item.buf; } catch { return playNext(); }
  if (item.turn !== state.turn) return playNext();
  const src = actx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = item.rate;   // server already compensated tempo for this pitch shift
  src.connect(voiceGain);
  src.onended = () => { if (current === src) { current = null; playNext(); } };
  current = src;
  setSpeaking(true);
  src.start();
}

// fade: when she's interrupted she trails off (quieter and a touch slower) instead of cutting dead.
function stopAudio(fade = 0) {
  if (inApp) nativeBridge.postMessage({ cmd: 'stop_audio' });
  queue = [];
  if (current) {
    const c = current; current = null;
    c.onended = null;
    if (fade && actx && voiceGain) {
      const t = actx.currentTime, end = t + fade / 1000;
      voiceGain.gain.cancelScheduledValues(t);
      voiceGain.gain.setValueAtTime(voiceGain.gain.value, t);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, end);
      c.playbackRate.setValueAtTime(c.playbackRate.value, t);
      c.playbackRate.linearRampToValueAtTime(c.playbackRate.value * 0.9, end);
      try { c.stop(end + 0.02); } catch {}
      // Back to full volume for her next line (a new clip can't start before this anyway).
      setTimeout(() => {
        ducked = false;
        voiceGain.gain.cancelScheduledValues(actx.currentTime);
        voiceGain.gain.setValueAtTime(voice.volume, actx.currentTime);
      }, fade + 60);
    } else try { c.stop(); } catch {}
  }
  playing = false;
  setSpeaking(false);
}

// The listening cue: a low two-note tone (sfx.js), in place of the old bright chirp.
function chime(up = true) { cue(up); }

// State -> UI

function setSpeaking(v) {
  if (state.speaking === v) return;
  state.speaking = v;
  if (v) pauseRecognition();
  else {
    speechEndedAt = performance.now();
    // Drop whatever the recognizer is still transcribing of her voice, so a late echo never becomes a command.
    if (state.talk && rec && !alwaysText && !keepRec) restartRec();
    keepRec = false;
    resumeRecognition();
    maybeFollowUp();
  }
  refresh();
}

function refresh() {
  const thinking = state.busy && !state.speaking;
  body.classList.toggle('speaking', state.speaking);
  body.classList.toggle('thinking', thinking);
  body.classList.toggle('listening', state.awaiting);
  let s = 'IN ATTESA';
  const running = [...state.runningActions.values()].pop();
  if (state.confirmOpen) s = 'IN ATTESA DI AUTORIZZAZIONE';
  else if (onCallElsewhere) s = `IN CHIAMATA · ${onCallElsewhere.toUpperCase()}`;
  else if (state.awaiting) s = 'IN ASCOLTO';
  else if (state.speaking) s = 'STO PARLANDO';
  else if (running) s = `IN ESECUZIONE · ${running.replace(/_/g, ' ').toUpperCase()}`;
  else if (thinking) s = 'ELABORO';
  else if (state.talk && followOpen() && !state.always) s = 'DICI PURE';
  else if (state.always) s = 'IN ASCOLTO CONTINUO';
  else if (state.wake) s = 'DI’ “ULTRON”';
  $('#status-text').textContent = s;
}

function setPill(name, on) { $(`#pill-${name}`).classList.toggle('on', on); }

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4000);
}

// Transcript

const log = $('#log');
let ultronLine = null, interimLine = null;

function addLine(who, text, cls = '') {
  const el = document.createElement('div');
  el.className = `line ${who} ${cls}`;
  el.innerHTML = `<span class="who">${who === 'user' ? 'YOU' : 'ULTRON'}</span><p></p>`;
  el.querySelector('p').textContent = text;
  if (who === 'ultron' && !/interim/.test(cls)) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'say-btn'; b.title = 'Leggi ad alta voce'; b.setAttribute('aria-label', 'Leggi ad alta voce');
    b.innerHTML = '<svg class="ico"><use href="#i-wave"/></svg>';
    b.onclick = () => {
      const t = el.querySelector('p').textContent.replace(/\s+/g, ' ').trim();
      if (!t) return;
      stopAudio();
      send({ type: 'speak_text', text: t });
    };
    el.appendChild(b);
  }
  if (who === 'ultron') heardUltron(text);
  log.appendChild(el);
  while (log.children.length > 14) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
  return el;
}

function showInterim(text) {
  if (!text) return;
  if (!interimLine) interimLine = addLine('user', '', 'interim');
  interimLine.querySelector('p').textContent = text;
  log.scrollTop = log.scrollHeight;
}
function clearInterim() { interimLine?.remove(); interimLine = null; }

function appendUltron(text) {
  if (!ultronLine) {
    if (!text.trim()) return;
    ultronLine = addLine('ultron', '');
    text = text.trimStart();
  }
  heardUltron(text);
  const p = ultronLine.querySelector('p');
  p.textContent = (p.textContent + text).replace(/ {2,}/g, ' ');
  log.scrollTop = log.scrollHeight;
}

// Server link

let greeted = false;

function connect() {
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  state.ws = ws;
  ws.onopen = () => {
    setPill('core', true);
    sendConfig();
    if (state.clapWake) send({ type: 'keep_awake', on: true });
    if (!greeted) { greeted = true; send({ type: 'greet' }); }
  };
  ws.onclose = () => {
    setPill('core', false);
    state.busy = false;
    refresh();
    setTimeout(connect, 1500);
  };
  ws.onmessage = e => handle(JSON.parse(e.data));
}

const send = obj => state.ws?.readyState === 1 && state.ws.send(JSON.stringify(obj));
window.ultronWorldRequest = (place, mode) => send({ type: 'world', place, mode });
window.ultronRunSkill = id => send({ type: 'do', tool: 'skill', args: { id, args: {} } });
const sendConfig = () => send({
  type: 'config',
  model: $('#model').value || undefined,
  coderModel: $('#coder').value,
  lang: $('#lang')?.value || undefined,
  voice: $('#voice').value || undefined,
  pitch: voice.pitch,
  speed: voice.speed,
  tts: $('#opt-voice').checked,
  autoApprove: $('#opt-auto').checked,
  readOnly: !!$('#opt-readonly')?.checked,
});

function sendUser(text, { voice = false } = {}) {
  text = text.trim();
  if (!text) return;
  if (voice && state.talk) { state.convo = true; clearTimeout(followTimer); }
  const interrupted = bargedIn;
  bargedIn = false;
  clearInterim();
  stopAudio();
  addLine('user', text);
  ultronLine = null;
  // Verbatim dictation ONLY on an explicit "dictate ...". Plain "type/write ..." goes to the AI,
  // which composes the text and types it itself.
  const d = text.match(/^(?:dictate|dettami|detta)\b[\s:,]*(.+)$/i);
  if (d) return send({ type: 'dictate', text: d[1] });
  const c = text.toLowerCase().replace(/[.!?]+$/, '').trim();
  const keys = {
    'send it': 'return', 'send': 'return', 'send message': 'return', 'send the message': 'return', 'press enter': 'return',
    'new line': 'shift+return', 'delete that': 'clear', 'clear that': 'clear', 'clear it': 'clear', 'delete last word': 'option+delete',
    'invialo': 'return', 'invia': 'return', 'invia il messaggio': 'return', 'premi invio': 'return',
    'a capo': 'shift+return', 'cancella': 'clear', 'cancella quello': 'clear', 'cancella tutto': 'clear', "cancella l'ultima parola": 'option+delete',
  };
  if (keys[c]) return send({ type: 'dictate_key', key: keys[c] });
  // Memory: keep the user's exact wording (not lowercased).
  let mm;
  if ((mm = text.match(/^(?:remember|ricorda)(?:\s+that|\s+this|\s+che|\s+questo)?[:,]?\s+(.+)/i)))
    return send({ type: 'do', tool: 'remember', args: { text: mm[1].trim() } });
  if ((mm = text.match(/^(?:forget|dimentica)(?:\s+about|\s+that|\s+che|\s+questo)?[:,]?\s+(.+)/i)))
    return send({ type: 'do', tool: 'forget', args: { query: mm[1].trim() } });
  // Scheda Mondo: "apri la mappa" senza luogo apre la scheda e basta.
  if (/^(?:apri|mostra|apri la|mostra la)?\s*(?:scheda\s+)?(?:mappa|mondo)$/.test(c)) { window.deck?.setMode('world'); return; }
  // Comandi vocali di navigazione: apri reparto, stanza, terminale, mondo, riposo...
  if (routeUi(c)) return;
  // Direct UI commands run without the model, so "tap X" always clicks and never opens a tab.
  const direct = routeDirect(c);
  if (direct) return send(direct);
  send({ type: 'user', text, interrupted });
}

// Recognise plain on-screen commands and map them straight to a tool.
const KEY_WORDS = { enter: 'return', return: 'return', escape: 'escape', esc: 'escape', space: 'space', tab: 'tab', delete: 'delete', backspace: 'delete' };
const SHORTCUTS = {
  'go back': 'cmd+[', 'back': 'cmd+[', 'go forward': 'cmd+]', 'forward': 'cmd+]',
  'new tab': 'cmd+t', 'close tab': 'cmd+w', 'close window': 'cmd+shift+w', 'reopen tab': 'cmd+shift+t',
  'reload': 'cmd+r', 'refresh': 'cmd+r', 'next tab': 'ctrl+tab', 'previous tab': 'ctrl+shift+tab',
  'select all': 'cmd+a', 'copy': 'cmd+c', 'paste': 'cmd+v', 'cut': 'cmd+x', 'undo': 'cmd+z', 'redo': 'cmd+shift+z',
  'find': 'cmd+f', 'save': 'cmd+s', 'zoom in': 'cmd+=', 'zoom out': 'cmd+-', 'full screen': 'ctrl+cmd+f',
  'scroll to top': 'cmd+up', 'scroll to the top': 'cmd+up', 'scroll to bottom': 'cmd+down', 'scroll to the bottom': 'cmd+down',
  'press enter': 'return', 'hit enter': 'return', 'press escape': 'escape', 'press space': 'space', 'press tab': 'tab',
};
// Comandi di navigazione dall'interfaccia (voce o testo): aprono reparti, stanze e pannelli.
const UI_SECTORS = {
  ricerche: 'ricerche', ricerca: 'ricerche', finanza: 'finanza', creativita: 'creativita', 'creatività': 'creativita',
  marketing: 'creativita', youtube: 'youtube', memoria: 'memoria', memorie: 'memoria',
};
const uiSector = name => UI_SECTORS[String(name || '').trim().toLowerCase()] || null;
function routeUi(c) {
  c = String(c || '').toLowerCase().replace(/[.!?]+$/, '').trim();
  let m;
  if (/^(?:vai in riposo|modalit[aà] riposo|riposo|metti in riposo|mettiti in riposo)$/.test(c)) { setRest(true); return true; }
  if (/^(?:svegliati|esci dal riposo|esci da riposo|torna attivo|riprendi)$/.test(c)) { setRest(false); return true; }
  if (/^(?:apri|vai al|mostra)\s+(?:il\s+)?(?:terminale|term)$/.test(c)) { $('#mode-term')?.click(); return true; }
  if (/^(?:apri|vai al|mostra)\s+(?:il\s+)?(?:mondo|mappa)$/.test(c)) { $('#mode-world')?.click(); return true; }
  if (/^(?:apri|vai alla|mostra)\s+(?:la\s+)?(?:chat|conversazione)$/.test(c) || c === 'torna a ultron') { $('#mode-chat')?.click(); return true; }
  if (/^(?:apri|mostra|vai a)\s+(?:la\s+)?(?:pagina\s+)?(?:azienda|reparti)$/.test(c)) { window.open('/company.html', '_blank'); return true; }
  if (/^(?:apri|mostra)\s+(?:lo\s+)?studio(?: video)?$/.test(c)) { openStudio(); return true; }
  if ((m = c.match(/^(?:apri|entra nella|vai nella)\s+(?:la\s+|il\s+)?stanza\s+(.+)$/))) {
    const key = uiSector(m[1]); if (key) { openRoom(key, roomHandlers); return true; }
  }
  if ((m = c.match(/^(?:apri|mostra|vai al|entra nel)\s+(?:il\s+|la\s+)?(?:reparto|settore)\s+(.+)$/))) {
    const key = uiSector(m[1]); if (key) { openSector(key); return true; }
  }
  if (uiSector(c)) { openSector(uiSector(c)); return true; }
  if (/^(?:chiudi|esci|annulla tutto|torna indietro|torna al nucleo|chiudi tutto)$/.test(c)) {
    let closed = false;
    if (restOn) { setRest(false); closed = true; }
    if ($('#room') && !$('#room').hidden) { closeRoom(); closed = true; }
    if (sectorPanel && !sectorPanel.hidden) { $('#sp-close')?.click(); closed = true; }
    if (player && !player.hidden) { closePlayer(); closed = true; }
    if (palette && !palette.hidden) { palClose(); closed = true; }
    if ($('#world') && !$('#world').hidden) { $('#w-close')?.click(); closed = true; }
    if (closed) return true;
  }
  return false;
}
function routeDirect(c) {
  if (SHORTCUTS[c]) return { type: 'do', tool: 'press_keys', args: { keys: SHORTCUTS[c] } };
  let m;
  // Click/tap something already on screen (NOT "open", which means navigate, leave that to the model).
  const noun = '(?:\\s+(?:button|link|tab|icon|option|menu item|menu|item|field|box|checkbox|toggle))?';
  if ((m = c.match(new RegExp(`^(?:click|tap|press|hit|select|choose)\\s+(?:on\\s+)?(?:the\\s+)?(.+?)${noun}$`)))) {
    const name = m[1].trim();
    if (KEY_WORDS[name]) return { type: 'do', tool: 'press_keys', args: { keys: KEY_WORDS[name] } };
    return { type: 'do', tool: 'click_element', args: { name } };
  }
  if ((m = c.match(/^(?:double[- ]?click|double[- ]?tap)\s+(?:on\s+)?(?:the\s+)?(.+?)$/)))
    return { type: 'do', tool: 'click_element', args: { name: m[1].trim() } };
  if ((m = c.match(/^scroll(?:\s+(up|down|left|right))?(?:\s+(?:a\s+)?(?:bit|little|lot|more|page))?$/)))
    return { type: 'do', tool: 'scroll', args: { direction: m[1] || 'down', amount: /lot|more|page/.test(c) ? 10 : 5 } };
  const win = { 'maximize': 'maximize', 'maximise': 'maximize', 'minimize': 'minimize', 'minimise': 'minimize',
    'fullscreen': 'fullscreen', 'full screen': 'fullscreen', 'center window': 'center', 'centre window': 'center',
    'maximize window': 'maximize', 'minimize window': 'minimize', 'fullscreen window': 'fullscreen' };
  if (win[c]) return { type: 'do', tool: 'window', args: { action: win[c] } };
  if ((m = c.match(/^(?:snap|move|put)\s+(?:the |this )?window\s+(?:to the )?(left|right|top|bottom)(?:\s+half)?$/)))
    return { type: 'do', tool: 'window', args: { action: m[1] } };
  // Escape hatch that works even if the model broke the interface.
  if ((m = c.match(/^(?:reset|restore)\s+(?:your\s+|the\s+)?(gui|interface|look|theme|ui)$/)))
    return { type: 'do', tool: 'gui_reset', args: { what: m[1] === 'theme' ? 'theme' : 'all' } };
  // Annulla l'ultima azione reversibile (file spostati o rinominati).
  if (/^(?:annulla|disfa|undo)\s+(?:l['’]\s*)?(?:ultima\s+)?(?:azione|cosa|passaggio|last action)$/.test(c) || /^(?:undo last action|undo)$/.test(c))
    return { type: 'do', tool: 'undo_last', args: {} };
  return null;
}

function stopAll() {
  stopAudio();
  send({ type: 'stop' });
  closeConfirm(false);
}

async function handle(m) {
  switch (m.type) {
    case 'models': {
      const sel = $('#model');
      // "ultron.brain" (was "ultron.model"): renamed when Gemini became the default, so a pick
      // saved before then doesn't override it. New picks are remembered as before.
      const saved = localGet('ultron.brain');
      const list = m.models.includes(m.current) ? m.models : [m.current, ...m.models];
      sel.innerHTML = list.map(n => `<option>${n}</option>`).join('');
      sel.value = saved && list.includes(saved) ? saved : m.current;
      const coder = $('#coder');
      const savedCoder = localGet('ultron.coder') ?? m.coder ?? '';
      coder.innerHTML = `<option value="">Same as neural core</option>` + m.models.map(n => `<option>${n}</option>`).join('');
      coder.value = m.models.includes(savedCoder) ? savedCoder : '';
      const vsel = $('#voice');
      const savedVoice = localGet('ultron.voice');
      vsel.innerHTML = (m.voices || []).map(v => `<option value="${v.id}">${v.label}</option>`).join('');
      vsel.value = m.voices?.some(v => v.id === savedVoice) ? savedVoice : m.voice;
      sendConfig();
      break;
    }
    case 'turn':
      if (m.turn !== state.turn) {
        state.turn = m.turn; ultronLine = null; queue = [];
        if (inApp) nativeBridge.postMessage({ cmd: 'turn', turn: m.turn });
      }
      break;
    case 'busy':
      if (m.turn === undefined || m.turn === state.turn) state.busy = m.busy;
      if (!m.busy) { state.runningActions.clear(); maybeFollowUp(); }
      refresh();
      break;
    case 'state': refresh(); break;
    case 'token': if (m.turn === state.turn) appendUltron(m.text); break;
    case 'audio': if (m.turn === state.turn) enqueueAudio(m.url, m.turn, m.rate); break;
    case 'action': onAction(m); break;
    case 'stats':
      if (m.tokensPerSec) $('#tps').textContent = `${m.tokensPerSec.toFixed(1)} tok/s`;
      if (m.firstTokenMs) $('#latency').textContent = `${m.firstTokenMs} ms`;
      break;
    case 'sys':
      $('#cpu-val').textContent = `${Math.round(m.cpu * 100)}%`;
      $('#cpu-bar').style.width = `${Math.min(100, m.cpu * 100)}%`;
      $('#load-val').textContent = m.load.toFixed(2);
      $('#load-bar').style.width = `${Math.min(100, (m.load / m.cores) * 100)}%`;
      if (m.battery) updateBattery(m.battery);
      break;
    case 'timers': renderTimers(m.list || []); break;
    case 'memory': renderMemory(m.facts || []); break;
    case 'jobs': renderJobs(m.list || []); break;
    case 'notice':
      addLine('ultron', m.text);
      if (m.kind === 'timer') toast(m.text);
      else if (m.kind === 'brief') toast('Riassunto di oggi pronto.');
      else if (m.kind === 'weekly') toast('Report settimanale pronto.');
      else if (m.kind === 'doc') { toast('Documento pronto.'); const ds = $('#doc-status'); if (ds) ds.textContent = 'Pronto: leggi il risultato nella conversazione.'; }
      else if (m.kind === 'video') { toast(m.text); notify('Video pronto', m.text); }
      else if (m.kind === 'company') { toast(m.text); notify('Lavoro finito', m.text); sfx('done'); }
      else if (m.kind === 'urgent') { toast(m.text); notify('Compito urgente', m.text); sfx('alert'); }
      else if (m.kind === 'reminder') { toast(m.text); notify('Promemoria compito', m.text); }
      else if (m.kind === 'morning') toast(m.text);
      break;
    case 'sector_open': openSector(m.sector, m.agent); break;
    case 'voice_set': {
      const vsel = $('#voice');
      if (vsel && [...vsel.options].some(o => o.value === m.voice)) {
        vsel.value = m.voice;
        localSet('ultron.voice', m.voice);
        sendConfig();
      }
      if (m.note) toast(m.note);
      break;
    }
    case 'world': window.ultronWorld?.show(m.data); break;
    case 'world_error': window.ultronWorld?.error(m.error || 'Luogo non trovato'); break;
    case 'request_frame': {
      const frame = await captureFrame();
      send({ type: 'reply', id: m.id, value: frame });
      break;
    }
    case 'confirm_request': openConfirm(m.id, m.command, m); break;
    case 'device_token': {
      const box = $('#token-show');
      if (box) {
        box.hidden = false;
        $('#token-device').textContent = m.name || '';
        $('#token-value').textContent = m.token || '';
        $('#token-copy').onclick = () => {
          navigator.clipboard.writeText(m.token || '').then(() => toast('Token copiato.'), () => toast('Non riesco a copiare il token.'));
        };
      }
      toast(`Nuovo token per ${m.name || 'il telefono'}.`);
      break;
    }
    case 'hello': body.classList.toggle('remote', !!m.remote); if (m.guest) body.classList.add('guest'); break;
    case 'transcript':   // the conversation so far, from whichever device it happened on
      if (m.replace) { log.innerHTML = ''; ultronLine = null; }
      if (!log.children.length) for (const l of m.lines || []) addLine(l.who, l.text);
      break;
    case 'files': renderFiles(m.list || []); break;
    case 'file': fileCard(m.file); toast(`In arrivo: ${m.file.name}`); chime(); break;
    case 'devices': renderDevices(m); break;
    case 'handoff': handoff(m); break;
    case 'phone_open': phoneOpen(m); break;
    case 'gui': send({ type: 'reply', id: m.id, value: await guiOp(m.op, m.args || {}) }); break;
    case 'code_start': codeStart(m); break;
    case 'code': codeFeed(m); break;
    case 'code_end': codeEnd(m); break;
    case 'error':
      toast(m.message);
      addLine('ultron', m.message, 'error');
      break;
  }
}

// Actions

const actionEls = new Map();
function onAction(m) {
  let li = actionEls.get(m.id);
  if (!li) {
    li = document.createElement('li');
    li.innerHTML = `<div class="t"><span></span><span></span></div><div class="d"></div>`;
    li.querySelector('.t span').textContent = m.tool.replace(/_/g, ' ');
    const args = m.args ? Object.values(m.args).filter(Boolean).join(' · ') : '';
    li.querySelector('.d').textContent = args;
    $('#actions').prepend(li);
    actionEls.set(m.id, li);
    while ($('#actions').children.length > 12) $('#actions').lastChild.remove();
  }
  li.className = m.status;
  li.querySelector('.t span:last-child').textContent = m.status === 'running' ? 'in corso' : m.status === 'done' ? 'completato' : 'fallito';
  if (m.detail) li.querySelector('.d').textContent = m.detail;
  if (m.status === 'running') state.runningActions.set(m.id, m.tool);
  else state.runningActions.delete(m.id);
  refresh();
}

// Live code panel
// Code ULTRON writes streams onto the HUD, typed out with syntax colours.

const code = {
  el: $('#code'), lines: $('#code-lines'), live: $('#code-live'), body: $('#code-body'),
  id: null, queue: '', line: '', count: 0, bytes: 0, ended: null, hideTimer: null, raf: 0,
};

const TOKEN = /(\/\/.*$|\/\*.*?(?:\*\/|$)|<!--.*?(?:-->|$))|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`(?:[^`\\]|\\.)*`?)|(<\/?[a-zA-Z][\w-]*|\/?>)|\b(const|let|var|function|return|if|else|for|while|class|new|async|await|import|export|from|this|true|false|null|undefined|def|self|None|True|False|in|of|try|catch)\b|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|s|ms|vh|vw|deg|fr)?\b)|([a-zA-Z-]+)(?==)/g;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function highlight(line) {
  let out = '', at = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    if (m[0] === '') { TOKEN.lastIndex++; continue; }
    out += esc(line.slice(at, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 't' : m[4] ? 'k' : m[5] ? 'n' : 'a';
    out += `<span class="tk-${cls}">${esc(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + esc(line.slice(at));
}

function codeStart(m) {
  clearTimeout(code.hideTimer);
  Object.assign(code, { id: m.id, queue: '', line: '', count: 0, bytes: 0, ended: null });
  code.lines.innerHTML = '';
  code.live.innerHTML = '';
  $('#code-file').textContent = m.file + (m.model ? `  ·  ${m.model}` : '');
  $('#code-foot').textContent = 'Scrivo…';
  code.el.classList.remove('done', 'failed');
  code.el.hidden = false;
  codeStats();
}

function codeFeed(m) {
  if (m.id !== code.id) return;
  code.queue += m.text;
  if (!code.raf) code.raf = requestAnimationFrame(codeTick);
}

function codeEnd(m) {
  if (m.id !== code.id) return;
  code.ended = m;
  if (!code.raf) code.raf = requestAnimationFrame(codeTick);
}

function codeStats() {
  $('#code-stats').textContent = `${code.count + (code.line ? 1 : 0)} righe · ${(code.bytes / 1024).toFixed(1)} KB`;
}

// Typewriter: drain the queue a few characters per frame, faster when it backs up.
function codeTick() {
  code.raf = 0;
  const atBottom = code.body.scrollHeight - code.body.scrollTop - code.body.clientHeight < 60;
  const n = Math.max(4, Math.ceil(code.queue.length / 20));
  const take = code.queue.slice(0, n);
  code.queue = code.queue.slice(n);
  code.bytes += take.length;
  const parts = (code.line + take).split('\n');
  code.line = parts.pop();
  if (parts.length) {
    const frag = document.createDocumentFragment();
    for (const l of parts) {
      const span = document.createElement('span');
      span.className = 'ln fresh';
      span.innerHTML = highlight(l) || ' ';
      frag.appendChild(span);
      code.count++;
    }
    code.lines.appendChild(frag);
    while (code.lines.children.length > 1500) code.lines.firstChild.remove();
  }
  code.live.innerHTML = highlight(code.line);
  codeStats();
  if (atBottom) code.body.scrollTop = code.body.scrollHeight;
  if (code.queue) { code.raf = requestAnimationFrame(codeTick); return; }
  if (code.ended) {
    const ok = code.ended.ok;
    code.el.classList.add(ok ? 'done' : 'failed');
    $('#code-foot').textContent = ok ? `Salvato · ${code.ended.file}` : 'Generazione non riuscita';
    code.ended = null;
    code.hideTimer = setTimeout(() => { code.el.hidden = true; }, 20000);
  }
}

$('#code-close').onclick = () => { code.el.hidden = true; clearTimeout(code.hideTimer); };
if (location.search.includes('codedemo')) window.__code = { codeStart, codeFeed, codeEnd }; // UI test hook

// Confirm modal

let confirmId = null;
function openConfirm(id, command, opts = {}) {
  confirmId = id;
  $('#confirm-cmd').textContent = command;
  const always = $('#approve-always');
  if (always) always.hidden = !opts.allowKey;
  $('#confirm').hidden = false;
  state.confirmOpen = true;
  refresh();
  chime(false);
}
function closeConfirm(ok) {
  if (confirmId === null) return;
  send({ type: 'reply', id: confirmId, value: ok });
  confirmId = null;
  $('#confirm').hidden = true;
  state.confirmOpen = false;
  refresh();
}
// Only a real click approves, so ULTRON's own scripts can't authorize themselves.
$('#approve').onclick = e => e.isTrusted && closeConfirm(true);
$('#deny').onclick = () => closeConfirm(false);
$('#approve-always').onclick = e => e.isTrusted && closeConfirm('always');

// Camera

const video = $('#video');
let camStream = null;

async function startCamera() {
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = camStream;
    await video.play();
    state.camOn = true;
    $('#cam-res').textContent = `${video.videoWidth}×${video.videoHeight}`;
  } catch (e) {
    toast(`Fotocamera non disponibile: ${e.message}`);
    state.camOn = false;
  }
  updateCam();
}

function stopCamera() {
  camStream?.getTracks().forEach(t => t.stop());
  camStream = null;
  video.srcObject = null;
  state.camOn = false;
  updateCam();
}

function updateCam() {
  $('.cam').classList.toggle('on', state.camOn);
  $('#cam-toggle').textContent = state.camOn ? 'Disattiva' : 'Attiva';
  setPill('cam', state.camOn);
}

async function captureFrame() {
  if (!state.camOn) {
    await startCamera();
    if (!state.camOn) return null;
    await new Promise(r => setTimeout(r, 900)); // let exposure settle
  }
  const scale = Math.min(1, 768 / video.videoWidth);
  const c = document.createElement('canvas');
  c.width = Math.round(video.videoWidth * scale);
  c.height = Math.round(video.videoHeight * scale);
  c.getContext('2d').drawImage(video, 0, 0, c.width, c.height);
  const flash = $('#cam-flash');
  flash.classList.remove('go');
  void flash.offsetWidth;
  flash.classList.add('go');
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

$('#cam-toggle').onclick = () => (state.camOn ? stopCamera() : startCamera());
$('#cam-analyze').onclick = () => sendUser('Look through the camera and tell me what you see.');

// Speech recognition

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
// "Ultron" and the ways speech recognition tends to mishear it.
const WAKE = /\b(?:hey |ehi |ei |ok |okay )?(ultron|ultrons|altron|ultran|ultrun|ul tron|all tron|oltron|ultrone)\b[\s,.!?]*/i;
let rec = null, recPaused = false, awaitTimer = null;

// Natural conversation
// With it on, the mic stays open while ULTRON talks. Anything that isn't her own voice
// echoing back through the speakers cuts her off, and she listens. After she finishes
// there's a short follow-up window to answer without the wake word or a key press.
const FOLLOW_MS = 8000;       // follow-up window after she stops talking
const ECHO_TAIL_MS = 2000;    // the recognizer lags, so her last words arrive after the audio ends
const INTERRUPT = new Set(['stop', 'wait', 'ultron', 'quiet', 'enough', 'pause', 'hold', 'shut', 'basta', 'fermati', 'ferma', 'silenzio', 'aspetta', 'zitto']);
const JUST_STOP = /^(?:stop|wait|shut up|enough|quiet|be quiet|pause|hold on|never ?mind|ok(?:ay)?|basta|fermati|ferma|silenzio|zitto|aspetta|niente|va bene)\W*$/i;
let spokenRecent = '', speechEndedAt = 0, lastHeard = 0, followTimer = null, bargedIn = false, bargeText = '';
let keepRec = false, voiceBarge = null;   // voiceBarge: { at, rec } when the voice detector cut her off

const micOpen = () => wantsContinuous() || (state.talk && state.convo);
const followOpen = () => state.convo && !state.speaking && !state.busy;
const inEchoWindow = () => state.speaking || performance.now() - speechEndedAt < ECHO_TAIL_MS;
const words = t => t.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, ' ').split(/\s+/).filter(Boolean);

function heardUltron(text) {   // keep a rolling record of what she said, for the echo check
  spokenRecent = (spokenRecent + ' ' + text).slice(-1500);
}

// Loose word match: the recognizer mishears her echo ("their"/"there", "running"/"run"),
// so compare short stems instead of exact words.
const stem = w => w.replace(/'s$|(?:ing|ed|es|s)$/, '').slice(0, 4);
const isNovel = mine => x => !mine.has(stem(x));

// Is this the user, or ULTRON's own voice coming back through the mic?
function fromUser(text) {
  const w = words(text);
  if (!w.length) return false;
  if (!inEchoWindow()) return true;
  const mine = new Set(words(spokenRecent).map(stem));
  const novel = w.filter(isNovel(mine));
  if (novel.some(x => INTERRUPT.has(x))) return true;
  // While she's still talking the mic is full of her voice. If the voice detector already heard
  // someone over her, a word or two is enough; otherwise it takes a clearly different phrase.
  if (state.speaking && ducked) return novel.length >= 2 || (novel.length >= 1 && novel.length / w.length >= 0.5);
  if (state.speaking) return novel.length >= 3 && novel.length / w.length >= 0.5;
  return novel.length >= 3 || (novel.length >= 2 && novel.length / w.length >= 0.4);
}

// The user's part of a mixed transcript: everything from the first word she didn't say.
function userPart(text) {
  const w = words(text);
  const i = w.findIndex(isNovel(new Set(words(spokenRecent).map(stem))));
  return i < 0 ? '' : w.slice(i).join(' ');
}

// Voice detector
// Words alone can't tell the user from her echo, so also compare loudness: the mic should only
// be as loud as her output times how much the room leaks back (learned while she talks).
// Louder than that means someone's talking over her: duck her voice so the recognizer hears them.
const micBuf = new Float32Array(512), outBuf = new Float32Array(512);
let leak = Number(localGet('fri.leak')) || 1, outHist = [], loudFrames = 0, ducked = false, duckTimer = null, voiceFrames = [];
const rms = (an, buf) => { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; return Math.sqrt(s / buf.length); };

function setDuck(on) {
  clearTimeout(duckTimer);
  if (on) duckTimer = setTimeout(() => setDuck(false), 1500);   // no words came through: it was noise
  if (ducked === on || !voiceGain) return;
  ducked = on;
  voiceGain.gain.setTargetAtTime(voice.volume * (on ? 0.25 : 1), actx.currentTime, 0.04);
}

setInterval(() => {
  if (!state.speaking || !state.talk || !micAnalyser || !analyser) {
    if (outHist.length) localSet('fri.leak', leak.toFixed(4));
    outHist = []; loudFrames = 0; voiceFrames = []; if (ducked && state.speaking) setDuck(false); return;
  }
  const mic = rms(micAnalyser, micBuf);
  outHist.push(rms(analyser, outBuf));
  if (outHist.length > 8) outHist.shift();       // ~400ms covers speaker -> room -> mic delay
  const out = Math.max(...outHist);
  const user = mic > Math.max(0.015, leak * out * 3);
  if (!user && out > 0.01 && mic / out < leak * 2) leak = leak * 0.95 + (mic / out) * 0.05;
  loudFrames = user ? loudFrames + 1 : 0;
  voiceFrames.push(user && mic > 0.02);
  if (voiceFrames.length > 12) voiceFrames.shift();
  if (loudFrames >= 4) setDuck(true);            // ~200ms of voice that isn't hers
  // ~half a second of someone talking over her (gaps allowed): that's an interruption. She stops
  // now and keeps listening; the words get picked out of the transcript as they arrive.
  if (voiceFrames.filter(Boolean).length >= 9) { voiceFrames = []; bargeIn('', { byVoice: true }); }
}, 50);

function bargeIn(heard = '', { byVoice = false } = {}) {
  state.convo = true;
  if (!state.speaking) return refresh();   // she'd already finished: a reply, not an interruption
  bargedIn = true;
  // Keep only the user's words. Stopping the audio normally restarts the recognizer, which throws
  // away her echo; when the voice detector caught it first, the user's first words are still in
  // that recognizer, so it keeps running and their part gets picked out as it comes in.
  bargeText = userPart(heard);
  keepRec = byVoice;
  voiceBarge = byVoice && rec ? { at: performance.now(), rec } : null;
  stopAudio(320);
  send({ type: 'stop' });
  if (bargeText) {
    showInterim(bargeText);
    clearTimeout(endpointTimer);
    endpointTimer = setTimeout(flushAlways, 1200);   // give the fresh recognizer time to pick up the rest
  }
  refresh();
}

// After she goes quiet, keep listening for a reply for a few seconds, then close the mic.
function maybeFollowUp() {
  clearTimeout(followTimer);
  if (!state.talk || !state.convo || state.speaking || state.busy || playing) return;
  if (!rec && micOpen()) startRec();
  refresh();
  followTimer = setTimeout(function close() {
    if (performance.now() - lastHeard < 1500 || alwaysText) { followTimer = setTimeout(close, 1000); return; }
    state.convo = false;
    if (!micOpen()) stopRec();
    clearInterim();
    refresh();
  }, FOLLOW_MS);
}

function makeRec() {
  const r = new SR();
  const lg = localGet('ultron.lang');
  r.lang = lg === 'en' ? 'en-US' : lg === 'es' ? 'es-ES' : 'it-IT';
  r.interimResults = true;
  r.continuous = micOpen();
  r.base = 0;   // results before this index were handled or were ULTRON's echo
  r.onend = () => {
    if (rec !== r) return;
    rec = null;
    if (!micOpen() && state.awaiting) setAwaiting(false);
    clearInterim();
    if (micOpen() && !recPaused) setTimeout(startRec, 250);
  };
  r.onerror = e => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      toast('Accesso al microfono negato per il riconoscimento vocale.');
      state.wake = false; state.always = false; state.convo = false;
      $('#opt-wake').checked = false; $('#opt-always').checked = false;
    }
  };
  r.onresult = e => {
    lastHeard = performance.now();
    const echo = state.talk && inEchoWindow();
    // Finished segments that were only her own voice never become part of a command.
    if (echo) while (r.base < e.results.length && e.results[r.base].isFinal && !fromUser(e.results[r.base][0].transcript)) r.base++;
    let interim = '', final = '';
    for (let i = r.base; i < e.results.length; i++) {
      const res = e.results[i];
      if (res.isFinal) final += res[0].transcript; else interim += res[0].transcript;
    }
    final = final.trim(); interim = interim.trim();
    // Same recognizer that was running while she talked: its text starts with her echo.
    if (voiceBarge?.rec === r && !state.speaking && performance.now() - voiceBarge.at < 8000) {
      const mine = userPart(`${final} ${interim}`);
      return mine ? onAlwaysSpeech('', mine) : undefined;
    }
    if (echo) {
      const heard = `${final} ${interim}`;
      if (!fromUser(heard)) return;   // her echo: ignore it
      // Cutting her off: this transcript is mixed with her voice, so keep only the user's words.
      if (state.speaking) return bargeIn(heard);
      bargeIn();
    }
    if ((state.always || (state.talk && state.convo)) && !state.awaiting) return onAlwaysSpeech(final, interim);
    onSpeech(interim, final);
  };
  return r;
}

function startRec() {
  if (!SR || rec || recPaused) return;
  rec = makeRec();
  try { rec.start(); } catch { rec = null; }
}
function stopRec() {
  const r = rec;
  rec = null;
  try { r?.abort(); } catch {}
}
// Fresh recognizer, so text already sent never leaks into the next command.
function restartRec() {
  stopRec();
  if (micOpen()) setTimeout(startRec, 250);
}

// Without natural conversation, the mic closes while she talks so she doesn't hear herself.
function pauseRecognition() {
  if (!wantsContinuous() || state.talk) return;
  cancelEndpoint();
  recPaused = true;
  stopRec();
}
function resumeRecognition() {
  if (!recPaused) return;
  recPaused = false;
  if (wantsContinuous()) setTimeout(startRec, 300);
}

function setAwaiting(v) {
  state.awaiting = v;
  clearTimeout(awaitTimer);
  if (v) awaitTimer = setTimeout(() => { setAwaiting(false); clearInterim(); }, 9000);
  refresh();
}

// Don't wait for the API's slow end-of-speech finalize. Stream interim text,
// and ~0.65s after you stop talking, send it. This keeps responses as snappy as push-to-talk.
let endpointTimer = null, alwaysText = '';
function onAlwaysSpeech(final, interim) {
  alwaysText = `${bargeText} ${final} ${interim}`.trim();
  showInterim(alwaysText);
  clearTimeout(endpointTimer);
  if (!alwaysText) return;
  endpointTimer = setTimeout(flushAlways, endpointDelay(alwaysText, !interim));
}
// How long a pause means "I'm done talking". Short, and the user gets cut off mid-thought
// ("She's" ... "beautiful, message her"); so it waits longer when the sentence sounds unfinished.
const DANGLING = /^(?:and|or|but|so|then|to|the|a|an|my|your|her|his|their|this|that|of|for|with|in|on|at|is|are|was|i|i'm|she's|he's|it's|if|because|like|um|uh|can|could|please|just|also|about|from|what|which|who|e|o|ma|però|pero|quindi|poi|per|con|che|chi|cosa|come|dove|quando|perché|perche|sono|è|il|la|lo|gli|le|un|una|di|a|da|in|su|se|anche|proprio)$/i;
function endpointDelay(text, isFinal) {
  const w = words(text);
  if (JUST_STOP.test(text.trim())) return 250;
  let ms = isFinal ? 600 : 1000;
  if (DANGLING.test(w[w.length - 1] || '')) ms += 1000;
  else if (w.length === 1 && !isFinal) ms += 400;
  return ms;
}
function flushAlways() {
  const t = (alwaysText || bargeText).trim();
  alwaysText = ''; bargeText = '';
  clearInterim();
  restartRec();
  const cmd = t.replace(WAKE, '').trim() || t;
  // "Stop" / "wait" just shut her up; there's nothing to answer.
  if (!t || t.replace(/[^\p{L}\p{N}]/gu, '').length < 2 || JUST_STOP.test(cmd)) { bargedIn = false; return maybeFollowUp(); }
  sendUser(cmd, { voice: true });
}
function cancelEndpoint() { clearTimeout(endpointTimer); alwaysText = ''; bargeText = ''; }

function onSpeech(interim, final) {
  if (state.awaiting) {
    showInterim(final || interim);
    if (final) {
      setAwaiting(false);
      sendUser(final, { voice: true });
      restartRec();
    }
    return;
  }
  if (!state.wake || !final) return;
  const m = final.match(WAKE);
  if (!m) return;
  const cmd = final.slice(m.index + m[0].length).trim();
  if (cmd.length > 3) { sendUser(cmd, { voice: true }); restartRec(); }
  else { chime(); setAwaiting(true); }
}

function pushToTalk() {
  if (!SR) return toast('Il riconoscimento vocale richiede Google Chrome o Safari. Puoi comunque scrivere.');
  if (state.awaiting) { setAwaiting(false); if (!micOpen()) stopRec(); return; }
  stopAll();
  recPaused = false;
  chime();
  setAwaiting(true);
  if (!rec) startRec();
}

$('#mic').onclick = pushToTalk;
$('#opt-wake').onchange = e => {
  state.wake = e.target.checked;
  if (state.wake) { state.always = false; $('#opt-always').checked = false; }
  localSet('fri.wake', state.wake);
  stopRec();
  if (wantsContinuous()) startRec();
  refresh();
};
$('#opt-always').onchange = e => {
  state.always = e.target.checked;
  if (state.always) { state.wake = false; $('#opt-wake').checked = false; }
  localSet('fri.always', state.always);
  stopRec();
  recPaused = false;
  if (wantsContinuous()) startRec();
  if (state.always) toast('In ascolto continuo — tutto quello che dici va a ULTRON.');
  refresh();
};
$('#opt-talk').checked = state.talk;
$('#opt-talk').onchange = e => {
  state.talk = e.target.checked;
  localSet('fri.talk', state.talk);
  if (!state.talk) { state.convo = false; clearTimeout(followTimer); if (!micOpen()) stopRec(); }
  else if (wantsContinuous()) restartRec();
  refresh();
};
$('#opt-clap').onchange = e => {
  state.clapWake = e.target.checked;
  localSet('fri.clap', state.clapWake);
  setClapDetector(state.clapWake);
  send({ type: 'keep_awake', on: state.clapWake });
  if (state.clapWake) {
    if (!clapSource) { toast('Microfono non disponibile — il risveglio con applauso richiede il microfono.'); }
    else if (!clapNodes) { toast('Non riesco ad avviare il rilevatore di applausi.'); }
    else { toast('In ascolto per un doppio applauso. Il puntino del microfono lampeggia quando lo sente.'); }
  }
};
$('#opt-auto').checked = localGet('ultron.autoApprove') === 'true';
let autoUnlock = false;   // set only while a user-confirmed gui_set turns auto-authorize on
$('#opt-auto').onchange = e => {
  if (e.target.checked && !e.isTrusted && !autoUnlock) { e.target.checked = false; return; }
  localSet('ultron.autoApprove', String($('#opt-auto').checked));
  sendConfig();
};
if ($('#opt-readonly')) {
  $('#opt-readonly').checked = localGet('ultron.readOnly') === 'true';
  $('#opt-readonly').onchange = e => {
    // La solo lettura si spegne solo con un clic vero nel pannello.
    if (!e.isTrusted && !e.target.checked) { e.target.checked = true; return; }
    localSet('ultron.readOnly', String(e.target.checked));
    sendConfig();
    toast(e.target.checked ? 'Solo lettura attiva: guardo e rispondo, ma non tocco il computer.' : 'Solo lettura spenta: posso di nuovo agire.');
  };
}
// Notifiche a fine lavoro: compaiono solo se il browser dà il permesso e la casella è attiva.
function notify(title, body) {
  try {
    if (restOn) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!$('#opt-notif')?.checked) return;
    const n = new Notification(title, { body: String(body || '').slice(0, 180), icon: '/icon-180.png', tag: 'ultron-work' });
    n.onclick = () => { window.focus(); n.close(); };
    setTimeout(() => { try { n.close(); } catch {} }, 12000);
  } catch { /* le notifiche non devono mai rompere l'interfaccia */ }
}
if ($('#opt-notif')) {
  const cb = $('#opt-notif');
  cb.checked = localGet('ultron.notif') === 'true';
  cb.onchange = async e => {
    if (e.target.checked) {
      if (!('Notification' in window)) { e.target.checked = false; toast('Questo browser non supporta le notifiche.'); return; }
      if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
      if (Notification.permission !== 'granted') {
        e.target.checked = false; localSet('ultron.notif', 'false');
        toast('Il browser non permette le notifiche. Abilital e nelle impostazioni del sito.');
        return;
      }
    }
    localSet('ultron.notif', String(e.target.checked));
    toast(e.target.checked ? 'Notifiche attive: ti avviso quando un lavoro finisce.' : 'Notifiche spente.');
  };
}
// Modalità riposo: schermo scuro, avvisi spenti, ULTRON in pausa. Si esce con il pulsante, ESC o "svegliati".
let restOn = false;
function setRest(on) {
  restOn = !!on;
  body.classList.toggle('rest', restOn);
  const rs = $('#rest-screen');
  if (rs) rs.hidden = !restOn;
  if (restOn) { try { stopAll(); } catch {} toast('Modalità riposo attiva. Dì "svegliati" o premi Riprendi.'); }
  else toast('Modalità riposo spenta.');
}
if ($('#rest-btn')) $('#rest-btn').onclick = () => setRest(true);
if ($('#rest-wake')) $('#rest-wake').onclick = () => setRest(false);
document.addEventListener('keydown', e => { if (restOn && e.key === 'Escape') { e.preventDefault(); setRest(false); } });
// Limite tempo al giorno: conta i minuti di uso e mette ULTRON in riposo quando si arriva al limite.
const usageDay = () => new Date().toLocaleDateString('sv-SE');
let usageSec = Number(localGet('ultron.usage.' + usageDay())) || 0;
let usageWarned = false;
function usageSave() {
  localSet('ultron.usage.' + usageDay(), String(Math.round(usageSec)));
  const n = $('#usage-note');
  if (n) n.textContent = `Uso di oggi: ${Math.floor(usageSec / 60)} min`;
}
const timeLimit = () => Number($('#opt-timelimit')?.value ?? localGet('ultron.timelimit') ?? 0) || 0;
if ($('#opt-timelimit')) {
  const tl = $('#opt-timelimit');
  tl.value = localGet('ultron.timelimit') || '0';
  if (![...tl.options].some(o => o.value === tl.value)) tl.value = '0';
  tl.onchange = e => {
    localSet('ultron.timelimit', e.target.value);
    usageWarned = false;
    toast(e.target.value === '0' ? 'Limite tempo spento.' : `Limite tempo: ${e.target.value} minuti al giorno.`);
  };
}
usageSave();
setInterval(() => {
  if (document.hidden || restOn) return;
  usageSec += 15;
  usageSave();
  const lim = timeLimit();
  if (lim > 0 && usageSec >= lim * 60 && !usageWarned) {
    usageWarned = true;
    toast(`Limite di ${Math.round(lim / 60 * 10) / 10} minuti al giorno raggiunto: ULTRON va in riposo.`);
    notify('Limite tempo raggiunto', 'ULTRON va in pausa per oggi. Alza il limite dal pannello per continuare.');
    setRest(true);
  }
}, 15000);
// Tema chiaro (giorno/notte): si ricorda sul dispositivo. Con il tema automatico cambia da solo (7–19).
if ($('#opt-light')) {
  const applyLight = on => document.body.classList.toggle('light', on);
  const autoLight = () => localGet('ultron.autolight') === 'true';
  const inDay = () => { const h = new Date().getHours(); return h >= 7 && h < 19; };
  const syncLight = (msg = false) => {
    const on = autoLight() ? inDay() : $('#opt-light').checked;
    applyLight(on);
    if (msg) toast(on ? 'Tema chiaro attivo.' : 'Tema scuro attivo.');
  };
  $('#opt-light').checked = localGet('ultron.light') === 'true';
  const al = $('#opt-autolight');
  if (al) {
    al.checked = autoLight();
    al.onchange = e => {
      localSet('ultron.autolight', String(e.target.checked));
      syncLight(true);
      toast(e.target.checked ? 'Tema automatico attivo: chiaro dalle 7 alle 19.' : 'Tema automatico spento.');
    };
  }
  syncLight();
  $('#opt-light').onchange = e => {
    if (autoLight()) { $('#opt-light').checked = !e.target.checked; toast('Tema automatico attivo: spegnilo per scegliere il tema a mano.'); return; }
    applyLight(e.target.checked);
    localSet('ultron.light', String(e.target.checked));
    toast(e.target.checked ? 'Tema chiaro attivo.' : 'Tema scuro attivo.');
  };
  setInterval(() => { if (autoLight()) syncLight(); }, 60000);
}
// Controllo data breach per una password: la password non lascia il PC (solo un pezzo di hash).
if ($('#breach-btn')) {
  $('#breach-btn').onclick = async () => {
    const inp = $('#breach-pw'), out = $('#breach-result');
    const pw = inp.value;
    if (!pw) { inp.focus(); return; }
    out.textContent = 'Controllo in corso…';
    try {
      const r = await (await fetch('/api/breach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pw }) })).json();
      inp.value = '';
      out.textContent = r.ok ? (r.count ? `Trovata in ${r.count} violazioni note: non usarla, cambiala.` : 'Nessuna violazione nota per questa password.') : 'Errore: ' + (r.error || 'controllo non riuscito');
    } catch { out.textContent = 'Controllo non riuscito (nessuna connessione?).'; }
  };
}
// Controllo data breach per email + chiave HIBP facoltativa
if ($('#breach-email-btn')) {
  $('#breach-email-btn').onclick = async () => {
    const inp = $('#breach-email'), out = $('#breach-result');
    const email = inp.value.trim();
    if (!email) { inp.focus(); return; }
    out.textContent = 'Controllo in corso…';
    try {
      const r = await (await fetch('/api/breach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) })).json();
      out.textContent = r.ok ? r.message : 'Errore: ' + (r.error || 'controllo non riuscito');
    } catch { out.textContent = 'Controllo non riuscito (nessuna connessione?).'; }
  };
}
if ($('#hibp-save')) {
  const status = $('#hibp-status');
  const refreshKeyStatus = async () => {
    try {
      const r = await (await fetch('/api/hibp-key', { cache: 'no-store' })).json();
      if (status) status.textContent = r.set ? 'Chiave Have I Been Pwned: impostata. Le email usano HIBP.' : 'Chiave Have I Been Pwned: non impostata. Le email usano il servizio gratuito XposedOrNot.';
    } catch { if (status) status.textContent = 'Chiave Have I Been Pwned: stato non disponibile.'; }
  };
  refreshKeyStatus();
  $('#hibp-save').onclick = async () => {
    const inp = $('#hibp-key');
    try {
      const r = await (await fetch('/api/hibp-key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: inp.value.trim() }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'chiave non salvata')); return; }
      inp.value = '';
      toast(r.set ? 'Chiave HIBP salvata.' : 'Chiave HIBP tolta.');
      refreshKeyStatus();
    } catch { toast('Chiave non salvata.'); }
  };
}
if ($('#disk-test')) $('#disk-test').onclick = () => { toast('Pulizia disco in corso…'); send({ type: 'do', tool: 'disk_report', args: {} }); };
// Documenti e riunioni: carica un file, poi ULTRON lo legge e risponde.
async function uploadDoc(file, kind) {
  const status = $('#doc-status');
  if (!file) return;
  const label = { ocr: 'Leggo la foto…', pdf: 'Leggo il PDF…', meeting: 'Preparo il verbale…' }[kind] || 'Carico…';
  if (status) status.textContent = `Carico ${file.name}…`;
  try {
    const r = await (await fetch('/api/upload?name=' + encodeURIComponent(file.name), { method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' } })).json();
    if (!r.ok) throw new Error(r.error || 'caricamento non riuscito');
    if (status) status.textContent = label;
    send({ type: 'doc', kind, path: r.path, name: r.name });
  } catch (e) { if (status) status.textContent = 'Errore: ' + e.message; }
}
for (const [sel, kind] of [['#doc-photo', 'ocr'], ['#doc-pdf', 'pdf'], ['#doc-meeting', 'meeting']]) {
  const inp = $(sel);
  if (inp) inp.onchange = e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadDoc(f, kind); };
}
$('#opt-voice').onchange = () => { if (!$('#opt-voice').checked) stopAudio(); sendConfig(); };
$('#model').onchange = () => { localSet('ultron.brain', $('#model').value); sendConfig(); };
$('#voice').onchange = () => {
  localSet('ultron.voice', $('#voice').value);
  sendConfig();
  if (quietUi) return;
  stopAudio();
  send({ type: 'preview' });
};
$('#coder').onchange = () => { localSet('ultron.coder', $('#coder').value); sendConfig(); };

// Input

$('#form').onsubmit = e => {
  e.preventDefault();
  const v = $('#input').value;
  $('#input').value = '';
  if (attachments.length) return uploadAndSend(v.trim());
  sendUser(v);
};
document.querySelectorAll('.chip').forEach(c => (c.onclick = () => sendUser(c.dataset.cmd)));

// Voice control: pitch, speed, volume
const TEST_LINES = [
  "Com'è questa, capo? Tono e velocità, su misura.",
  "Voce calibrata. Sono tutto orecchi.",
  "Ti piace? Posso salire o scendere.",
];
function paintVoice() {
  $('#pitch').value = voice.pitch; $('#pitch-val').textContent = voice.pitch.toFixed(2) + '×';
  $('#speed').value = voice.speed; $('#speed-val').textContent = voice.speed.toFixed(2) + '×';
  $('#vol').value = voice.volume;  $('#vol-val').textContent = Math.round(voice.volume * 100) + '%';
  document.querySelectorAll('#vpresets .chip').forEach(c =>
    c.classList.toggle('active', Math.abs(+c.dataset.pitch - voice.pitch) < 0.001 && Math.abs(+c.dataset.speed - voice.speed) < 0.001));
}
let voiceSaveTimer;
function voiceChanged(preview) {
  preview = preview && !quietUi;
  paintVoice();
  localSet('fri.pitch', voice.pitch); localSet('fri.speed', voice.speed); localSet('fri.vol', voice.volume);
  if (voiceGain) voiceGain.gain.value = voice.volume;
  if (inApp) nativeBridge.postMessage({ cmd: 'volume', value: voice.volume });
  clearTimeout(voiceSaveTimer);
  voiceSaveTimer = setTimeout(() => {
    sendConfig();
    if (preview) { stopAudio(); send({ type: 'voice_test', text: TEST_LINES[Math.floor(Math.random() * TEST_LINES.length)] }); }
  }, 350);
}
$('#pitch').oninput = e => { voice.pitch = +e.target.value; voiceChanged(true); };
$('#speed').oninput = e => { voice.speed = +e.target.value; voiceChanged(true); };
$('#vol').oninput = e => { voice.volume = +e.target.value; voiceChanged(false); };
$('#voice-test').onclick = () => { sendConfig(); stopAudio(); send({ type: 'voice_test', text: TEST_LINES[0] }); };
$('#voice-reset').onclick = () => { voice.pitch = 1; voice.speed = 1; voiceChanged(true); };
document.querySelectorAll('#vpresets .chip').forEach(c => c.onclick = () => {
  voice.pitch = +c.dataset.pitch; voice.speed = +c.dataset.speed; voiceChanged(true);
});
paintVoice();

// Live countdown timers
let timerState = [];
function renderTimers(list) { timerState = list; drawTimers(); }
function drawTimers() {
  const box = $('#timers');
  if (!box) return;
  box.innerHTML = '';
  for (const t of timerState) {
    const left = Math.max(0, Math.round((t.end - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    const el = document.createElement('div');
    el.className = 'timer' + (left <= 10 ? ' ending' : '');
    el.innerHTML = `<span class="tleft">${mm}:${ss}</span><span class="tlabel"></span><button class="tx" title="Cancel">✕</button>`;
    el.querySelector('.tlabel').textContent = t.label || 'Timer';
    el.querySelector('.tx').onclick = () => send({ type: 'cancel_timer', id: t.id });
    box.appendChild(el);
  }
}
setInterval(() => { if (timerState.length) drawTimers(); }, 1000);

// Scheduled jobs panel
function renderJobs(list) {
  const box = $('#jobs');
  if (!box) return;
  box.innerHTML = '';
  if (!list.length) { box.innerHTML = '<li class="mem-empty">Nessun promemoria o controllo</li>'; return; }
  const icon = { reminder: '\u23F0', task: '\u2699\uFE0F', watch: '\uD83D\uDC41' };
  for (const j of list) {
    const li = document.createElement('li');
    li.className = 'job';
    const when = j.type === 'watch' ? `ogni ${j.every_minutes}m`
      : new Date(j.fire).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + (j.daily ? ' · ogni giorno' : '');
    li.innerHTML = `<span class="ji"></span><span class="jt"></span><span class="jw"></span><button class="mx" title="Annulla">\u00d7</button>`;
    li.querySelector('.ji').textContent = icon[j.type] || '\u2022';
    li.querySelector('.jt').textContent = j.text || j.prompt || j.label || '';
    li.querySelector('.jw').textContent = when;
    li.querySelector('.mx').onclick = () => send({ type: 'do', tool: 'cancel_reminder', args: { query: j.text || j.prompt || j.label } });
    box.appendChild(li);
  }
}

// Memory panel: fatti attivi con data e scadenza, modifica, cancellazione; ricerca, diario, backup.
const memDay = t => t ? new Date(t).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
function memPost(op, body = {}) {
  return fetch('/api/memory', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, ...body }) })
    .then(r => r.json()).catch(e => ({ ok: false, error: e.message }));
}
function memFactItem(f, box) {
  const li = document.createElement('li');
  li.className = 'mem';
  const meta = [f.time ? memDay(f.time) : '', f.expiresAt ? `scade ${memDay(f.expiresAt)}` : ''].filter(Boolean).join(' · ');
  li.innerHTML = `<span class="mem-text"></span>${meta ? `<small class="mem-meta">${escHtml(meta)}</small>` : ''}<button class="mx mem-edit" title="Modifica">✎</button><button class="mx mem-del" title="Dimentica">×</button>`;
  li.querySelector('.mem-text').textContent = f.text;
  li.querySelector('.mem-edit').onclick = () => {
    const t = prompt('Modifica il fatto:', f.text);
    if (t === null || !t.trim()) return;
    const d0 = f.expiresAt ? Math.max(1, Math.round((f.expiresAt - Date.now()) / 86400e3)) : '';
    const ds = prompt('Giorni di validità (lascia vuoto = per sempre):', String(d0));
    if (ds === null) return;
    memPost('edit', { id: f.id, text: t.trim(), days: ds.trim() === '' ? null : Number(ds) }).then(r => {
      if (!r.ok) toast('Errore: ' + (r.error || 'modifica non riuscita'));
      refreshMemory();
    });
  };
  li.querySelector('.mem-del').onclick = () => memPost('delete', { id: f.id }).then(() => refreshMemory());
  box.appendChild(li);
}
function renderMemory(facts) {
  const box = $('#memory');
  if (!box) return;
  box.innerHTML = '';
  if (!facts.length) { box.innerHTML = '<li class="mem-empty">Ancora niente — dì “ricorda …”</li>'; return; }
  for (const f of facts.slice().reverse()) memFactItem(f, box);
}
let memView = null;
async function refreshMemory() {
  const q = ($('#mem-q')?.value || '').trim();
  try {
    const r = await (await fetch('/api/memory' + (q ? `?q=${encodeURIComponent(q)}` : ''), { cache: 'no-store' })).json();
    if (!r.ok) return;
    memView = r;
    const res = $('#mem-results');
    if (res) {
      res.innerHTML = '';
      if (q) {
        const head = document.createElement('div');
        head.className = 'mem-sub';
        head.textContent = `Risultati per “${q}”: ${(r.facts || []).length} fatti, ${(r.journal || []).length} voci del diario`;
        res.appendChild(head);
        const ul = document.createElement('ul');
        for (const f of (r.facts || [])) memFactItem(f, ul);
        res.appendChild(ul);
        for (const j of (r.journal || [])) {
          const d = document.createElement('div'); d.className = 'mem-jitem'; d.textContent = `${memDay(j.t)} — ${j.summary}`; res.appendChild(d);
        }
      }
    }
    const jour = $('#mem-journal');
    if (jour) {
      const list = (r.journal || []).slice(0, 10);
      jour.innerHTML = list.length ? '<div class="mem-sub">Diario delle conversazioni</div>' : '';
      list.forEach((j, i) => {
        const d = document.createElement('div');
        d.className = 'mem-jitem';
        d.innerHTML = '<span></span><button class="mx" title="Elimina voce">×</button>';
        d.querySelector('span').textContent = `${memDay(j.t)} — ${String(j.summary || '').slice(0, 220)}`;
        d.querySelector('.mx').onclick = () => { if (confirm('Eliminare questa voce del diario?')) memPost('journal_delete', { index: i }).then(() => refreshMemory()); };
        jour.appendChild(d);
      });
    }
    const bk = $('#mem-backups');
    if (bk) {
      const days = r.backups || [];
      const html = [`<div class="mem-sub">Backup (cifrati AES-256${r.extraDir ? `, copia in più: ${escHtml(r.extraDir)}` : ''})</div>`];
      if (days.length) {
        html.push('<div class="mem-backup-row">' + days.slice(0, 6).map(d => `<span class="pill"><i></i>${escHtml(d)}</span><button class="btn mem-restore" data-day="${escHtml(d)}" type="button">Ripristina</button>`).join(' ') + '</div>');
      } else html.push('<div class="phone-note">Nessun backup ancora.</div>');
      html.push(`<div class="mem-tools"><input id="mem-backup-dir" placeholder="Cartella copia in più (vuoto = nessuna)" value="${escHtml(r.extraDir || '')}" aria-label="Cartella copia in più"><button class="btn" id="mem-backup-save" type="button">Salva</button><button class="btn" id="mem-backup-now" type="button" title="Crea subito un backup cifrato della memoria">Backup ora</button></div>`);
      bk.innerHTML = html.join('');
      bk.querySelectorAll('.mem-restore').forEach(b => b.onclick = () => {
        if (!confirm(`Ripristinare la memoria del ${b.dataset.day}? Quello che c'è ora viene sostituito.`)) return;
        memPost('restore', { day: b.dataset.day }).then(x => { toast(x.ok ? `Memoria ripristinata dal ${b.dataset.day}.` : 'Errore: ' + (x.error || 'ripristino non riuscito')); refreshMemory(); });
      });
      const bn = bk.querySelector('#mem-backup-now');
      if (bn) bn.onclick = () => memPost('backup', {}).then(x => {
        toast(x.ok ? `Backup creato: ${x.backedUp?.files || 0} file cifrati.` : 'Errore: ' + (x.error || 'backup non riuscito'));
        refreshMemory();
      });
      const sb = bk.querySelector('#mem-backup-save');
      if (sb) sb.onclick = () => memPost('set_backup_dir', { dir: bk.querySelector('#mem-backup-dir').value.trim() }).then(x => {
        toast(x.ok ? (x.extraDir ? 'Copia in più impostata.' : 'Copia in più tolta.') : 'Errore: ' + (x.error || 'cartella non valida'));
        refreshMemory();
      });
    }
  } catch { /* il pannello resta con gli ultimi dati */ }
}
$('#mem-clear').onclick = () => { if (confirm('Dimenticare tutto quello che ULTRON ha memorizzato?')) send({ type: 'do', tool: 'forget', args: { query: 'everything' } }); };
$('#mem-search')?.addEventListener('click', refreshMemory);
$('#mem-q')?.addEventListener('keydown', e => { if (e.key === 'Enter') refreshMemory(); });
$('#mem-export')?.addEventListener('click', async () => {
  try {
    const r = await (await fetch('/api/memory', { cache: 'no-store' })).json();
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), facts: r.facts || [], journal: r.journal || [] }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ultron-memoria-${new Date().toLocaleDateString('sv-SE')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch { toast('Esportazione non riuscita.'); }
});
$('#mem-import')?.addEventListener('change', async e => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const r = await memPost('import', { data });
    toast(r.ok ? `Importati ${r.imported?.facts || 0} fatti e ${r.imported?.journal || 0} voci del diario.` : 'Errore: ' + (r.error || 'importazione non riuscita'));
    refreshMemory();
  } catch { toast('Il file non è un JSON valido.'); }
});
// Esporta/importa tutto (memoria, diario, casa, azienda, prefs e altro; le chiavi restano fuori).
$('#all-export')?.addEventListener('click', async () => {
  try {
    const r = await (await fetch('/api/all', { cache: 'no-store' })).json();
    if (!r.ok) { toast('Errore: ' + (r.error || 'esportazione non riuscita')); return; }
    const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ultron-tutto-${new Date().toLocaleDateString('sv-SE')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`Esportati ${Object.keys(r.files || {}).length} file. Le chiavi di accesso non sono incluse.`);
  } catch { toast('Esportazione non riuscita.'); }
});
$('#all-import')?.addEventListener('change', async e => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const files = data && typeof data.files === 'object' ? data.files : null;
    if (!files) { toast('File di esportazione non valido.'); return; }
    if (!confirm('Importare tutto? I dati attuali vengono salvati prima in un backup.')) return;
    const r = await (await fetch('/api/all', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ files }) })).json();
    toast(r.ok ? `Importati ${r.imported?.length || 0} file. Backup in ${r.backup || 'memory/backups'}.` : 'Errore: ' + (r.error || 'importazione non riuscita'));
    refreshMemory();
    loadCompany(true).then(() => { if (sectorOpen) paintSector(); });
  } catch { toast('Il file non è un JSON valido.'); }
});

// Battery readout on the Core pill
function updateBattery(b) {
  const pill = $('#pill-core');
  if (!pill) return;
  const bolt = b.charging ? '⚡' : '';
  pill.lastChild && pill.lastChild.nodeType === 3
    ? (pill.lastChild.textContent = `Nucleo ${b.percent}%${bolt}`)
    : pill.append(` Nucleo ${b.percent}%${bolt}`);
}

window.addEventListener('keydown', e => {
  if (state.confirmOpen) {
    if (!e.isTrusted) return;
    if (e.key === 'Enter') { e.preventDefault(); closeConfirm(true); }
    if (e.key === 'Escape') { e.preventDefault(); closeConfirm(false); }
    return;
  }
  if (e.key === 'Escape' && document.activeElement?.closest?.('#term')) return;   // Escape belongs to the shell there
  if (e.key === 'Escape') { stopAll(); setAwaiting(false); return; }
  if (e.ctrlKey && e.shiftKey && (e.key === 'L' || e.key === 'l')) {
    e.preventDefault();
    readAloud();
    return;
  }
  const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (e.code === 'Space' && !typing && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && $('#boot').classList.contains('gone')) {
    e.preventDefault();
    pushToTalk();
  }
});

function localGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function localSet(k, v) { try { localStorage.setItem(k, v); } catch {} }

// Cronologia conversazioni: cerca e rileggi quello che ci siamo detti (per profilo).
function histWhen(t) {
  const d = new Date(t);
  if (isNaN(d)) return '';
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}
async function refreshHistory() {
  const box = $('#history');
  if (!box) return;
  const q = ($('#hist-q')?.value || '').trim();
  try {
    const r = await (await fetch('/api/history' + (q ? `?q=${encodeURIComponent(q)}` : ''), { cache: 'no-store' })).json();
    const list = r.entries || [];
    if (!list.length) { box.innerHTML = `<li class="hist-empty">${q ? 'Nessun risultato.' : 'Ancora nessuna conversazione.'}</li>`; return; }
    box.innerHTML = '';
    for (const e of list) {
      const li = document.createElement('li');
      li.className = 'hist-item ' + (e.role === 'user' ? 'user' : 'ultron');
      if (e.role === 'user') li.title = 'Clic per rimettere il testo nella barra';
      const who = document.createElement('b'); who.textContent = e.role === 'user' ? 'Tu' : 'ULTRON';
      const time = document.createElement('small'); time.textContent = histWhen(e.t);
      const p = document.createElement('span'); p.textContent = String(e.text || '').slice(0, 240);
      li.append(who, time, p);
      li.onclick = () => { if (e.role === 'user') { const inp = $('#input'); if (inp) { inp.value = e.text; inp.focus(); } } };
      box.appendChild(li);
    }
  } catch { box.innerHTML = '<li class="hist-empty">Cronologia non disponibile adesso.</li>'; }
}
$('#hist-search')?.addEventListener('click', refreshHistory);
$('#hist-q')?.addEventListener('keydown', e => { if (e.key === 'Enter') refreshHistory(); });
refreshHistory();
setInterval(() => { if (!document.hidden) refreshHistory(); }, 60000);

// Self-control
// ULTRON's own interface is hers to change: settings, theme, CSS, elements and scripts.
// The server saves theme/CSS/edits/scripts in memory/gui.json and restoreGui() replays them on load.

// Legge ad alta voce il testo selezionato, oppure l'ultima risposta di ULTRON.
function readAloud() {
  const sel = String(window.getSelection?.() || '').replace(/\s+/g, ' ').trim();
  let text = sel;
  if (!text) {
    const lines = [...document.querySelectorAll('#log .line.ultron p')];
    for (let i = lines.length - 1; i >= 0; i--) {
      const t = lines[i].textContent.replace(/\s+/g, ' ').trim();
      if (t) { text = t; break; }
    }
  }
  if (!text) return toast('Non cè niente da leggere: parla con ULTRON o seleziona un testo.');
  stopAudio();
  send({ type: 'speak_text', text: text.slice(0, 4000) });
}

const SETTINGS = {
  voice_output: '#opt-voice', always_listening: '#opt-always', wake_word: '#opt-wake', conversation: '#opt-talk',
  clap_wake: '#opt-clap', auto_approve: '#opt-auto', read_only: '#opt-readonly',
  pitch: '#pitch', speed: '#speed', volume: '#vol',
  model: '#model', coder: '#coder', voice: '#voice',
};
const SETTING_ALIASES = {
  tts: 'voice_output', speech: 'voice_output', always: 'always_listening', listening: 'always_listening', readonly: 'read_only', solo_lettura: 'read_only',
  wake: 'wake_word', natural_conversation: 'conversation', barge_in: 'conversation', clap: 'clap_wake', clap_to_wake: 'clap_wake', auto_authorize: 'auto_approve',
  neural_core: 'model', builder_core: 'coder', coder_model: 'coder', preset: 'voice_preset', cam: 'camera',
};
const truthy = v => v === true || /^(on|true|yes|1|enabled?)$/i.test(String(v).trim());

// While ULTRON flips her own controls: no voice previews, which would start a new turn and cut her off.
let quietUi = false;
function quiet(fn) { quietUi = true; try { fn(); } finally { quietUi = false; } }

function readSetting(key) {
  const el = $(SETTINGS[key]);
  if (el.type === 'checkbox') return el.checked;
  if (el.tagName === 'SELECT') return el.selectedOptions[0]?.textContent || el.value;
  return key === 'volume' ? Math.round(el.value * 100) : Number(el.value);
}

async function applySetting(name, value, confirmed) {
  const key = SETTING_ALIASES[name] || name;
  if (key === 'camera') {
    const on = truthy(value);
    await (on ? startCamera() : stopCamera());
    return state.camOn === on ? { ok: true, message: `Camera ${on ? 'on' : 'off'}` } : { ok: false, error: 'Camera unavailable' };
  }
  if (key === 'voice_preset') {
    const chip = [...document.querySelectorAll('#vpresets .chip')].find(c => c.textContent.toLowerCase() === String(value).toLowerCase().trim());
    if (!chip) return { ok: false, error: `No voice preset "${value}"` };
    quiet(() => chip.click());
    return { ok: true, message: `Preset voce ${chip.textContent}: tono ${voice.pitch}, velocità ${voice.speed}` };
  }
  const el = SETTINGS[key] && $(SETTINGS[key]);
  if (!el) return { ok: false, error: `Unknown setting "${name}". Settings: ${[...Object.keys(SETTINGS), 'camera', 'voice_preset'].join(', ')}` };
  if (el.type === 'checkbox') {
    const on = truthy(value);
    if (key === 'auto_approve' && on && !el.checked && !confirmed) return { ok: false, error: "Turning auto-authorize on needs the user's approval" };
    el.checked = on;
    autoUnlock = key === 'auto_approve';
    quiet(() => el.dispatchEvent(new Event('change')));
    autoUnlock = false;
  } else if (el.tagName === 'SELECT') {
    const want = String(value ?? '').toLowerCase().trim();
    const opts = [...el.options];
    const opt = opts.find(o => o.value.toLowerCase() === want || o.textContent.toLowerCase() === want)
      || (want && opts.find(o => o.textContent.toLowerCase().includes(want)));
    if (!opt) return { ok: false, error: `Nessuna opzione ${key} chiamata "${value}". Opzioni: ${opts.map(o => o.textContent).join(', ')}` };
    el.value = opt.value;
    quiet(() => el.dispatchEvent(new Event('change')));
  } else {
    let v = Number(value);
    if (!Number.isFinite(v)) return { ok: false, error: `${key} needs a number` };
    if (key === 'volume' && (v >= 1 || Number.isInteger(v))) v /= 100;   // 0–100, or a 0–1 fraction
    el.value = v;   // the range input clamps to its min/max
    quiet(() => el.dispatchEvent(new Event('input')));
  }
  return { ok: true, message: `${key.replace(/_/g, ' ')} is now ${readSetting(key)}` };
}

// Theme: one accent colour drives every CSS variable and the bubble
const THEMES = { purple: '#b45cff', red: '#ff2d2d', gold: '#ffc23d', yellow: '#ffe14d', orange: '#ff7a1a', green: '#2dff8f',
  cyan: '#00d8ff', blue: '#3d8bff', pink: '#ff4fd8', white: '#dfe7f2' };
const PALETTE_LIST = [
  { name: 'red', label: 'Rosso plasma', color: THEMES.red },
  { name: 'cyan', label: 'Ciano', color: THEMES.cyan },
  { name: 'green', label: 'Verde', color: THEMES.green },
  { name: 'gold', label: 'Oro', color: THEMES.gold },
  { name: 'orange', label: 'Arancio', color: THEMES.orange },
  { name: 'purple', label: 'Viola', color: THEMES.purple },
  { name: 'blue', label: 'Blu', color: THEMES.blue },
  { name: 'pink', label: 'Rosa', color: THEMES.pink },
  { name: 'white', label: 'Bianco', color: THEMES.white },
  { name: 'yellow', label: 'Giallo', color: THEMES.yellow },
];
let theme = null;   // applied theme; null = the stylesheet's defaults

const cssColor = (() => {
  const ctx = document.createElement('canvas').getContext('2d');
  return c => {   // any opaque CSS colour -> '#rrggbb', else null
    ctx.fillStyle = '#000001';
    ctx.fillStyle = String(c || '');
    return ctx.fillStyle !== '#000001' && ctx.fillStyle.startsWith('#') ? ctx.fillStyle : null;
  };
})();

function hslOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0];
}

function buildTheme({ color, background, vars, orb: orbColors }) {
  const name = String(color || '').trim().toLowerCase();
  let t;
  if (name) {
    const accent = cssColor(THEMES[name] || name);
    if (!accent) throw new Error(`Unknown colour "${color}". Try ${Object.keys(THEMES).join(', ')}, a CSS colour name or a #hex.`);
    const [r, g, b] = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
    const [h, s] = hslOf(r, g, b);
    const c = (dh, sat, l, a = 1) => `hsla(${Math.round(h + dh + 360) % 360}, ${Math.round(sat)}%, ${l}%, ${a})`;
    const hex = (...a) => cssColor(c(...a));
    // Same lightness ladder as the stock purple palette, rotated to the new hue.
    t = {
      name: THEMES[name] ? name : accent,
      vars: {
        '--cyan': accent, '--accent-rgb': `${r}, ${g}, ${b}`,
        '--cyan-2': hex(0, s, 83), '--blue': hex(-10, s, 58), '--deep': hex(-5, Math.min(s, 78), 18),
        '--text': hex(-5, s, 93), '--muted': c(0, s, 83, 0.55),
        '--line': `rgba(${r}, ${g}, ${b}, 0.24)`, '--line-strong': `rgba(${r}, ${g}, ${b}, 0.52)`,
        '--panel': c(-5, Math.min(s, 71), 11, 0.42), '--bg': hex(-4, Math.min(s, 76), 3.5),
      },
      orb: [hex(-2, s, 72), hex(17, s, 81), hex(10, s, 97)],
    };
  } else {
    t = theme ? structuredClone(theme) : { name: 'custom', vars: {}, orb: [] };   // tweak what's there
  }
  if (background) {
    const bg = cssColor(background);
    if (!bg) throw new Error(`Unknown background colour "${background}"`);
    t.vars['--bg'] = bg;
  }
  if (vars && typeof vars === 'object') Object.assign(t.vars, vars);
  if (Array.isArray(orbColors)) t.orb = orbColors.map((col, i) => cssColor(col) || t.orb[i]);
  return t;
}

function applyTheme(t) {
  clearTheme();
  for (const [k, v] of Object.entries(t.vars || {})) document.documentElement.style.setProperty(k, v);
  const [a, b, c] = t.orb || [];
  orb.setColors(a, b, c, t.vars?.['--bg']);
  theme = t;
  syncPaletteUI();
}

function clearTheme() {
  for (const k of Object.keys(theme?.vars || {})) document.documentElement.style.removeProperty(k);
  orb.resetColors();
  theme = null;
  syncPaletteUI();
}

// Palette: the swatches in both side panels recolour the whole interface, background and core.
function syncPaletteUI() {
  const active = theme?.name || '';
  document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('active', b.dataset.palette === active));
  const hex = (theme?.vars?.['--cyan'] || getComputedStyle(document.documentElement).getPropertyValue('--cyan')).trim();
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    document.querySelectorAll('.pal-custom input').forEach(i => { i.value = hex; });
  }
}

function paletteApply(color, persist = true) {
  let t;
  try { t = buildTheme({ color }); } catch (e) { toast(e.message); return; }
  applyTheme(t);
  if (persist) {
    send({ type: 'save_theme', theme });
    toast(`Palette: ${theme.name}`);
  }
}

function buildPaletteUI() {
  document.querySelectorAll('[data-palettes]').forEach(box => {
    for (const p of PALETTE_LIST) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.dataset.palette = p.name;
      b.style.setProperty('--sw', p.color);
      b.title = p.label;
      b.setAttribute('aria-label', `Palette ${p.label}`);
      b.onclick = () => paletteApply(p.name, true);
      box.appendChild(b);
    }
  });
  document.querySelectorAll('.pal-custom input').forEach(inp => {
    inp.addEventListener('input', () => paletteApply(inp.value, false));
    inp.addEventListener('change', () => paletteApply(inp.value, true));
  });
  document.querySelectorAll('[data-pal-reset]').forEach(b => (b.onclick = () => {
    clearTheme();
    send({ type: 'save_theme', theme: null });
    toast('Colori riportati al predefinito.');
  }));
  syncPaletteUI();
}
buildPaletteUI();

function setCss(id, css) {
  let el = document.getElementById(`gui-css-${id}`);
  if (css == null) return el?.remove();
  if (!el) {
    el = Object.assign(document.createElement('style'), { id: `gui-css-${id}`, className: 'gui-css' });
    document.head.appendChild(el);
  }
  el.textContent = css;
}

// Element edits, each with an undo so gui_reset can put things back without a reload
const undo = [];
const NO_CLICK = '#mic, .chip[data-cmd], #voice-test, #cam-analyze, .send, #approve, #boot-btn';

function applyEdit({ selector, action, value, name }) {
  const els = [...document.querySelectorAll(selector)];
  if (!els.length) throw new Error(`Nothing matches "${selector}"`);
  const snapAttrs = el => {
    const attrs = [...el.attributes].map(a => [a.name, a.value]);
    undo.push(() => { [...el.attributes].forEach(a => el.removeAttribute(a.name)); attrs.forEach(([k, v]) => el.setAttribute(k, v)); });
  };
  const snapKids = el => { const kids = [...el.childNodes]; undo.push(() => el.replaceChildren(...kids)); };
  for (const el of els) {
    switch (action) {
      case 'hide': snapAttrs(el); el.style.display = 'none'; break;
      case 'show':
        snapAttrs(el);
        el.hidden = false;
        el.style.display = '';
        if (getComputedStyle(el).display === 'none') el.style.display = 'block';
        break;
      case 'remove': {
        const parent = el.parentNode, next = el.nextSibling;
        undo.push(() => parent.insertBefore(el, next));
        el.remove();
        break;
      }
      case 'text': snapKids(el); el.textContent = String(value ?? ''); break;
      case 'html': snapKids(el); el.innerHTML = String(value ?? ''); break;
      case 'append': case 'prepend': {
        const tpl = document.createElement('template');
        tpl.innerHTML = String(value ?? '');
        const nodes = [...tpl.content.childNodes];
        el[action](...nodes);
        undo.push(() => nodes.forEach(n => n.remove()));
        break;
      }
      case 'style':
        snapAttrs(el);
        if (value && typeof value === 'object') {
          for (const [k, v] of Object.entries(value)) el.style.setProperty(k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), v);
        } else el.style.cssText += ';' + value;
        break;
      case 'attr':
        if (!name) throw new Error('attr needs "name"');
        snapAttrs(el);
        value == null ? el.removeAttribute(name) : el.setAttribute(name, value);
        break;
      case 'add_class': case 'remove_class':
        snapAttrs(el);
        el.classList[action === 'add_class' ? 'add' : 'remove'](...String(value || '').split(/\s+/).filter(Boolean));
        break;
      case 'click':
        if (el.matches(NO_CLICK)) throw new Error('That button starts a new turn and would cut you off. Do the task directly instead.');
        quiet(() => el.click());
        break;
      case 'scroll':
        if (value === 'top') el.scrollTop = 0;
        else if (value === 'bottom') el.scrollTop = el.scrollHeight;
        else el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        break;
      default: throw new Error(`Unknown action "${action}"`);
    }
  }
  return { ok: true, message: `${action} applied to ${els.length} element${els.length > 1 ? 's' : ''}`, persist: !['click', 'scroll'].includes(action) };
}

// Raw JavaScript, run in the page's global scope (not this module's)
const AsyncFunction = (async () => {}).constructor;
function runJs(code) {
  let fn;
  try { fn = new AsyncFunction(`return (${code}\n)`); } catch { fn = new AsyncFunction(code); }   // expression, else statements
  return fn();
}
function describe(v) {
  if (v instanceof Node) return (v.outerHTML ?? v.textContent ?? '').slice(0, 1500);
  if (v instanceof NodeList || v instanceof HTMLCollection) return [...v].map(describe).join('\n').slice(0, 2000);
  try { const j = JSON.stringify(v); return j === undefined ? String(v) : j.slice(0, 2000); } catch { return String(v).slice(0, 2000); }
}

function guiState() {
  const settings = Object.fromEntries(Object.keys(SETTINGS).map(k => [k, readSetting(k)]));
  settings.camera = state.camOn;
  const options = sel => [...$(sel).options].map(o => o.textContent);
  const shown = el => getComputedStyle(el).display === 'contents'
    ? [...el.children].some(c => c.getClientRects().length) : el.getClientRects().length > 0;
  const layout = [...document.body.querySelectorAll('[id]')]
    .filter(el => (!el.closest('svg') || el.id === 'rings') && !el.closest('#boot'))
    .map(el => {
      const text = el.children.length ? '' : el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
      return `#${el.id} ${el.tagName.toLowerCase()}${shown(el) ? '' : ' (hidden)'}${text ? ` "${text}"` : ''}`;
    });
  return {
    ok: true, settings,
    options: { model: options('#model'), coder: options('#coder'), voice: options('#voice'), voice_preset: [...document.querySelectorAll('#vpresets .chip')].map(c => c.textContent) },
    theme: theme?.name || 'default red',
    custom_css: [...document.querySelectorAll('style.gui-css')].map(s => s.id.slice('gui-css-'.length)),
    layout,
  };
}

function resetGui(what = 'all') {
  const all = what === 'all';
  if (all || what === 'theme') clearTheme();
  if (all || what === 'css') document.querySelectorAll('style.gui-css').forEach(s => s.remove());
  if (all || what === 'edits') while (undo.length) try { undo.pop()(); } catch {}
  const note = all || what === 'scripts' ? ' Effects of scripts that already ran clear on the next reload.' : '';
  return { ok: true, message: `Reset ${all ? 'my whole interface' : what}.${note}` };
}

async function guiOp(op, a) {
  try {
    switch (op) {
      case 'state': return guiState();
      case 'set': return await applySetting(String(a.setting || '').toLowerCase().trim().replace(/[\s-]+/g, '_'), a.value, a.confirmed);
      case 'theme':
        if (/^(default|reset|original|none)$/i.test(String(a.color || '').trim())) { clearTheme(); return { ok: true, message: 'Tema predefinito ripristinato', theme: null }; }
        applyTheme(buildTheme(a));
        return { ok: true, message: `Theme is now ${theme.name}`, theme };
      case 'css': setCss(a.id, a.css); return { ok: true, message: a.css == null ? `Removed CSS "${a.id}"` : `CSS "${a.id}" applied` };
      case 'edit': return applyEdit(a);
      case 'js': return { ok: true, result: describe(await runJs(String(a.code))) };
      case 'reset': return resetGui(a.what);
    }
    return { ok: false, error: `Unknown interface operation "${op}"` };
  } catch (e) { return { ok: false, error: e.message }; }
}

async function restoreGui() {
  if (new URLSearchParams(location.search).has('safe')) return toast('Modalità sicura: le modifiche salvate all’interfaccia non vengono caricate.');
  let g;
  try { g = await (await fetch('/api/gui')).json(); } catch { return; }
  try { if (g.theme) applyTheme(g.theme); } catch {}
  for (const [id, css] of Object.entries(g.css || {})) setCss(id, css);
  for (const e of g.edits || []) try { applyEdit(e); } catch {}
  for (const code of Object.values(g.scripts || {})) runJs(code).catch(e => console.warn('[gui script]', e));
}

// Phone link
// A phone opens this page over Tailscale. It pairs once with a code shown on the Mac and keeps
// the device token in a cookie (sent with every request and the WebSocket) and localStorage.

const isRemote = !['localhost', '127.0.0.1'].includes(location.hostname);
const deviceName = () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad'
  : /Android/.test(navigator.userAgent) ? 'Android phone' : 'PC';
function setDeviceCookie(token) {
  document.cookie = `ultron_device=${encodeURIComponent(token)}; path=/; max-age=31536000; samesite=strict${location.protocol === 'https:' ? '; secure' : ''}`;
}
if (isRemote) {
  body.classList.add('remote');
  const saved = localGet('fri.device');
  if (saved) setDeviceCookie(saved);   // before any request, so /api/gui etc. go through
}

(async function checkPairing() {
  if (!isRemote) return;
  let who = {};
  try { who = await (await fetch('/api/whoami')).json(); } catch {}
  $('#phone-mac').textContent = $('#pair-mac').textContent = who.mac || 'il tuo computer';
  if (who.guest) {
    body.classList.add('guest');
    const rp = $('#remote-profile');
    if (rp) {
      rp.hidden = false;
      rp.textContent = `Profilo amico: ${who.profile || 'Amico'}. Puoi fare tutto come il proprietario, con il tuo aspetto, i tuoi colori e la tua memoria. Non puoi modificare il prompt.`;
    }
  }
  if (who.paired) return;
  $('#boot-btn').hidden = true;
  $('#pair-form').hidden = false;
  $('#pair-in').focus();
})();

$('#pair-form').onsubmit = async e => {
  e.preventDefault();
  $('#pair-msg').textContent = '';
  let r;
  try {
    r = await (await fetch('/api/pair', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: $('#pair-in').value.replace(/\D/g, ''), pin: ($('#pair-pin')?.value || '').replace(/\D/g, ''), name: deviceName() }) })).json();
  } catch { r = { ok: false, error: "Can't reach the computer" }; }
  if (!r.ok) { $('#pair-msg').textContent = r.error; return; }
  localSet('fri.device', r.token);
  setDeviceCookie(r.token);
  location.reload();
};

if (inApp) {
  $('#app-settings').hidden = false;
  $('#app-settings').onclick = () => window.webkit.messageHandlers.ultron.postMessage({ cmd: 'settings' });
}

$('#shortcut-key').onclick = async () => {
  try { await navigator.clipboard.writeText(localGet('fri.device') || ''); toast('Chiave copiata. Incollala nell’intestazione X-Ultron-Token del Comando Rapido.'); }
  catch { toast("Non riesco a copiare la chiave"); }
};

// Mac side: paired devices and pairing codes
let pairTimer = null;
function renderDevices({ list = [], pairing, links = [] }) {
  const box = $('#devices');
  box.innerHTML = '';
  if (!list.length) box.innerHTML = '<li class="mem-empty">Nessun telefono abbinato</li>';
  for (const d of list) {
    const li = document.createElement('li');
    li.className = d.online ? 'online' : '';
    li.innerHTML = '<i></i><span></span><small></small><button class="mx rot" title="Nuovo token">↻</button><button class="mx del" title="Disabbina">×</button>';
    li.querySelector('span').textContent = d.role === 'guest' ? `${d.name} · amico ${d.profile || ''}${d.hasPin ? ' · PIN' : ''}`.trim() : d.name;
    li.querySelector('small').textContent = d.online ? 'online' : new Date(d.seen).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
    li.querySelector('.rot').onclick = () => confirm(`Generare un nuovo token per ${d.name}? Il vecchio smette di funzionare subito.`) && send({ type: 'device_rotate', id: d.id });
    li.querySelector('.del').onclick = () => confirm(`Disabbinare ${d.name}? Servirà un nuovo codice per collegarsi.`) && send({ type: 'device_revoke', id: d.id });
    if (d.role === 'guest') {
      const pinBtn = document.createElement('button');
      pinBtn.className = 'mx'; pinBtn.title = d.hasPin ? 'Cambia o togli PIN' : 'Metti un PIN';
      pinBtn.textContent = d.hasPin ? '🔒' : 'PIN';
      pinBtn.style.fontSize = '9px';
      pinBtn.onclick = () => {
        const pin = prompt('PIN per il profilo amico (4-8 cifre). Lascia vuoto per toglierlo:', '');
        if (pin === null) return;
        send({ type: 'device_pin', id: d.id, pin });
      };
      li.insertBefore(pinBtn, li.querySelector('.del'));
    }
    box.appendChild(li);
  }
  $('#pair-show').hidden = !pairing;
  clearTimeout(pairTimer);
  if (pairing) {
    const lbl = $('#pair-label');
    if (lbl) lbl.textContent = pairing.profile ? `Codice per il profilo amico ${pairing.profile}: scrivilo sul suo PC.` : 'Scrivi questo sul telefono:';
    $('#pair-digits').textContent = pairing.code.replace(/^(\d{3})/, '$1 ');
    pairTimer = setTimeout(() => { $('#pair-show').hidden = true; }, pairing.expires - Date.now());
  }
  const lk = $('#phone-links');
  lk.innerHTML = '';
  if (!links.length) lk.textContent = 'L’accesso dal telefono richiede Tailscale in esecuzione su questo computer e sul telefono.';
  for (const l of links) {
    const c = document.createElement('code');
    c.textContent = l;
    lk.appendChild(c);
  }
}
$('#pair-btn').onclick = () => send({ type: 'pair_start' });
$('#profile-btn').onclick = () => {
  const input = $('#profile-name');
  const pinIn = $('#profile-pin');
  const name = (input.value || '').trim();
  if (!name) { toast("Scrivi il nome dell'amico."); input.focus(); return; }
  const pin = (pinIn?.value || '').replace(/\D/g, '');
  if (pin && (pin.length < 4 || pin.length > 8)) { toast('Il PIN deve avere da 4 a 8 cifre.'); pinIn.focus(); return; }
  input.value = '';
  if (pinIn) pinIn.value = '';
  send({ type: 'profile_start', name, pin });
};

// Files, both directions
const fmtSize = n => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`;

function fileView(f) {
  const box = document.createElement('div');
  box.className = 'file';
  if (f.url && f.mime?.startsWith('image/')) {
    const img = Object.assign(new Image(), { src: `${f.url}?inline`, alt: f.name, loading: 'lazy' });
    img.onclick = () => window.open(img.src, '_blank');
    box.append(img);
  }
  const meta = document.createElement('div');
  meta.className = 'fmeta';
  meta.textContent = `${f.dir === 'to_mac' ? '↑ Computer' : '↓ Telefono'} · ${f.name} · ${fmtSize(f.size)}`;
  if (f.path) meta.title = f.path;
  box.append(meta);
  if (f.url) {
    const row = document.createElement('div');
    row.className = 'frow';
    row.append(Object.assign(document.createElement('a'), { href: f.url, className: 'btn', textContent: 'Save', download: f.name }));
    // Fetch small files ahead of time: iOS only opens the share sheet straight from the tap.
    if (navigator.canShare && f.size < 25 * 1048576) {
      const blob = fetch(f.url).then(r => r.blob()).catch(() => null);
      const share = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Share' });
      share.onclick = async () => {
        const b = await blob;
        const file = b && new File([b], f.name, { type: f.mime });
        if (!file || !navigator.canShare({ files: [file] })) return void (location.href = f.url);
        try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast(`Non riesco a condividere: ${e.message}`); }
      };
      row.append(share);
    }
    box.append(row);
  }
  return box;
}

function fileCard(f) {
  const line = addLine('ultron', '');
  line.querySelector('p').append(fileView(f));
  if (f.note) line.querySelector('p').prepend(f.note, document.createElement('br'));
  log.scrollTop = log.scrollHeight;
}

function renderFiles(list) {
  const box = $('#files');
  box.innerHTML = '';
  if (!list.length) box.innerHTML = '<li class="mem-empty">Nothing sent yet</li>';
  for (const f of list.slice(0, 12)) {
    const li = document.createElement('li');
    li.append(fileView(f));
    box.appendChild(li);
  }
}

// Files picked here are uploaded to the Mac when you hit Execute, then sent with your message.
let attachments = [];
$('#attach').onclick = () => $('#attach-in').click();
$('#attach-in').onchange = e => { attachments.push(...e.target.files); e.target.value = ''; drawAttachments(); };
function drawAttachments() {
  const tray = $('#attach-tray');
  tray.innerHTML = '';
  attachments.forEach((f, i) => {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = '<span></span><button class="mx" title="Remove">×</button>';
    chip.querySelector('span').textContent = f.name;
    chip.querySelector('.mx').onclick = () => { attachments.splice(i, 1); drawAttachments(); };
    tray.appendChild(chip);
  });
  $('#input').placeholder = attachments.length ? 'Aggiungi un messaggio, oppure premi Esegui…' : 'Parla o scrivi un comando…';
}

async function uploadAndSend(text) {
  const files = attachments;
  attachments = [];
  drawAttachments();
  clearInterim();
  stopAudio();
  addLine('user', [text, ...files.map(f => `📎 ${f.name}`)].filter(Boolean).join('  '));
  ultronLine = null;
  const paths = [];
  for (const f of files) {
    toast(`Invio ${f.name} (${fmtSize(f.size)})…`);
    try {
      const r = await (await fetch(`/api/upload?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f })).json();
      if (!r.ok) throw new Error(r.error);
      paths.push(r.path);
    } catch (e) { toast(`${f.name} non inviato: ${e.message}`); }
  }
  if (paths.length || text) send({ type: 'user', text, files: paths });
}

// Open an app, deep link or Shortcut on this phone. iOS may only follow an app link from a tap,
// so try straight away and leave a button in the transcript in case it was blocked.
function phoneOpen({ url, label, shortcut }) {
  // From Safari, a Shortcut can hand you back here when it's done.
  if (shortcut && !navigator.standalone) url = url.replace('shortcuts://run-shortcut?', 'shortcuts://x-callback-url/run-shortcut?') + `&x-success=${encodeURIComponent(location.href)}`;
  const web = /^https?:/i.test(url);
  const a = Object.assign(document.createElement('a'), { href: url, className: 'btn open-app', textContent: label || 'Open' });
  if (web) a.target = '_blank';
  addLine('ultron', '').querySelector('p').append(a);
  log.scrollTop = log.scrollHeight;
  if (web) window.open(url, '_blank');
  else setTimeout(() => { location.href = url; }, 250);
}

// A call picked up on a phone: this screen goes quiet and deaf until it's over, then takes the
// conversation back (including what was said on the call).
function handoff({ to, phone }) {
  if (to === 'phone') {
    onCallElsewhere = phone || 'phone';
    stopAudio();
    cancelEndpoint();
    clearTimeout(followTimer);
    state.convo = false;
    setAwaiting(false);
    recPaused = true;
    stopRec();
    setClapDetector(false);
  } else {
    if (!onCallElsewhere) return;
    onCallElsewhere = null;
    recPaused = false;
    if (micOpen()) startRec();
    setClapDetector(state.clapWake);
    send({ type: 'history' });
    toast('Chiamata terminata — di nuovo qui.');
  }
  refresh();
}

// Phone layout: the panels open as a drawer
$('#menu').onclick = () => body.classList.toggle('drawer');

// Clock & rings

function tickClock() {
  const d = new Date();
  $('#time').textContent = d.toLocaleTimeString('it-IT');
  $('#date').textContent = d.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}
setInterval(tickClock, 1000);
tickClock();

(function buildTicks() {
  const g = $('#ticks');
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2, major = i % 10 === 0;
    const r1 = major ? 86 : 88, r2 = 91;
    const l = document.createElementNS(ns, 'line');
    l.setAttribute('x1', (Math.cos(a) * r1).toFixed(2));
    l.setAttribute('y1', (Math.sin(a) * r1).toFixed(2));
    l.setAttribute('x2', (Math.cos(a) * r2).toFixed(2));
    l.setAttribute('y2', (Math.sin(a) * r2).toFixed(2));
    if (major) l.setAttribute('class', 'major');
    g.insertBefore(l, g.firstChild);
  }
})();

function placeHud(orb) {
  const { x, y, r } = orb.screen;
  const R = r * 1.45;
  Object.assign($('#rings').style, { left: `${x - R}px`, top: `${y - R}px`, width: `${R * 2}px`, height: `${R * 2}px` });
  Object.assign($('#status').style, { top: `${y + r * 4.3 + 6}px`, left: `${x}px` });
  document.documentElement.style.setProperty('--globe-bottom', `${Math.round(y + r * 4.3 + 36)}px`);   // where the transcript starts
  for (const { el, def } of sectorLabels) {
    el.style.left = `${x + def.pos[0] * r}px`;
    el.style.top = `${y + (def.labelDy - def.pos[1]) * r}px`;
  }
}

// Boot

const orb = new Orb($('#orb'));

// Le etichette dei settori: cliccare un settore lo accende e scrive il punto di partenza nella barra.
const sectorLabels = SECTORS.map((def, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sector-label';
  b.dataset.sector = def.key;
  b.style.setProperty('--sc', def.color);
  b.title = `Settore ${def.name}: clicca e scrivi`;
  b.innerHTML = `<i></i><span>${iconForDept(def.key)} ${def.name}</span>`;
  b.onclick = () => {
    orb.focusSector(i);
    openSector(def.key);
  };
  b.ondblclick = e => {
    e.preventDefault();
    orb.focusSector(i);
    openRoom(def.key, roomHandlers);
  };
  $('#sectors').appendChild(b);
  return { el: b, def };
});

// Doppio clic su un settore del nucleo: si entra nella stanza 3D del reparto.
const roomHandlers = {
  onPick: (key, agentKey) => { closeRoom(); openSector(key, agentKey); },
  // Assegna il compito dall'anfiteatro 3D senza uscire dalla stanza.
  onAssign: async (key, agentKey, prompt) => {
    const data = await loadCompany(true);
    const sec = data?.sectors?.find(x => x.key === key);
    if (!sec) return { ok: false, error: 'Reparto non trovato.' };
    try {
      const r = await fetch('/api/company', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op: 'task', sector: sec.key, department: sec.department, agent: agentKey, prompt }),
      });
      const j = await r.json();
      if (!j.ok) return { ok: false, error: j.error || 'compito non assegnato' };
      await loadCompany(true);
      const done = (sectorData?.sectors?.find(x => x.key === key)?.agents || []).find(a => a.key === agentKey);
      const name = done?.label || 'Agente';
      if (done?.lastStatus === 'waiting_approval') { toast(`${name}: compito pronto, serve la tua approvazione nella pagina Azienda.`); notify('Serve la tua approvazione', `${name} ha finito una bozza e aspetta il tuo via.`); }
      else { toast(`${name}: compito finito.`); notify('Compito finito', `${name}: ${String(done?.lastOutput || '').slice(0, 140)}`); }
      return { ok: true, output: done?.lastOutput || '', message: 'Compito eseguito.' };
    } catch (e) { return { ok: false, error: e.message || 'errore di rete' }; }
  },
};
window.addEventListener('dblclick', e => {
  const t = e.target;
  if (!t || (t.closest && t.closest('button, a, input, select, textarea, .panel, #sector-panel, #room, .modal, #world, #log, .console'))) return;
  const { x: ox, y: oy, r } = orb.screen;
  let best = null, bestD = Infinity;
  for (const def of SECTORS) {
    const sx = ox + def.pos[0] * r;
    const sy = oy - def.pos[1] * r;
    const d = Math.hypot(e.clientX - sx, e.clientY - sy);
    if (d < def.radius * r * 1.2 && d < bestD) { best = def; bestD = d; }
  }
  if (best) {
    orb.focusSector(SECTORS.indexOf(best));
    openRoom(best.key, roomHandlers);
  }
});

// --- Settori (reparti): le persone che lavorano in ogni settore e i loro compiti ---
const sectorPanel = $('#sector-panel');
let sectorData = null, sectorOpen = null, sectorPick = null, sectorPoll = null, shortsInfo = null, studioInfo = null;
let diaryQuery = '', diaryType = '', archiveQuery = '', reportMarkdown = '', reportTotals = null, compareBusy = false, lastCompare = null;
let copySrc = '', archiveAgent = '', archiveDays = '', archivePrio = '', archiveErr = false, globalQuery = '', globalAll = false, contactGroup = '', chainAgent = '', chainRows = [], cmpThird = '', klipflixInfo = null;
const copyDests = new Set(), multiPick = new Set();
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ACT_LABELS = { start: 'ha iniziato', finish: 'ha finito', approval_request: 'chiede il tuo OK', approved: 'azione approvata', denied: 'azione negata', execute_start: 'sta eseguendo', execute_end: 'ha eseguito', compare: 'ha confrontato due risposte', compare_pick: 'ha scelto la risposta migliore', retry: 'riprova da solo' };
const TASK_STATUS = { done: 'Fatto', waiting_approval: 'Da approvare', approved: 'Approvato', denied: 'Rifiutato', executed: 'Eseguito', ready: 'Pronto da inviare', error: 'Non riuscito', timeout: 'Tempo scaduto', cancelled: 'Annullato' };
function downloadText(name, text, type = 'text/plain;charset=utf-8') {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (e) { toast('Download non riuscito: ' + e.message); }
}
const csvCell = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function parseCsv(text) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some(c => c.trim() !== '')) rows.push(row);
      row = [];
    } else cur += ch;
  }
  row.push(cur);
  if (row.some(c => c.trim() !== '')) rows.push(row);
  return rows;
}
const localWhen = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const initialsOf = s => String(s || '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
// Colori pronti per il reparto: il primo e il predefinito del settore.
const THEME_COLORS = [['', 'Predefinito'], ['#00d8ff', 'Ciano'], ['#3fcf8e', 'Verde'], ['#ffcf4d', 'Giallo'], ['#ff8a3d', 'Arancione'], ['#ff5d7a', 'Rosa'], ['#b07cff', 'Viola'], ['#4f8cff', 'Blu']];
// Icona per ogni reparto e per ogni ruolo: aiuta a riconoscere le cose a colpo d'occhio.
function iconForDept(key) {
  const m = { youtube: '▶', marketing: '📣', vendite: '🤝', finanza: '💰', operazioni: '⚙', ricerche: '🔎', memoria: '🧠', creativita: '🎨' };
  return m[key] || '◈';
}
function agentIcon(role) {
  const r = String(role || '').toLowerCase();
  if (/video|monta|regia/.test(r)) return '🎬';
  if (/social|post|pubblic/.test(r)) return '📱';
  if (/soldi|budget|fattur|finanz|pagament/.test(r)) return '💰';
  if (/email|mail|posta|newsletter/.test(r)) return '✉';
  if (/client|vendit|contratt/.test(r)) return '🤝';
  if (/dat|analis|statistic|report/.test(r)) return '📊';
  if (/codice|programm|develop/.test(r)) return '💻';
  if (/scriv|testo|articol|copy/.test(r)) return '✍';
  if (/ricerca|fonti/.test(r)) return '🔎';
  return '◆';
}
// Dimensione del testo nel pannello reparto: A− e A+.
const PANEL_ZOOM = { min: 0.85, max: 1.3 };
function panelZoom() {
  const z = Number(localGet('ultron.spzoom') || 1) || 1;
  return Math.min(PANEL_ZOOM.max, Math.max(PANEL_ZOOM.min, z));
}
function applyPanelZoom(el) {
  if (el) el.style.zoom = String(panelZoom());
}
function bumpPanelZoom(delta) {
  const z = Math.min(PANEL_ZOOM.max, Math.max(PANEL_ZOOM.min, Math.round((panelZoom() + delta) * 100) / 100));
  localSet('ultron.spzoom', String(z));
  applyPanelZoom($('#sector-panel'));
  toast(`Testo del pannello: ${Math.round(z * 100)}%.`);
}
// Segnaposto nei compiti salvati ({{cliente}}, {{data}}): chiede i valori e restituisce il testo pronto.
function fillPlaceholders(text) {
  const src = String(text || '');
  const names = [...new Set([...src.matchAll(/\{\{\s*([^{}]{1,30}?)\s*\}\}/g)].map(m => m[1].trim()))];
  if (!names.length) return Promise.resolve(src);
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'modal';
    box.id = 'ph-modal';
    box.innerHTML = `<div class="modal-box"><div class="panel-title">Compila il compito</div><p>Scrivi i valori per i segnaposto.</p>${names.map((n, i) => `<label class="ph-row"><span>${escHtml(n)}</span><input data-ph="${i}" maxlength="200" placeholder="${escHtml(n)}" autocomplete="off"></label>`).join('')}<div class="row"><button class="btn" type="button" data-ph-cancel>Annulla</button><button class="btn primary" type="button" data-ph-ok>Usa compito</button></div></div>`;
    document.body.appendChild(box);
    const inputs = [...box.querySelectorAll('input[data-ph]')];
    inputs[0]?.focus();
    const close = val => { box.remove(); document.removeEventListener('keydown', onKey); resolve(val); };
    const ok = () => {
      let out = src;
      names.forEach((n, i) => {
        const v = inputs[i].value.trim() || `{{${n}}}`;
        const safe = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        out = out.replace(new RegExp(`\\{\\{\\s*${safe}\\s*\\}\\}`, 'g'), () => v);
      });
      close(out);
    };
    const onKey = e => { if (e.key === 'Escape') close(null); if (e.key === 'Enter') { e.preventDefault(); ok(); } };
    document.addEventListener('keydown', onKey);
    box.querySelector('[data-ph-ok]').onclick = ok;
    box.querySelector('[data-ph-cancel]').onclick = () => close(null);
    box.onclick = e => { if (e.target === box) close(null); };
  });
}

// Badge numerico sulle etichette dei settori: agenti al lavoro o in attesa di OK.
function paintSectorBadges(data) {
  for (const sec of data?.sectors || []) {
    const el = document.querySelector(`.sector-label[data-sector="${sec.key}"]`);
    if (!el) continue;
    const running = (sec.agents || []).filter(a => a.running).length;
    const waiting = (sec.agents || []).filter(a => a.lastStatus === 'waiting_approval').length;
    const n = running + waiting;
    let b = el.querySelector('.sector-badge');
    if (!n) { if (b) b.remove(); continue; }
    if (!b) { b = document.createElement('span'); b.className = 'sector-badge'; el.appendChild(b); }
    b.textContent = String(n);
    b.classList.toggle('run', running > 0);
    b.title = `${running} al lavoro · ${waiting} da approvare`;
  }
}

// Il nucleo si illumina sui reparti che hanno agenti al lavoro.
function applyOrbWorking(data) {
  const keys = (data?.sectors || []).filter(s => (s.agents || []).some(a => a.running)).map(s => s.key);
  orb.setWorking(keys);
}
// Suono breve quando un compito finisce: lo stato è cambiato rispetto al controllo prima.
let taskSeen = null;
function detectTaskSound(tasks) {
  if (!Array.isArray(tasks)) return null;
  if (taskSeen === null) { taskSeen = new Map(tasks.map(t => [t.id, t.status])); return null; }
  let changed = null, flashColor = '';
  for (const t of tasks) {
    const old = taskSeen.get(t.id);
    const fresh = old === undefined && t.status !== 'running';
    const moved = old === 'running' && t.status !== 'running';
    if (fresh || moved) {
      changed = t.status;
      // Bagliore colorato del reparto quando arriva un compito nuovo o finisce un urgente.
      if (fresh || (t.priority === 'alta' && (t.status === 'done' || t.status === 'approved'))) {
        const sc = (sectorData?.sectors || []).find(s2 => s2.department === t.department);
        flashColor = sc?.color || 'var(--cyan)';
      }
    }
    taskSeen.set(t.id, t.status);
  }
  if (flashColor) flashFx(flashColor);
  return changed;
}
// Suoni diversi: riuscito, non riuscito, approvazione in attesa.
function playTaskSound(status) {
  if (!status) return;
  if (status === 'waiting_approval') sfx('alert');
  else if (['error', 'timeout', 'denied'].includes(status)) sfx('error');
  else sfx('done');
}
// Luce breve sullo schermo, del colore del reparto, quando arriva un compito o finisce un urgente.
function flashFx(color = '') {
  const fx = $('#fx');
  if (!fx) return;
  if (color) fx.style.background = color; else fx.style.removeProperty('background');
  fx.classList.add('flash');
  setTimeout(() => fx.classList.remove('flash'), 650);
}

async function loadCompany(force) {
  if (sectorData && !force) return sectorData;
  try {
    const r = await fetch('/api/company', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    sectorData = await r.json();
    paintSectorBadges(sectorData);
    applyOrbWorking(sectorData);
    const tstat = detectTaskSound(sectorData.tasks);
    if (tstat) playTaskSound(tstat);
  } catch (e) { toast('Reparti non raggiungibili: ' + e.message); }
  return sectorData;
}

async function loadShorts() {
  try {
    const r = await fetch('/api/shorts', { cache: 'no-store' });
    if (r.ok) shortsInfo = await r.json();
  } catch { /* il pannello resta con l'ultimo elenco */ }
  return shortsInfo;
}

async function openSector(key, agentKey) {
  if (!sectorData) await loadCompany(true);
  let sec = sectorData?.sectors?.find(x => x.key === key);
  if (!sec) { await loadCompany(true); sec = sectorData?.sectors?.find(x => x.key === key); }
  if (!sec) { toast('Settore non trovato.'); return; }
  const changed = sectorOpen !== key;
  if (changed) {
    reportMarkdown = ''; reportTotals = null; diaryQuery = ''; diaryType = ''; archiveQuery = ''; archiveAgent = ''; archiveDays = ''; archivePrio = ''; archiveErr = false; globalQuery = ''; globalAll = false; contactGroup = ''; chainAgent = ''; chainRows.length = 0; compareBusy = false; lastCompare = null; cmpThird = ''; copySrc = ''; multiPick.clear(); copyDests.clear();
    const rp = $('#sp-report'); if (rp) { rp.textContent = ''; rp.hidden = true; }
    const rcards = $('#sp-report-cards'); if (rcards) rcards.innerHTML = '';
    const rv = $('#sp-arch-versions'); if (rv) { rv.hidden = true; rv.innerHTML = ''; }
    const co = $('#sp-compare-out'); if (co) { co.innerHTML = ''; co.hidden = true; }
    const as = $('#sp-archive-search'); if (as) as.value = '';
    loadKlipflix();
  }
  sectorOpen = key;
  if (agentKey) sectorPick = agentKey;
  else if (!sec.agents.some(a => a.key === sectorPick)) sectorPick = null;
  if (key === 'youtube') { await loadShorts(); await loadStudio(); }
  sectorPanel.classList.remove('sp-closing');
  paintSector();
  sectorPanel.hidden = false;
  clearInterval(sectorPoll);
  sectorPoll = setInterval(async () => {
    if (sectorPanel.hidden || !sectorOpen) return;
    await loadCompany(true);
    if (sectorOpen === 'youtube') { await loadShorts(); await loadStudio(); }
    paintSector();
  }, 2500);
}

// Elenco dei video nella cartella shorts (solo per il settore YouTube).
function paintShorts() {
  const list = $('#sp-shorts-list'), count = $('#sp-shorts-count');
  if (!list) return;
  const vids = shortsInfo?.videos || [];
  const unused = vids.filter(v => !v.used).length;
  if (count) count.textContent = vids.length ? `${unused} da usare · ${vids.length - unused} gia usati` : 'nessun video';
  list.innerHTML = '';
  if (!vids.length) {
    const p = document.createElement('div');
    p.className = 'sp-shorts-empty';
    p.textContent = 'La cartella shorts e vuota. Aggiungi qui i tuoi video, oppure copiali nella cartella shorts del progetto.';
    list.appendChild(p);
    const pv0 = $('#sp-shorts-prev'); if (pv0) { pv0.innerHTML = ''; delete pv0.dataset.src; }
    return;
  }
  for (const v of vids) {
    const row = document.createElement('div');
    row.className = 'sp-short' + (v.used ? ' used' : '');
    row.innerHTML = `<span class="sp-short-name" title="${escHtml(v.path)}">${escHtml(v.name)}</span><span class="sp-short-size">${(v.size / 1048576).toFixed(1)} MB</span><span class="sp-st ${v.used ? 'done' : ''}">${v.used ? 'Usato' : 'Da usare'}</span>`;
    // Anteprima video al passaggio del mouse: un mini lettore muto che parte da solo.
    const prev = document.createElement('video');
    prev.className = 'sp-short-prev'; prev.muted = true; prev.playsInline = true; prev.preload = 'metadata';
    prev.src = `/shorts/${encodeURIComponent(v.name)}`;
    prev.onclick = e => { e.stopPropagation(); openPlayer(v.name); };
    row.onmouseenter = () => { if (!prev.isConnected) row.insertBefore(prev, row.firstChild); prev.play().catch(() => {}); };
    row.onmouseleave = () => { try { prev.pause(); } catch {} prev.remove(); };
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'sp-short-btn play';
    play.textContent = 'Guarda';
    play.title = 'Guarda il video a schermo intero';
    play.onclick = () => openPlayer(v.name);
    row.appendChild(play);
    if (v.used) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-short-btn';
      b.textContent = 'Rendi disponibile';
      b.title = 'Segna di nuovo come non usato';
      b.onclick = async () => {
        b.disabled = true;
        try {
          await fetch('/api/shorts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'unmark', name: v.name }) });
        } catch { /* si riprova al prossimo aggiornamento */ }
        await loadShorts();
        paintShorts();
      };
      row.appendChild(b);
    }
    list.appendChild(row);
  }
  // Anteprima del primo video disponibile, in cima al pannello.
  const pv = $('#sp-shorts-prev');
  if (pv) {
    const first = vids.find(v => !v.used) || vids[0];
    if (!first) { if (pv.dataset.src) { pv.innerHTML = ''; delete pv.dataset.src; } }
    else if (pv.dataset.src !== first.name) {
      pv.dataset.src = first.name;
      pv.innerHTML = `<video class="st-video" controls playsinline preload="metadata" muted src="/shorts/${encodeURIComponent(first.name)}"></video><div class="sp-shorts-prev-thumb"></div><div class="sp-shorts-prev-name">Anteprima · ${escHtml(first.name)}</div>`;
      // Immagine di anteprima: il primo fotogramma del video, preso appena è pronto.
      const vEl = pv.querySelector('video'), th = pv.querySelector('.sp-shorts-prev-thumb');
      if (vEl && th) {
        const grab = () => {
          try {
            if (!vEl.videoWidth || th.querySelector('img')) return;
            const c = document.createElement('canvas');
            c.width = 320; c.height = Math.max(1, Math.round(320 * vEl.videoHeight / vEl.videoWidth));
            c.getContext('2d').drawImage(vEl, 0, 0, c.width, c.height);
            const img = document.createElement('img');
            img.alt = 'Anteprima immagine del video'; img.src = c.toDataURL('image/jpeg', 0.72);
            th.innerHTML = ''; th.appendChild(img);
          } catch { /* anteprima immagine non disponibile */ }
        };
        vEl.addEventListener('loadeddata', grab, { once: true });
        if (vEl.readyState >= 2) grab();
      }
    }
  }
}

// --- Studio video AI gratuito (nel pannello YouTube): Ollama + Pollinations + Edge TTS + ffmpeg ---
async function loadStudio() {
  try {
    const r = await fetch('/api/studio', { cache: 'no-store' });
    if (r.ok) studioInfo = await r.json();
  } catch { /* il pannello resta con l'ultimo stato */ }
  return studioInfo;
}

// Lettore video a schermo intero (per i video di shorts/ e dello studio).
const player = $('#player'), playerVideo = $('#player-video');
function openPlayer(name, url, poster) {
  if (!player || !playerVideo) return;
  const src = url || `/shorts/${encodeURIComponent(name || '')}`;
  $('#player-name').textContent = name || '';
  playerVideo.poster = poster || '';
  playerVideo.classList.toggle('v-vert', /9:16|verticale/i.test(name || ''));
  player.hidden = false;
  playerVideo.src = src;
  playerVideo.load();
  playerVideo.play().catch(() => {});
}
function closePlayer() {
  if (!player || !playerVideo) return;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  playerVideo.pause();
  playerVideo.removeAttribute('src');
  playerVideo.load();
  player.hidden = true;
}
if (player && playerVideo) {
  $('#player-close').onclick = closePlayer;
  $('#player-fs').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else (playerVideo.requestFullscreen ? playerVideo.requestFullscreen() : playerVideo.webkitRequestFullscreen?.())?.catch?.(() => {});
  };
  player.addEventListener('click', e => { if (e.target === player) closePlayer(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !player.hidden && !document.fullscreenElement) closePlayer(); });
}

let studioPaintSig = '';
function paintStudio() {
  const box = $('#sp-studio');
  if (!box || box.hidden) return;
  const list = $('#st-jobs');
  if (!list) return;
  const badge = $('#st-engine-badge');
  if (badge && studioInfo?.engine) {
    const e = studioInfo.engine;
    badge.textContent = e.modelsReady ? 'RTX 5070 Ti · Wan 2.2 pronto' : (e.installed ? `Download modelli (${e.missingModels?.length || 0} mancanti)` : 'Setup ComfyUI');
    badge.classList.toggle('on', !!e.modelsReady);
  }
  const jobs = studioInfo?.jobs || [];
  // Non ridisegnare se i dati non sono cambiati: altrimenti il video si azzera ogni 2,5 s.
  const sig = JSON.stringify(jobs) + '|' + JSON.stringify(studioInfo?.history || []);
  if (sig === studioPaintSig && list.childElementCount) return;
  // Non ridisegnare mentre l'utente guarda un video o e a schermo intero.
  const watching = !!document.fullscreenElement || [...list.querySelectorAll('video')].some(v => !v.paused || (!v.ended && v.currentTime > 0));
  if (watching) return;
  studioPaintSig = sig;
  if (!jobs.length) {
    list.innerHTML = '<div class="sp-shorts-empty">Descrivi qualsiasi scena (es. una gara di rally sotto la pioggia, un inseguimento tra grattacieli 3D, un cavaliere in un vulcano). Il Regista AI crea lo storyboard cinematografico con camera, lenti, luci e negative prompt, e Wan 2.2 14B renderizza il video fotorealistico 3D sulla tua RTX 5070 Ti.</div>';
    return;
  }
  list.innerHTML = jobs.slice(0, 3).map(j => {
    const steps = (j.steps || []).map(s => {
      const stLabel = s.status === 'done' ? 'fatto' : s.status === 'running' ? 'al lavoro…' : s.status === 'error' ? 'errore' : s.status === 'skipped' ? 'saltato' : '';
      return `<div class="st-step ${escHtml(s.status || '')}"><b>${escHtml(s.label || s.key)}</b><span>${escHtml(stLabel)}</span>${s.text ? `<details><summary>Dettagli</summary><pre>${escHtml(s.text)}</pre></details>` : ''}</div>`;
    }).join('');
    const video = j.video
      ? `<video class="st-video" controls playsinline preload="metadata" src="${escHtml(j.video.url)}"></video><button type="button" class="sp-short-btn play st-full" data-name="${escHtml(j.video.name || '')}" data-url="${escHtml(j.video.url)}">Guarda a schermo intero</button>`
      : '';
    const title = j.title ? `<div class="st-title">${escHtml(j.title)}</div>` : '';
    const desc = j.description ? `<div class="st-desc">${escHtml(j.description)}</div>` : '';
    const err = j.error ? `<div class="st-err">${escHtml(j.error)}</div>` : '';
    const when = j.finishedAt ? new Date(j.finishedAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    const state = j.status === 'running' ? 'In corso…' : j.status === 'done' ? 'Pronto' : j.status === 'timeout' ? 'Tempo scaduto' : 'Non riuscito';
    const meta = [state, when, j.duration ? `${j.duration} s` : ''].filter(Boolean).join(' · ');
    return `<div class="st-job ${escHtml(j.status || '')}"><div class="st-job-prompt">${escHtml(String(j.prompt || '').slice(0, 180))}</div>${steps}${video}${title}${desc}${err}<div class="st-job-state">${escHtml(meta)}</div></div>`;
  }).join('');
  for (const b of list.querySelectorAll('.st-full')) b.onclick = () => openPlayer(b.dataset.name, b.dataset.url);
  const hist = $('#st-history');
  if (hist) {
    const done = studioInfo?.history || [];
    hist.innerHTML = done.length
      ? '<div class="st-history-head">Storico video creati</div>' + done.slice(0, 12).map(v => {
          const d = new Date(v.date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
          const meta = [d, v.duration ? `${v.duration} s` : '', v.lang && v.lang !== 'it' ? v.lang.toUpperCase() : '', v.music ? 'musica' : ''].filter(Boolean).join(' · ');
          return `<div class="st-history-row">${v.thumb ? `<img class="st-history-thumb" src="${escHtml(v.thumb.url)}" alt="" loading="lazy">` : ''}<span class="st-history-title">${escHtml(v.title || v.prompt || 'Video')}<small>${escHtml(meta)}</small></span><button type="button" class="sp-short-btn st-history-play" data-url="${escHtml(v.video.url)}" data-name="${escHtml(v.video.name || '')}" data-poster="${escHtml(v.thumb?.url || '')}">Guarda</button><button type="button" class="sp-short-btn st-history-retry" data-id="${escHtml(v.id)}">Rifai</button></div>`;
        }).join('')
      : '';
    for (const b of hist.querySelectorAll('.st-history-play')) b.onclick = () => openPlayer(b.dataset.name, b.dataset.url, b.dataset.poster || '');
    for (const b of hist.querySelectorAll('.st-history-retry')) b.onclick = () => retryStudio(b.dataset.id);
  }
}

async function retryStudio(id) {
  try {
    const r = await fetch('/api/studio', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'retry', id }) });
    const j = await r.json();
    if (!j.ok) toast('Errore: ' + (j.error || 'video non avviato'));
    else toast('Nuovo video avviato con gli stessi parametri: ci vogliono alcuni minuti.');
  } catch (e) { toast('Errore: ' + e.message); }
  await loadStudio();
  paintStudio();
}

// Klipflix: stato dell'account e testo letto dall'ultimo controllo.
async function loadKlipflix() {
  try {
    const r = await fetch('/api/klipflix', { cache: 'no-store' });
    if (r.ok) klipflixInfo = await r.json();
  } catch { /* il pannello resta con l'ultimo stato */ }
  paintKlipflix();
}
function paintKlipflix() {
  const st = $('#sp-kf-status'), out = $('#sp-kf-out');
  if (st) {
    if (!klipflixInfo) st.textContent = '—';
    else if (klipflixInfo.lastError && !klipflixInfo.connected) st.textContent = 'Ultimo controllo non riuscito: ' + klipflixInfo.lastError;
    else if (klipflixInfo.connected) st.textContent = `Account collegato · ultimo controllo ${klipflixInfo.checkedAt ? new Date(klipflixInfo.checkedAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}.`;
    else st.textContent = 'Non collegato: premi Apri login Klipflix, accedi una volta, poi premi Controlla ora.';
  }
  if (out) {
    const text = [klipflixInfo?.summary, klipflixInfo?.text].filter(Boolean).join('\n\n');
    out.textContent = text ? text.slice(0, 5000) : '';
    out.hidden = !text;
  }
}

// Mostra il risultato del confronto (2 o 3 agenti) e i pulsanti per salvare la risposta migliore.
function renderCompare(c) {
  const cmpOut = $('#sp-compare-out');
  if (!cmpOut || !c) return;
  cmpOut.hidden = false;
  const sides = ['a', 'b', ...(c.c ? ['c'] : [])];
  const col = side => {
    const x = c[side];
    if (!x) return '';
    const chosen = c.winner === side;
    const pick = c.winner
      ? (chosen ? `<div class="sp-cmp-picked">Scelta migliore</div><button type="button" class="sp-cmp-ex" data-side="${side}">★ Salva come esempio per ${escHtml(x.label)}</button>` : '')
      : `<button type="button" class="sp-cmp-pick" data-side="${side}">Scegli questa</button>`;
    return `<div class="sp-cmp-col${chosen ? ' sp-cmp-winner' : ''}"><div class="sp-cmp-head"><b>${escHtml(x.label)}</b><span>${Math.round(x.ms / 100) / 10} s</span></div><div class="sp-cmp-text">${escHtml(x.text)}</div>${pick}</div>`;
  };
  cmpOut.innerHTML = `<div class="sp-cmp-grid${sides.length === 3 ? ' three' : ''}">${sides.map(col).join('')}</div>${c.winner ? '' : '<div class="sp-cmp-note">Salva quale risposta è migliore: la scelta resta nel diario del reparto.</div>'}`;
  for (const b of cmpOut.querySelectorAll('.sp-cmp-ex')) b.onclick = async () => {
    const x = c[b.dataset.side];
    if (!x) return;
    b.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'example_add', agent: x.agent, text: x.text }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'esempio non salvato')); b.disabled = false; return; }
      toast(r.duplicate ? 'Esempio già salvato.' : `Risposta salvata come esempio per ${x.label}: la imiterà nei prossimi compiti.`);
    } catch (e) { toast('Errore: ' + e.message); b.disabled = false; }
  };
  for (const b of cmpOut.querySelectorAll('.sp-cmp-pick')) b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'compare_pick', id: c.id, winner: b.dataset.side }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'scelta non salvata')); b.disabled = false; return; }
      lastCompare = r.comparison;
      toast(`Scelta salvata: ${r.comparison[b.dataset.side].label} è la risposta migliore.`);
      renderCompare(r.comparison);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); b.disabled = false; }
  };
}

function paintSector() {
  const sec = sectorData?.sectors?.find(x => x.key === sectorOpen);
  if (!sec) return;
  sectorPanel.style.setProperty('--sp', sec.color);
  const labelEl = document.querySelector(`.sector-label[data-sector="${sec.key}"]`);
  if (labelEl) labelEl.style.setProperty('--sc', sec.color);
  $('#sp-name').textContent = `${iconForDept(sec.key)} ${sec.name}`;
  $('#sp-sub').textContent = `${sec.agents.length} persone · ${sec.subtitle || sec.name}`;
  $('#sp-note').textContent = sec.note || '';
  // Obiettivo del reparto: si salva sul server e gli agenti lo leggono a ogni compito.
  const gInput = $('#sp-goal-input'), gSave = $('#sp-goal-save');
  if (gInput && document.activeElement !== gInput) gInput.value = sec.goal || '';
  if (gSave) gSave.onclick = async () => {
    const goal = (gInput?.value || '').trim();
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_goal', department: sec.department, goal }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'obiettivo non salvato')); return; }
      toast(goal ? `Obiettivo del reparto salvato: ${goal}` : 'Obiettivo del reparto rimosso.');
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
  };
  // Pausa del reparto: blocca i nuovi compiti finché non lo riprendi.
  const pauseBtn = $('#sp-pause'), pausedNote = $('#sp-paused-note');
  if (pauseBtn) {
    pauseBtn.textContent = sec.paused ? 'Riprendi il reparto' : 'Metti in pausa';
    pauseBtn.classList.toggle('on', !!sec.paused);
    pauseBtn.title = sec.paused ? 'Rimetti gli agenti al lavoro' : 'Sospendi i nuovi compiti del reparto';
    pauseBtn.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_pause', department: sec.department, on: !sec.paused }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'pausa non cambiata')); return; }
        toast(r.paused ? 'Reparto in pausa: nessun nuovo compito.' : 'Reparto di nuovo al lavoro.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  if (pausedNote) pausedNote.hidden = !sec.paused;
  sectorPanel.classList.toggle('sp-paused', !!sec.paused);
  sectorPanel.classList.toggle('sp-working', sec.agents.some(a => a.running));
  // Testo A− / A+ ed esporta/importa un singolo reparto.
  applyPanelZoom(sectorPanel);
  const zOut = $('#sp-zoom-out'), zIn = $('#sp-zoom-in');
  if (zOut) zOut.onclick = () => bumpPanelZoom(-0.1);
  if (zIn) zIn.onclick = () => bumpPanelZoom(0.1);
  const dExport = $('#sp-dept-export'), dImport = $('#sp-dept-import');
  if (dExport) dExport.onclick = async () => {
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_export', department: sec.department }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'esportazione non riuscita')); return; }
      downloadText(`reparto-${sec.key}.json`, JSON.stringify(r.data, null, 2), 'application/json');
      toast(`Reparto esportato: reparto-${sec.key}.json (${r.data.notes.length} note, ${r.data.savedTasks.length} compiti salvati).`);
    } catch (e) { toast('Errore: ' + e.message); }
  };
  if (dImport) dImport.onchange = async () => {
    const f = dImport.files?.[0]; dImport.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_import', department: sec.department, data }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'importazione non riuscita')); return; }
      toast(`Reparto importato: ${r.notesAdded} note e ${r.savedAdded} compiti salvati aggiunti.`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore file: ' + e.message); }
  };
  // Schede numeriche del reparto: compiti, completati, in attesa, programmati.
  const kpiBox = $('#sp-kpi');
  if (kpiBox) {
    const deptKey = sec.department;
    const waiting = (sectorData.approvals || []).filter(a => a.department === deptKey).length;
    const upcoming = (sectorData.scheduled || []).filter(x => x.department === deptKey).length;
    const stK = sec.stats || { weekTotal: 0, weekDone: 0 };
    const cards = [
      ['Compiti 7 giorni', stK.weekTotal, ''],
      ['Completati', stK.weekDone, 'ok'],
      ['In attesa del tuo OK', waiting, waiting ? 'warn' : ''],
      ['Programmati', upcoming, ''],
    ];
    kpiBox.innerHTML = cards.map(([label, val, cls]) => `<div class="sp-kpi-card${cls ? ' ' + cls : ''}"><b>${val}</b><span>${escHtml(label)}</span></div>`).join('');
  }
  // Budget compiti del mese per il reparto.
  const bInput = $('#sp-budget-input'), bSave = $('#sp-budget-save'), bUsed = $('#sp-budget-used');
  const bud = sec.budget || { limit: 0, used: 0 };
  if (bInput && document.activeElement !== bInput) bInput.value = bud.limit ? String(bud.limit) : '';
  if (bUsed) bUsed.textContent = bud.limit ? `${bud.used} compiti usati questo mese su ${bud.limit}.` : `${bud.used} compiti questo mese · nessun limite.`;
  if (bSave) bSave.onclick = async () => {
    const limit = Math.max(0, Math.floor(Number(bInput?.value || 0) || 0));
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_budget', department: sec.department, limit }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'budget non salvato')); return; }
      toast(limit ? `Budget del reparto: ${limit} compiti al mese.` : 'Budget del reparto rimosso: nessun limite.');
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
  };
  // Barra del budget: quanto del monte compiti del mese è già usato.
  const bBar = $('#sp-budget-bar');
  if (bBar) {
    bBar.hidden = !bud.limit;
    const fill = bBar.querySelector('i');
    if (fill) {
      const pct = bud.limit ? Math.min(100, Math.round(bud.used / bud.limit * 100)) : 0;
      fill.style.width = pct + '%';
      bBar.classList.toggle('near', bud.limit > 0 && bud.used >= bud.limit * 0.8 && bud.used < bud.limit);
      bBar.classList.toggle('over', bud.limit > 0 && bud.used >= bud.limit);
    }
  }
  // Cestino: annulla l'ultima azione fatta (note, contatti, salvati, sveglie, programmati, esempi).
  const undoBtn = $('#sp-undo');
  if (undoBtn) undoBtn.onclick = async () => {
    undoBtn.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'undo' }) })).json();
      if (!r.ok) { toast(r.error || 'Niente da annullare: il cestino dura 30 secondi.'); undoBtn.disabled = false; return; }
      toast(`Ripristinato: ${r.label || r.restored}`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    undoBtn.disabled = false;
  };
  // Orario di lavoro e pausa pranzo: fuori orario o in pausa i compiti aspettano.
  const hours = sec.workHours || null;
  const hFrom = $('#sp-hours-from'), hTo = $('#sp-hours-to'), hNote = $('#sp-hours-note'), hSave = $('#sp-hours-save'), hClear = $('#sp-hours-clear');
  const bFrom = $('#sp-break-from'), bTo = $('#sp-break-to');
  const DAY_NAMES = { '0': 'Dom', '1': 'Lun', '2': 'Mar', '3': 'Mer', '4': 'Gio', '5': 'Ven', '6': 'Sab' };
  const closedBox = $('#sp-closed-days');
  if (closedBox) {
    const curCd = new Set((hours?.closedDays || []).map(String));
    closedBox.innerHTML = ['1', '2', '3', '4', '5', '6', '0'].map(v => `<label class="sp-check"><input type="checkbox" value="${v}"${curCd.has(v) ? ' checked' : ''}> ${DAY_NAMES[v]}</label>`).join('');
  }
  if (hFrom && document.activeElement !== hFrom) hFrom.value = hours?.from || '';
  if (hTo && document.activeElement !== hTo) hTo.value = hours?.to || '';
  if (bFrom && document.activeElement !== bFrom) bFrom.value = hours?.breakFrom || '';
  if (bTo && document.activeElement !== bTo) bTo.value = hours?.breakTo || '';
  if (hNote) {
    if (!hours) hNote.textContent = 'Nessun orario e nessun giorno chiuso: il reparto è sempre attivo.';
    else {
      const win = hours.from && hours.to ? `${hours.from}–${hours.to}` : '';
      const brk = hours.breakFrom && hours.breakTo ? `pausa ${hours.breakFrom}–${hours.breakTo}` : '';
      const cds = Array.isArray(hours.closedDays) && hours.closedDays.length ? `chiuso ${hours.closedDays.map(v => DAY_NAMES[String(v)] || v).join(', ')}` : '';
      const parts = [win ? `orario ${win}` : '', brk, cds].filter(Boolean).join(', ');
      hNote.textContent = sec.inHours ? `Il reparto è attivo ora${parts ? ` · ${parts}` : ''}.` : `Chiuso ora${parts ? ` (${parts})` : ''}: compiti e programmati aspettano l'apertura.`;
    }
  }
  const hBox = $('#sp-hours-box');
  if (hBox) hBox.classList.toggle('fuori', !!(hours && !sec.inHours));
  const saveHours = async (clear = false) => {
    const cdList = closedBox ? [...closedBox.querySelectorAll('input:checked')].map(i => Number(i.value)) : [];
    const body = clear
      ? { op: 'dept_hours', department: sec.department, from: '', to: '', breakFrom: '', breakTo: '', closedDays: [] }
      : { op: 'dept_hours', department: sec.department, from: hFrom?.value || '', to: hTo?.value || '', breakFrom: bFrom?.value || '', breakTo: bTo?.value || '', closedDays: cdList };
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'orario non salvato')); return; }
      toast(r.from || r.breakFrom || (r.closedDays || []).length ? `Orario salvato${r.from ? `: ${r.from}–${r.to}` : ''}${r.breakFrom ? ` · pausa ${r.breakFrom}–${r.breakTo}` : ''}${(r.closedDays || []).length ? ` · chiuso ${r.closedDays.map(v => DAY_NAMES[String(v)] || v).join(', ')}` : ''}.` : 'Orario tolto: reparto sempre attivo.');
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
  };
  if (hSave) hSave.onclick = () => saveHours(false);
  if (hClear) hClear.onclick = () => saveHours(true);
  // Colore del reparto: pallini pronti, clic per cambiare il colore del pannello e del settore.
  const swBox = $('#sp-theme-swatches');
  if (swBox) {
    const cur = (sec.themeColor || '').toLowerCase();
    swBox.innerHTML = THEME_COLORS.map(([c, name]) => {
      const bg = c || sec.baseColor || 'var(--cyan)';
      return `<button type="button" class="sp-swatch${cur === c ? ' on' : ''}" data-color="${c}" title="${escHtml(name)}" aria-label="Colore ${escHtml(name)}" style="background:${escHtml(bg)}"></button>`;
    }).join('');
    for (const b of swBox.querySelectorAll('.sp-swatch')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_theme', department: sec.department, color: b.dataset.color }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'colore non salvato')); return; }
        toast(b.dataset.color ? 'Colore del reparto salvato.' : 'Colore predefinito ripristinato.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  // Sfondo del pannello: predefinito, griglia, puntini o vetro.
  const BGS = [['', 'Predefinito'], ['grid', 'Griglia'], ['dots', 'Puntini'], ['glass', 'Vetro'], ['particles', 'Particelle']];
  // Carattere del pannello: predefinito, mono, tondo o condensato.
  const FONTS = [['', 'Predefinito'], ['mono', 'Mono'], ['round', 'Tondo'], ['cond', 'Condensato']];
  const fontBox = $('#sp-font-row');
  const curFont = localGet('ultron.spfont') || '';
  sectorPanel.classList.toggle('sp-font-mono', curFont === 'mono');
  sectorPanel.classList.toggle('sp-font-round', curFont === 'round');
  sectorPanel.classList.toggle('sp-font-cond', curFont === 'cond');
  if (fontBox) {
    fontBox.innerHTML = FONTS.map(([v, name]) => `<button type="button" class="sp-bg-btn${curFont === v ? ' on' : ''}" data-font="${v}">${escHtml(name)}</button>`).join('');
    for (const b of fontBox.querySelectorAll('.sp-bg-btn')) b.onclick = () => { localSet('ultron.spfont', b.dataset.font); sectorPanel.classList.remove('sp-font-mono', 'sp-font-round', 'sp-font-cond'); if (b.dataset.font) sectorPanel.classList.add('sp-font-' + b.dataset.font); toast(`Carattere del pannello: ${b.textContent}.`); paintSector(); };
  }
  const bgBox = $('#sp-panel-bgs');
  if (bgBox) {
    const curBg = sec.panelBg || '';
    bgBox.innerHTML = BGS.map(([v, name]) => `<button type="button" class="sp-bg-btn${curBg === v ? ' on' : ''}" data-bg="${v}">${escHtml(name)}</button>`).join('');
    for (const b of bgBox.querySelectorAll('.sp-bg-btn')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_bg', department: sec.department, bg: b.dataset.bg }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'sfondo non salvato')); return; }
        toast(b.dataset.bg ? 'Sfondo del pannello salvato.' : 'Sfondo predefinito ripristinato.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  sectorPanel.classList.toggle('sp-bg-grid', sec.panelBg === 'grid');
  sectorPanel.classList.toggle('sp-bg-dots', sec.panelBg === 'dots');
  sectorPanel.classList.toggle('sp-bg-glass', sec.panelBg === 'glass');
  sectorPanel.classList.toggle('sp-bg-particles', sec.panelBg === 'particles');
  // Grafico attività: compiti per giorno negli ultimi 7 giorni.
  const chart = $('#sp-chart');
  if (chart) {
    const days = sec.chart || [];
    const max = Math.max(1, ...days.map(d => d.count));
    chart.innerHTML = days.length
      ? '<div class="sp-chart-head">Compiti ultimi 7 giorni</div><div class="sp-chart-bars">' + days.map(d => {
          const label = new Date(d.day + 'T12:00:00').toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
          const h = d.count ? Math.max(8, Math.round(d.count / max * 100)) : 0;
          return `<div class="sp-chart-col" data-tip="${escHtml(d.day)}: ${d.count} compiti"><span class="sp-chart-bar" style="height:${h}%"></span><small>${label}</small></div>`;
        }).join('') + '</div>'
      : '';
  }
  // Statistiche: agenti più attivi, ore più attive e torta degli stati (ultimi 7 giorni).
  const statsBox = $('#sp-stats');
  if (statsBox) {
    const st = sec.stats || { agentStats: [], hourly: [], weekTotal: 0, weekDone: 0 };
    const parts = [];
    if (st.weekTotal) parts.push(`<div class="sp-stats-sum">Ultimi 7 giorni: <b>${st.weekTotal}</b> compiti · <b>${st.weekDone}</b> completati</div>`);
    if ((st.agentStats || []).length) {
      const maxA = Math.max(1, ...st.agentStats.map(x => x.total));
      parts.push('<div class="sp-chart-head">Agenti più attivi · ultimi 7 giorni</div>' + st.agentStats.map(x => `<div class="sp-astat-row" data-tip="${escHtml(x.label)}: ${x.total} compiti · ${x.done} completati"><span class="sp-astat-name">${escHtml(x.label)}</span><span class="sp-dcmp-bar"><i style="width:${Math.max(6, Math.round(x.total / maxA * 100))}%"></i></span><b>${x.total}</b></div>`).join(''));
    }
    if (st.weekTotal) {
      const maxH = Math.max(1, ...st.hourly.map(x => x.count));
      parts.push('<div class="sp-chart-head">Ore più attive · ultimi 7 giorni</div><div class="sp-hours-bars">' + st.hourly.map(x => `<span class="sp-hours-col" data-tip="${String(x.hour).padStart(2, '0')}:00 · ${x.count} compiti"><i style="height:${x.count ? Math.max(10, Math.round(x.count / maxH * 100)) : 0}%"></i></span>`).join('') + '</div><div class="sp-hours-ticks"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>');
      const tot = st.weekTotal;
      const doneK = st.weekDone || 0, waitK = st.weekWaiting || 0, failK = st.weekFailed || 0;
      const otherK = Math.max(0, tot - doneK - waitK - failK);
      const seg = [['#3fcf8e', doneK, 'Completati'], ['#ffcf4d', waitK, 'In attesa'], ['#cf3d3d', failK, 'Non riusciti'], ['#5f6b7a', otherK, 'In corso/altro']].filter(x => x[1] > 0);
      let acc = 0;
      const stops = seg.map(([c, v]) => { const a0 = acc; acc += v / tot * 100; return `${c} ${a0.toFixed(1)}% ${Math.max(acc, a0 + 0.5).toFixed(1)}%`; }).join(', ');
      parts.push(`<div class="sp-chart-head">Stato dei compiti · ultimi 7 giorni</div><div class="sp-state-wrap"><div class="sp-state-donut" style="background:conic-gradient(${stops})"><span><b>${tot}</b><small>compiti</small></span></div><div class="sp-state-legend">${seg.map(([c, v, l]) => `<span><i style="background:${c}"></i>${l} · ${v}</span>`).join('')}</div></div>`);
    }
    statsBox.innerHTML = parts.join('');
  }
  // Confronto tra reparti: compiti degli ultimi 7 giorni, a barre orizzontali.
  const dcBox = $('#sp-dept-compare');
  if (dcBox) {
    const rows = (sectorData.sectors || []).map(s => ({ key: s.key, name: s.name, color: s.color, total: (s.chart || []).reduce((n, d) => n + d.count, 0) }));
    const max = Math.max(1, ...rows.map(r => r.total));
    rows.sort((a, b) => b.total - a.total);
    dcBox.innerHTML = '<div class="sp-chart-head">Confronto reparti · ultimi 7 giorni</div>' + rows.map(r => `<div class="sp-dcmp-row${r.key === sec.key ? ' current' : ''}" data-tip="${escHtml(r.name)}: ${r.total} compiti negli ultimi 7 giorni"><span class="sp-dcmp-name">${escHtml(r.name)}</span><span class="sp-dcmp-bar"><i style="width:${r.total ? Math.max(4, Math.round(r.total / max * 100)) : 0}%;background:${escHtml(r.color || 'var(--cyan)')}"></i></span><b>${r.total}</b></div>`).join('');
  }
  // Report del reparto sugli ultimi 7 giorni: numeri grandi, testo, .md e PDF.
  const repBtn = $('#sp-report-btn'), repBox = $('#sp-report'), repCardsBox = $('#sp-report-cards');
  const reportCards = t => {
    if (!t) return '';
    const cards = [['Compiti', t.tasks, ''], ['Completati', t.done, 'ok'], ['In attesa del tuo OK', t.waiting, t.waiting ? 'warn' : ''], ['Non riusciti', t.failed, t.failed ? 'bad' : ''], ['Programmati', t.upcoming, '']];
    return cards.map(([l, v, c]) => `<div class="sp-kpi-card${c ? ' ' + c : ''}"><b>${Number(v) || 0}</b><span>${escHtml(l)}</span></div>`).join('');
  };
  if (repBox) { if (reportMarkdown) { repBox.textContent = reportMarkdown; repBox.hidden = false; } else repBox.hidden = true; }
  if (repCardsBox) repCardsBox.innerHTML = reportMarkdown && reportTotals ? reportCards(reportTotals) : '';
  const getReport = async () => {
    if (reportMarkdown) return reportMarkdown;
    const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'dept_report', department: sec.department }) })).json();
    if (!r.ok) throw new Error(r.error || 'report non creato');
    reportMarkdown = r.markdown || '';
    reportTotals = r.totals || null;
    if (repCardsBox) repCardsBox.innerHTML = reportCards(reportTotals);
    if (repBox) { repBox.textContent = reportMarkdown; repBox.hidden = false; }
    return reportMarkdown;
  };
  if (repBtn) repBtn.onclick = async () => {
    repBtn.disabled = true;
    try { await getReport(); } catch (e) { toast('Errore: ' + e.message); }
    repBtn.disabled = false;
  };
  const repMd = $('#sp-report-md'), repPdf = $('#sp-report-pdf');
  if (repMd) repMd.onclick = async () => {
    try { const md = await getReport(); downloadText(`report-${sec.key}.md`, md, 'text/markdown;charset=utf-8'); toast('Report esportato: report-' + sec.key + '.md'); } catch (e) { toast('Errore: ' + e.message); }
  };
  if (repPdf) repPdf.onclick = async () => {
    try {
      const md = await getReport();
      const w = window.open('', '_blank');
      if (!w) { toast('Il browser ha bloccato la finestra: esporta il file .md.'); return; }
      w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Report ${escHtml(sec.name)}</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#111}pre{font-size:12px;line-height:1.5;white-space:pre-wrap;font-family:inherit}</style></head><body><pre>${escHtml(md)}</pre><script>window.onload=()=>window.print()<\/script></body></html>`);
      w.document.close();
    } catch (e) { toast('Errore: ' + e.message); }
  };
  // Diario del reparto: chi ha fatto cosa, con esito e ora. Ricerca e tipo filtrano le voci.
  const diary = $('#sp-diary');
  const dSearch = $('#sp-diary-search'), dType = $('#sp-diary-type'), dTools = $('#sp-diary-tools');
  const keysOf = new Set(sec.agents.map(a => a.key));
  const allActs = (sectorData.activity || []).filter(x => keysOf.has(x.agent));
  if (dTools) dTools.hidden = !allActs.length;
  if (dSearch) {
    if (document.activeElement !== dSearch) dSearch.value = diaryQuery;
    dSearch.hidden = !allActs.length;
    dSearch.oninput = () => { diaryQuery = dSearch.value; paintSector(); };
  }
  if (dType) {
    if (document.activeElement !== dType) dType.value = diaryType;
    dType.onchange = () => { diaryType = dType.value; paintSector(); };
  }
  const mdBtn = $('#sp-diary-md'), pdfBtn = $('#sp-diary-pdf');
  const diaryMd = () => {
    const lines = [`# Diario ${sec.name} — ${new Date().toLocaleString('it-IT')}`, ''];
    if (!allActs.length) lines.push('Nessuna voce.');
    for (const x of allActs.slice(0, 200)) lines.push(`- ${new Date(x.t).toLocaleString('it-IT')} — ${x.label || x.agent || 'Agente'}: ${ACT_LABELS[x.action] || x.action || ''}${x.note ? ' · ' + String(x.note).slice(0, 200) : ''}`);
    return lines.join('\n') + '\n';
  };
  if (mdBtn) mdBtn.onclick = () => downloadText(`diario-${sec.key}.md`, diaryMd(), 'text/markdown;charset=utf-8');
  if (pdfBtn) pdfBtn.onclick = () => {
    const w = window.open('', '_blank');
    if (!w) { toast('Il browser ha bloccato la finestra: esporta il file .md.'); return; }
    w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Diario ${escHtml(sec.name)}</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#111}h1{font-size:18px}li{margin:4px 0;font-size:12px;line-height:1.45}</style></head><body><h1>Diario ${escHtml(sec.name)}</h1><p>${escHtml(new Date().toLocaleString('it-IT'))}</p><ul>${allActs.slice(0, 200).map(x => `<li><b>${escHtml(new Date(x.t).toLocaleString('it-IT'))}</b> — ${escHtml(x.label || x.agent || 'Agente')}: ${escHtml(ACT_LABELS[x.action] || x.action || '')}${x.note ? ' · ' + escHtml(String(x.note).slice(0, 200)) : ''}</li>`).join('') || '<li>Nessuna voce.</li>'}</ul><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  };
  if (diary) {
    const q = diaryQuery.trim().toLowerCase();
    let acts = allActs;
    if (diaryType === 'errors') acts = acts.filter(x => ['error', 'timeout', 'denied'].includes(x.status));
    else if (diaryType) acts = acts.filter(x => (x.action || '') === diaryType);
    if (q) acts = acts.filter(x => [x.label, x.note, ACT_LABELS[x.action] || x.action].join(' ').toLowerCase().includes(q));
    const total = acts.length;
    acts = acts.slice(0, q || diaryType ? 30 : 8);
    diary.innerHTML = acts.length
      ? '<div class="sp-diary-head">' + ((q || diaryType) ? `Diario: ${total} voci trovate` : 'Diario del reparto') + '</div>' + acts.map(x => `<div class="sp-diary-row"><time>${new Date(x.t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</time><b>${escHtml(x.label || x.agent || 'Agente')}</b><span>${escHtml(ACT_LABELS[x.action] || x.action || '')}${x.note ? ' · ' + escHtml(String(x.note).slice(0, 160)) : ''}</span></div>`).join('')
      : ((q || diaryType) ? `<div class="sp-diary-empty">Nessuna voce${q ? ` per "${escHtml(diaryQuery.trim())}"` : ''}${diaryType ? ` di tipo "${escHtml(diaryType === 'errors' ? 'errore' : (ACT_LABELS[diaryType] || diaryType))}"` : ''}.</div>` : '');
  }
  // Archivio compiti completati del reparto, con ricerca, filtro agente e filtro data.
  const archList = $('#sp-archive-list'), archSearch = $('#sp-archive-search');
  const archAgentSel = $('#sp-archive-agent'), archDaysSel = $('#sp-archive-days'), archPrioSel = $('#sp-archive-prio'), archErrEl = $('#sp-archive-err'), archCsv = $('#sp-archive-csv');
  if (archSearch) {
    if (document.activeElement !== archSearch) archSearch.value = archiveQuery;
    archSearch.oninput = () => { archiveQuery = archSearch.value; paintSector(); };
  }
  if (archAgentSel) {
    archAgentSel.innerHTML = '<option value="">Tutti gli agenti</option>' + sec.agents.map(a => `<option value="${escHtml(a.key)}">${escHtml(a.label)}</option>`).join('');
    if (sec.agents.some(a => a.key === archiveAgent)) archAgentSel.value = archiveAgent; else archiveAgent = '';
    archAgentSel.onchange = () => { archiveAgent = archAgentSel.value; paintSector(); };
  }
  if (archDaysSel) {
    if (document.activeElement !== archDaysSel) archDaysSel.value = archiveDays;
    archDaysSel.onchange = () => { archiveDays = archDaysSel.value; paintSector(); };
  }
  if (archPrioSel) {
    if (document.activeElement !== archPrioSel) archPrioSel.value = archivePrio;
    archPrioSel.onchange = () => { archivePrio = archPrioSel.value; paintSector(); };
  }
  if (archErrEl) {
    archErrEl.checked = !!archiveErr;
    archErrEl.onchange = () => { archiveErr = archErrEl.checked; paintSector(); };
  }
  // Elenco filtrato dell'archivio: lo usano la lista e l'esportazione CSV.
  const archiveItems = () => {
    const q = archiveQuery.trim().toLowerCase();
    let items = (sectorData.archive || []).filter(x => x.department === sec.department);
    if (archiveAgent) items = items.filter(x => x.agent === archiveAgent);
    if (archivePrio) items = items.filter(x => (x.priority || 'media') === archivePrio);
    if (archiveErr) items = items.filter(x => ['error', 'timeout', 'denied'].includes(x.status));
    if (archiveDays) {
      const today0 = new Date(); today0.setHours(0, 0, 0, 0);
      const from = archiveDays === '1' ? today0.getTime() : Date.now() - Number(archiveDays) * 86400e3;
      items = items.filter(x => x.createdAt >= from);
    }
    if (q) items = items.filter(x => [x.label, x.prompt, x.output, TASK_STATUS[x.status] || x.status].join(' ').toLowerCase().includes(q));
    return items;
  };
  const versionsOf = it => (sectorData.archive || []).filter(x => x.department === sec.department && x.agent === it.agent && String(x.prompt || '') === String(it.prompt || '')).sort((a, b) => b.createdAt - a.createdAt);
  if (archList) {
    const q = archiveQuery.trim().toLowerCase();
    const all = archiveItems();
    const total = all.length;
    const filtered = !!(q || archiveAgent || archiveDays || archivePrio || archiveErr);
    const items = all.slice(0, filtered ? 30 : 10);
    archList.innerHTML = items.length
      ? items.map(x => {
          const nVer = versionsOf(x).length;
          return `<div class="sp-arch-row"><time>${new Date(x.createdAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><b>${escHtml(x.label)}</b><span>${escHtml(String(x.prompt || '').slice(0, 120))} <small>${escHtml(TASK_STATUS[x.status] || x.status)}${x.priority === 'alta' ? ' · priorità alta' : ''}${nVer > 1 ? ` · v${nVer}` : ''}</small></span>${nVer > 1 ? `<button type="button" class="sp-arch-ver" data-id="${escHtml(x.id)}" title="Vedi le versioni di questo compito">Versioni</button>` : ''}${['error', 'timeout', 'denied'].includes(x.status) && sec.agents.length > 1 ? `<button type="button" class="sp-arch-reassign" data-id="${escHtml(x.id)}" title="Riassegna questo compito non riuscito a un altro agente">Riassegna</button>` : ''}<button type="button" class="sp-arch-redo" data-id="${escHtml(x.id)}" title="Rimetti questo compito nel campo per rifarlo">Rifai</button></div>`;
        }).join('') + (total > items.length ? `<div class="sp-diary-empty">Altri ${total - items.length} compiti: cerca o filtra per trovarli.</div>` : '')
      : `<div class="sp-contact-empty">${q ? `Nessun compito per "${escHtml(archiveQuery.trim())}".` : filtered ? 'Nessun compito con questi filtri.' : 'Nessun compito completato in questo reparto.'}</div>`;
    for (const b of archList.querySelectorAll('.sp-arch-ver')) b.onclick = () => {
      const it = (sectorData.archive || []).find(x => x.id === b.dataset.id);
      const vbox = $('#sp-arch-versions');
      if (!it || !vbox) return;
      const vers = versionsOf(it);
      vbox.innerHTML = `<div class="sp-arch-vers-head">Versioni · ${escHtml(it.label)} · «${escHtml(String(it.prompt || '').slice(0, 70))}»<button type="button" class="sp-arch-vers-close" title="Chiudi le versioni">×</button></div>` + vers.map((v, i) => `<div class="sp-arch-vers-row"><time>${new Date(v.createdAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</time><span>${i === 0 ? '<b>Ultima</b> · ' : ''}${escHtml(TASK_STATUS[v.status] || v.status)} · ${escHtml(String(v.output || '—').slice(0, 180))}</span></div>`).join('');
      vbox.hidden = false;
      const cl = vbox.querySelector('.sp-arch-vers-close');
      if (cl) cl.onclick = () => { vbox.hidden = true; vbox.innerHTML = ''; };
    };
    for (const b of archList.querySelectorAll('.sp-arch-redo')) b.onclick = async () => {
      const it = (sectorData.archive || []).find(x => x.id === b.dataset.id);
      if (!it) return;
      const value = await fillPlaceholders(it.prompt || '');
      if (value === null) return;
      if (sec.agents.some(a => a.key === it.agent)) sectorPick = it.agent;
      else if (!sectorPick && sec.agents[0]) sectorPick = sec.agents[0].key;
      paintSector();
      const inp = $('#sp-input');
      if (inp) { inp.value = value; inp.focus(); inp.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }
      toast(`Compito di ${it.label}: premi Assegna per rifarlo.`);
    };
    // Riassegna un compito non riuscito a un altro agente del reparto.
    for (const b of archList.querySelectorAll('.sp-arch-reassign')) b.onclick = () => {
      const it = (sectorData.archive || []).find(x => x.id === b.dataset.id);
      const vbox = $('#sp-arch-versions');
      if (!it || !vbox) return;
      const others = sec.agents.filter(a => a.key !== it.agent);
      vbox.innerHTML = `<div class="sp-arch-vers-head">Riassegna «${escHtml(String(it.prompt || '').slice(0, 60))}» a:<button type="button" class="sp-arch-vers-close" title="Chiudi">×</button></div><div class="sp-reassign-list">${others.map(a => `<button type="button" class="sp-reassign-btn" data-agent="${escHtml(a.key)}">${escHtml(a.label)}</button>`).join('')}</div>`;
      vbox.hidden = false;
      const cl = vbox.querySelector('.sp-arch-vers-close');
      if (cl) cl.onclick = () => { vbox.hidden = true; vbox.innerHTML = ''; };
      for (const ab of vbox.querySelectorAll('.sp-reassign-btn')) ab.onclick = async () => {
        const value = await fillPlaceholders(it.prompt || '');
        if (value === null) return;
        sectorPick = ab.dataset.agent;
        vbox.hidden = true; vbox.innerHTML = '';
        paintSector();
        const inp = $('#sp-input');
        if (inp) { inp.value = value; inp.focus(); inp.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }
        const to = sec.agents.find(a => a.key === ab.dataset.agent)?.label || ab.dataset.agent;
        toast(`Compito di ${it.label}: ora tocca a ${to}. Premi Assegna.`);
      };
    };
  }
  if (archCsv) archCsv.onclick = () => {
    const all = archiveItems();
    const head = ['quando', 'agente', 'priorita', 'stato', 'compito', 'risultato'].join(',');
    const rows = all.map(x => [new Date(x.createdAt).toLocaleString('it-IT'), x.label, x.priority || 'media', TASK_STATUS[x.status] || x.status, x.prompt || '', x.output || ''].map(csvCell).join(','));
    downloadText(`archivio-${sec.key}.csv`, [head, ...rows].join('\n') + '\n', 'text/csv;charset=utf-8');
    toast(`${all.length} compiti esportati in archivio-${sec.key}.csv.`);
  };
  // Rubrica contatti condivisa (uguale per tutti i reparti).
  const cList = $('#sp-contacts-list'), cFilter = $('#sp-contacts-filter');
  if (cList) {
    const allContacts = sectorData.contacts || [];
    const groups = [...new Set(allContacts.map(c => c.group).filter(Boolean))].sort();
    if (cFilter) {
      cFilter.innerHTML = '<option value="">Tutti i gruppi</option>' + groups.map(g => `<option value="${escHtml(g)}">${escHtml(g)}</option>`).join('');
      if (!groups.includes(contactGroup)) contactGroup = '';
      cFilter.value = contactGroup;
      cFilter.onchange = () => { contactGroup = cFilter.value; paintSector(); };
    }
    const cs = contactGroup ? allContacts.filter(c => c.group === contactGroup) : allContacts;
    cList.innerHTML = cs.length
      ? cs.slice(0, 100).map(c => {
          const acts = (c.email ? `<a class="sp-contact-act" href="mailto:${escHtml(c.email.trim())}" title="Scrivi una email a ${escHtml(c.name)}" aria-label="Scrivi una email a ${escHtml(c.name)}">✉</a>` : '') + (c.phone ? `<a class="sp-contact-act" href="tel:${escHtml(c.phone.replace(/[^\d+]/g, ''))}" title="Chiama ${escHtml(c.name)}" aria-label="Chiama ${escHtml(c.name)}">☎</a>` : '');
          const meta = [c.group ? `[${c.group}]` : '', c.phone, c.email, c.note].filter(Boolean).join(' · ') || '—';
          return `<div class="sp-contact"><span class="sp-contact-name">${escHtml(c.name)}</span><span class="sp-contact-meta">${escHtml(meta)}</span>${acts}<button type="button" data-del="${escHtml(c.id)}" title="Togli il contatto">×</button></div>`;
        }).join('')
      : `<div class="sp-contact-empty">${contactGroup ? `Nessun contatto nel gruppo "${escHtml(contactGroup)}".` : 'Nessun contatto ancora. Aggiungi nome, telefono o email: la rubrica è condivisa con tutti i reparti.'}</div>`;
    for (const b of cList.querySelectorAll('[data-del]')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'contact_del', id: b.dataset.del }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'contatto non rimosso')); return; }
        toast('Contatto rimosso.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  const cForm = $('#sp-contact-form');
  if (cForm) cForm.onsubmit = async e => {
    e.preventDefault();
    const name = ($('#sp-c-name')?.value || '').trim();
    if (!name) { toast('Scrivi il nome del contatto.'); $('#sp-c-name')?.focus(); return; }
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'contact_add', name, phone: $('#sp-c-phone')?.value || '', email: $('#sp-c-email')?.value || '', note: $('#sp-c-note')?.value || '', group: $('#sp-c-group')?.value || '' }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'contatto non salvato')); return; }
      toast(`Contatto salvato: ${name}.`);
      for (const id of ['#sp-c-name', '#sp-c-phone', '#sp-c-email', '#sp-c-note', '#sp-c-group']) { const el = $(id); if (el) el.value = ''; }
      await loadCompany(true); paintSector();
    } catch (e2) { toast('Errore: ' + e2.message); }
  };
  // Rubrica: esporta in CSV e importa da CSV (nome, telefono, email, nota).
  const csvExport = $('#sp-contacts-export'), csvImport = $('#sp-contacts-import');
  if (csvExport) csvExport.onclick = () => {
    const cs = sectorData.contacts || [];
    const rows = ['nome,telefono,email,nota,gruppo', ...cs.map(c => [c.name, c.phone, c.email, c.note, c.group || ''].map(csvCell).join(','))];
    downloadText('rubrica.csv', rows.join('\n') + '\n', 'text/csv;charset=utf-8');
    toast(`${cs.length} contatti esportati in rubrica.csv.`);
  };
  if (csvImport) csvImport.onchange = async () => {
    const f = csvImport.files?.[0]; csvImport.value = '';
    if (!f) return;
    try {
      const table = parseCsv(await f.text());
      if (!table.length) { toast('File CSV vuoto.'); return; }
      const head = table[0].map(h => h.trim().toLowerCase());
      const idx = { name: head.findIndex(h => /^(nome|name)$/.test(h)), phone: head.findIndex(h => /telefono|phone|cell/.test(h)), email: head.findIndex(h => /email|mail/.test(h)), note: head.findIndex(h => /nota|note/.test(h)), group: head.findIndex(h => /gruppo|group|tag/.test(h)) };
      const hasHead = idx.name === 0 || idx.phone >= 0 || idx.email >= 0 || idx.note >= 0 || idx.group >= 0;
      const body = (hasHead ? table.slice(1) : table).map(cols => ({
        name: (idx.name >= 0 ? cols[idx.name] : cols[0]) || '', phone: (idx.phone >= 0 ? cols[idx.phone] : cols[1]) || '',
        email: (idx.email >= 0 ? cols[idx.email] : cols[2]) || '', note: (idx.note >= 0 ? cols[idx.note] : cols[3]) || '',
        group: (idx.group >= 0 ? cols[idx.group] : '') || '',
      }));
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'contact_import', rows: body }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'importazione non riuscita')); return; }
      toast(`Contatti importati: ${r.added}${r.skipped ? ` · ${r.skipped} saltati` : ''}.`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore CSV: ' + e.message); }
  };
  // Rubrica: importa contatti da un file vCard (.vcf).
  const vcfImport = $('#sp-contacts-vcf');
  if (vcfImport) vcfImport.onchange = async () => {
    const f = vcfImport.files?.[0]; vcfImport.value = '';
    if (!f) return;
    try {
      const text = await f.text();
      const rows = [];
      for (const block of text.split(/BEGIN:VCARD/i).slice(1)) {
        const body = block.split(/END:VCARD/i)[0] || block;
        const get = re => { const m = re.exec(body); return m ? String(m[1]).replace(/\\n|\\,/g, ' ').trim() : ''; };
        const name = get(/FN[^:\r\n]*:(.+)/i) || [get(/N[^:\r\n]*:([^;\r\n]+)/i), get(/N[^:\r\n]*:[^;\r\n]*;([^;\r\n]+)/i)].filter(Boolean).join(' ').trim();
        if (!name) continue;
        const phone = get(/TEL[^:\r\n]*:(.+)/i);
        const email = get(/EMAIL[^:\r\n]*:(.+)/i);
        const group = (get(/CATEGORIES[^:\r\n]*:(.+)/i) || get(/ORG[^:\r\n]*:(.+)/i)).split(',')[0].trim().slice(0, 40);
        rows.push({ name: name.slice(0, 120), phone: phone.slice(0, 60), email: email.slice(0, 120), note: '', group });
      }
      if (!rows.length) { toast('Nessun contatto trovato nel file vCard.'); return; }
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'contact_import', rows }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'importazione non riuscita')); return; }
      toast(`vCard: ${rows.length} trovati · importati ${r.added}${r.skipped ? ` · ${r.skipped} saltati` : ''}.`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore vCard: ' + e.message); }
  };
  // Rubrica: importa i contatti da Google (serve il permesso contatti).
  const googleContactsBtn = $('#sp-contacts-google');
  if (googleContactsBtn) googleContactsBtn.onclick = async () => {
    googleContactsBtn.disabled = true;
    const old = googleContactsBtn.textContent; googleContactsBtn.textContent = 'Importo…';
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'contact_google' }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'contatti Google non importati')); }
      else { toast(`Contatti Google trovati: ${r.found} · importati ${r.added}${r.skipped ? ` · ${r.skipped} già presenti` : ''}.`); await loadCompany(true); paintSector(); }
    } catch (e) { toast('Errore: ' + e.message); }
    googleContactsBtn.disabled = false; googleContactsBtn.textContent = old;
  };
  // Blocco note del reparto: note globali (per tutti i reparti) in cima, poi le note del reparto.
  const notesList = $('#sp-notes-list'), noteForm = $('#sp-note-form');
  if (notesList) {
    const notes = sec.notes || [];
    const gnotes = sectorData.globalNotes || [];
    const gHtml = gnotes.map(n => `<div class="sp-contact sp-gnote"><span class="sp-contact-meta"><b>[tutti]</b> ${escHtml(n.text)} <small>${new Date(n.createdAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><button type="button" class="sp-note-task" data-gtask="${escHtml(n.id)}" title="Porta questa nota nel campo del compito">→ Compito</button><button type="button" data-gdel="${escHtml(n.id)}" title="Togli la nota globale">×</button></div>`).join('');
    const lHtml = notes.map(n => `<div class="sp-contact"><span class="sp-contact-meta">${n.pinned ? '📌 ' : ''}${escHtml(n.text)} <small>${new Date(n.createdAt).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><button type="button" class="sp-note-pin${n.pinned ? ' on' : ''}" data-pin="${escHtml(n.id)}" title="${n.pinned ? 'Togli lo spillo' : 'Fissa la nota in cima'}" aria-label="${n.pinned ? 'Togli lo spillo' : 'Fissa la nota in cima'}">${n.pinned ? '📌' : '📍'}</button><button type="button" class="sp-note-task" data-task="${escHtml(n.id)}" title="Porta questa nota nel campo del compito">→ Compito</button><button type="button" data-del="${escHtml(n.id)}" title="Togli la nota">×</button></div>`).join('');
    notesList.innerHTML = (gHtml + lHtml) || '<div class="sp-contact-empty">Nessuna nota. Scrivi qui sotto quello che il reparto deve ricordare.</div>';
    for (const b of notesList.querySelectorAll('.sp-gnote .sp-note-task')) b.onclick = () => {
      const note = gnotes.find(x => x.id === b.dataset.gtask);
      if (!note) return;
      if (!sectorPick && sec.agents[0]) { sectorPick = sec.agents[0].key; paintSector(); }
      const inp = $('#sp-input');
      if (inp) { inp.value = note.text; inp.focus(); inp.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }
      toast('Nota copiata nel compito: premi Assegna per mandarla.');
    };
    for (const b of notesList.querySelectorAll('[data-gdel]')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'gnote_del', id: b.dataset.gdel }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'nota non tolta')); return; }
        toast('Nota globale tolta.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
    for (const b of notesList.querySelectorAll('.sp-note-pin')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'note_pin', department: sec.department, id: b.dataset.pin }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'spillo non cambiato')); return; }
        toast(r.pinned ? 'Nota fissata in cima.' : 'Spillo tolto.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
    for (const b of notesList.querySelectorAll('.sp-note-task')) b.onclick = () => {
      const note = notes.find(x => x.id === b.dataset.task);
      if (!note) return;
      if (!sectorPick && sec.agents[0]) { sectorPick = sec.agents[0].key; paintSector(); }
      const inp = $('#sp-input');
      if (inp) { inp.value = note.text; inp.focus(); inp.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }
      toast('Nota copiata nel compito: premi Assegna per mandarla.');
    };
    for (const b of notesList.querySelectorAll('[data-del]')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'note_del', department: sec.department, id: b.dataset.del }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'nota non tolta')); return; }
        toast('Nota rimossa.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  if (noteForm) noteForm.onsubmit = async e => {
    e.preventDefault();
    const inp = $('#sp-note-input');
    const text = (inp?.value || '').trim();
    if (!text) { toast('Scrivi la nota da salvare.'); inp?.focus(); return; }
    const isGlobal = !!$('#sp-note-global')?.checked;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isGlobal ? { op: 'gnote_add', text } : { op: 'note_add', department: sec.department, text }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'nota non salvata')); return; }
      toast(isGlobal ? 'Nota salvata per tutti i reparti.' : 'Nota salvata.');
      if (inp) inp.value = '';
      const ng = $('#sp-note-global'); if (ng) ng.checked = false;
      await loadCompany(true); paintSector();
    } catch (e2) { toast('Errore: ' + e2.message); }
  };
  // Sveglie libere: promemoria a un'ora fissa, senza compito.
  const alarmList = $('#sp-alarms-list'), alarmForm = $('#sp-alarm-form');
  if (alarmList) {
    const alarms = (sectorData.alarms || []).filter(a => !a.department || a.department === sec.department);
    alarmList.innerHTML = alarms.length
      ? alarms.map(a => `<div class="sp-contact"><span class="sp-contact-meta"><b>${escHtml(new Date(a.at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }))}</b> · ${escHtml(a.text)}${a.repeat && a.repeat !== 'none' ? ` <small>· ${a.repeat === 'daily' ? 'ogni giorno' : 'ogni settimana'}</small>` : ''}</span><button type="button" data-alarm-del="${escHtml(a.id)}" title="Togli la sveglia">×</button></div>`).join('')
      : '<div class="sp-contact-empty">Nessuna sveglia. Scegli ora e testo, poi Aggiungi.</div>';
    for (const b of alarmList.querySelectorAll('[data-alarm-del]')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'alarm_del', id: b.dataset.alarmDel }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'sveglia non tolta')); return; }
        toast('Sveglia tolta.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  if (alarmForm) alarmForm.onsubmit = async e => {
    e.preventDefault();
    const raw = $('#sp-alarm-when')?.value || '';
    const at = raw ? new Date(raw).getTime() : NaN;
    const text = ($('#sp-alarm-text')?.value || '').trim();
    const repeat = $('#sp-alarm-repeat')?.value || 'none';
    if (!Number.isFinite(at)) { toast('Scegli data e ora della sveglia.'); return; }
    if (!text) { toast('Scrivi il testo della sveglia.'); return; }
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'alarm_add', department: sec.department, at, text, repeat }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'sveglia non salvata')); return; }
      toast(`Sveglia salvata per ${new Date(at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}${repeat !== 'none' ? (repeat === 'daily' ? ' · ogni giorno' : ' · ogni settimana') : ''}.`);
      const w = $('#sp-alarm-when'); if (w) w.value = '';
      const t = $('#sp-alarm-text'); if (t) t.value = '';
      const rp = $('#sp-alarm-repeat'); if (rp) rp.value = 'none';
      await loadCompany(true); paintSector();
    } catch (e2) { toast('Errore: ' + e2.message); }
  };
  // Ricerca unica: nel reparto oppure, se segnato, in tutti i reparti.
  const gq = $('#sp-global-q'), gbox = $('#sp-global-results'), gAll = $('#sp-global-all');
  if (gAll) {
    gAll.checked = !!globalAll;
    gAll.onchange = () => { globalAll = gAll.checked; paintSector(); };
  }
  if (gq) {
    if (document.activeElement !== gq) gq.value = globalQuery;
    gq.oninput = () => { globalQuery = gq.value; paintSector(); };
  }
  if (gbox) {
    const term = globalQuery.trim().toLowerCase();
    if (!term) gbox.innerHTML = '<div class="sp-contact-empty">Scrivi una parola: cerco in compiti, note, contatti e compiti salvati.</div>';
    else {
      const hits = [];
      const secByDept = key => (sectorData.sectors || []).find(x => x.department === key);
      const depts = globalAll ? (sectorData.departments || []) : (sectorData.departments || []).filter(d => d.key === sec.department);
      for (const d of depts) {
        const sc = d.key === sec.department ? sec : secByDept(d.key);
        const skey = sc?.key || sec.key;
        const tag = globalAll ? `[${d.subtitle || d.title}] ` : '';
        for (const x of (sectorData.archive || []).filter(x => x.department === d.key)) {
          if ([x.label, x.prompt, x.output].join(' ').toLowerCase().includes(term)) hits.push({ type: globalAll ? `Compito · ${d.subtitle || d.title}` : 'Compito', text: `${x.label}: ${String(x.prompt || '').slice(0, 100)}`, act: { prompt: x.prompt, agent: x.agent }, secKey: skey });
        }
        for (const n of (d.notes || [])) if (String(n.text).toLowerCase().includes(term)) hits.push({ type: 'Nota', text: `${tag}${n.text}`, act: { prompt: n.text }, secKey: skey });
        for (const s2 of (d.savedTasks || [])) if (String(s2.text).toLowerCase().includes(term)) hits.push({ type: 'Salvato', text: `${tag}${s2.text}`, act: { prompt: s2.text }, secKey: skey });
      }
      for (const g of (sectorData.globalNotes || [])) if (String(g.text).toLowerCase().includes(term)) hits.push({ type: 'Nota globale', text: g.text, act: { prompt: g.text }, secKey: sec.key });
      for (const c of (sectorData.contacts || [])) if ([c.name, c.phone, c.email, c.note, c.group].join(' ').toLowerCase().includes(term)) hits.push({ type: 'Contatto', text: `${c.name} · ${[c.group, c.phone, c.email].filter(Boolean).join(' · ')}` });
      gbox.innerHTML = hits.length
        ? hits.slice(0, 25).map((h, i) => `<div class="sp-gsearch-row"><span class="sp-gsearch-type">${escHtml(h.type)}</span><span class="sp-gsearch-text">${escHtml(String(h.text || '').slice(0, 160))}</span>${h.act ? `<button type="button" class="sp-gsearch-use" data-i="${i}" title="Metti nel campo del compito">Usa</button>` : ''}</div>`).join('') + (hits.length > 25 ? `<div class="sp-diary-empty">Altri ${hits.length - 25} risultati: scrivi una parola più precisa.</div>` : '')
        : `<div class="sp-contact-empty">Nessun risultato per "${escHtml(globalQuery.trim())}".</div>`;
      for (const b of gbox.querySelectorAll('.sp-gsearch-use')) b.onclick = async () => {
        const h = hits[Number(b.dataset.i)];
        if (!h || !h.act) return;
        const value = await fillPlaceholders(h.act.prompt || '');
        if (value === null) return;
        if (h.secKey && h.secKey !== sectorOpen) {
          await openSector(h.secKey, h.act.agent || undefined);
          const inp0 = $('#sp-input');
          if (inp0) { inp0.value = value; inp0.focus(); inp0.scrollIntoView?.({ block: 'center', behavior: 'smooth' }); }
          toast('Risultato copiato nel campo del compito.');
          return;
        }
        if (h.act.agent && sec.agents.some(a => a.key === h.act.agent)) sectorPick = h.act.agent;
        else if (!sectorPick && sec.agents[0]) sectorPick = sec.agents[0].key;
        paintSector();
        const inp = $('#sp-input');
        if (inp) { inp.value = value; inp.focus(); }
        toast('Risultato copiato nel campo del compito.');
      };
    }
  }
  // Avvisi urgenti su Telegram e WhatsApp.
  const alertStatus = $('#sp-alerts-status'), alertsSave = $('#sp-alerts-save'), alertsClear = $('#sp-alerts-clear');
  if (alertStatus) {
    const a = sectorData.alerts || { telegram: {}, whatsapp: {} };
    alertStatus.textContent = `Telegram: ${a.telegram?.on ? 'attivo' : 'spento'} · WhatsApp: ${a.whatsapp?.on ? 'attivo' : 'spento'} · un avviso parte quando finisce un compito urgente.`;
  }
  if (alertsSave) alertsSave.onclick = async () => {
    alertsSave.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        op: 'alerts_config',
        telegram: { botToken: $('#sp-tg-token')?.value || '', chatId: $('#sp-tg-chat')?.value || '' },
        whatsapp: { token: $('#sp-wa-token')?.value || '', phoneNumberId: $('#sp-wa-phone')?.value || '', to: $('#sp-wa-to')?.value || '' },
      }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'avvisi non salvati')); alertsSave.disabled = false; return; }
      for (const id of ['#sp-tg-token', '#sp-wa-token']) { const el = $(id); if (el) el.value = ''; }
      const a = r.alerts || {};
      toast(`Avvisi salvati · Telegram: ${a.telegram?.on ? 'attivo' : 'spento'} · WhatsApp: ${a.whatsapp?.on ? 'attivo' : 'spento'}.`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    alertsSave.disabled = false;
  };
  if (alertsClear) alertsClear.onclick = async () => {
    alertsClear.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'alerts_config', clear: true }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'avvisi non spenti')); alertsClear.disabled = false; return; }
      toast('Avvisi urgenti spenti.');
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    alertsClear.disabled = false;
  };
  // Klipflix: apre la finestra di login dedicata e controlla l'account.
  const kfOpen = $('#sp-kf-open'), kfCheck = $('#sp-kf-check');
  if (kfOpen) kfOpen.onclick = async () => {
    try {
      const r = await (await fetch('/api/klipflix', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'open' }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'finestra non aperta')); return; }
      toast('Finestra Klipflix aperta: accedi con il tuo account. Poi torna qui e premi Controlla ora.');
    } catch (e) { toast('Errore: ' + e.message); }
  };
  if (kfCheck) kfCheck.onclick = async () => {
    kfCheck.disabled = true;
    const old = kfCheck.textContent; kfCheck.textContent = 'Controllo…';
    try {
      const r = await (await fetch('/api/klipflix', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'check' }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'controllo non riuscito')); klipflixInfo = { ...(klipflixInfo || {}), ...r }; }
      else { klipflixInfo = r; toast(r.connected ? 'Klipflix controllato: account collegato.' : 'Klipflix: account non collegato. Apri il login e accedi.'); }
      paintKlipflix();
    } catch (e) { toast('Errore: ' + e.message); }
    kfCheck.disabled = false; kfCheck.textContent = old;
  };
  const sbox = $('#sp-shorts');
  if (sbox) { sbox.hidden = sec.key !== 'youtube'; if (sec.key === 'youtube') paintShorts(); }
  const stbox = $('#sp-studio');
  if (stbox) { stbox.hidden = sec.key !== 'youtube'; if (!stbox.hidden) paintStudio(); }
  const people = $('#sp-people');
  people.innerHTML = '';
  for (const a of sec.agents) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sp-person' + (a.key === sectorPick ? ' active' : '');
    b.dataset.agent = a.key;
    const state = a.running ? 'run' : a.lastStatus === 'waiting_approval' ? 'wait' : a.lastStatus ? 'done' : '';
    const label = a.running ? 'Al lavoro' : a.lastStatus === 'waiting_approval' ? 'Da approvare' : a.lastStatus ? 'Fatto' : 'Pronto';
    b.innerHTML = `<span class="sp-ava" style="background:${escHtml(a.color || sec.color)}">${escHtml(initialsOf(a.label))}</span><span class="sp-info"><span class="sp-name">${escHtml(a.label)}</span><span class="sp-role">${escHtml(a.role)}</span></span><span class="sp-st ${state}">${label}</span>`;
    b.onclick = () => { sectorPick = a.key; paintSector(); $('#sp-input')?.focus(); };
    people.appendChild(b);
  }
  const picked = sec.agents.find(a => a.key === sectorPick);
  const task = $('#sp-task');
  task.hidden = !picked;
  const out = $('#sp-output');
  if (!picked) {
    out.hidden = true;
    const eb = $('#sp-example-bar'); if (eb) eb.hidden = true;
    const exb = $('#sp-examples'); if (exb) exb.innerHTML = '';
    return;
  }
  $('#sp-picked').innerHTML = `Compito per <b>${escHtml(picked.label)}</b> — ${escHtml(picked.role)}`;
  // Dettaglio agente: gli ultimi compiti di questa persona nel reparto.
  const atBox = $('#sp-agent-tasks');
  if (atBox) {
    const mine = (sectorData.archive || []).filter(x => x.department === sec.department && x.agent === picked.key).slice(0, 5);
    atBox.innerHTML = mine.length
      ? `<div class="sp-ex-head">Ultimi compiti di ${escHtml(picked.label)}</div>` + mine.map(x => `<div class="sp-diary-row"><time>${new Date(x.createdAt).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })}</time><span>${escHtml(TASK_STATUS[x.status] || x.status)} · ${escHtml(String(x.prompt || '').slice(0, 90))}</span></div>`).join('')
      : '';
  }
  // Skill del catalogo collegate all'agente: clic e il compito parte già con la skill giusta.
  const skillsBox = $('#sp-skill-chips');
  if (skillsBox) {
    skillsBox.innerHTML = '';
    for (const sk of picked.skillTitles || []) {
      const c = document.createElement('button');
      c.type = 'button';
      c.textContent = `Skill: ${sk.title}`;
      c.title = `Usa la skill del catalogo ${sk.id}`;
      c.onclick = () => {
        const inp = $('#sp-input');
        if (inp) { inp.value = `Usa la skill del catalogo "${sk.id}" (${sk.title}) per: `; inp.focus(); }
      };
      skillsBox.appendChild(c);
    }
  }
  const toolsBtn = $('#sp-tools-toggle');
  if (toolsBtn) {
    toolsBtn.textContent = picked.tools ? 'Strumenti browser: attivi' : 'Strumenti browser: spenti';
    toolsBtn.classList.toggle('on', !!picked.tools);
    toolsBtn.title = 'Accendi o spegni il controllo del browser per questo agente';
    toolsBtn.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'agent_tools', agent: picked.key, on: !picked.tools }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'strumenti non cambiati')); return; }
        toast(`${picked.label}: strumenti browser ${r.tools ? 'attivi' : 'spenti'}.`);
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  // Esempi di risposte buone per questo agente: si salvano dall'ultima risposta e si tolgono con ×.
  const exBtn = $('#sp-example-btn'), exBox = $('#sp-examples');
  if (exBtn) {
    exBtn.hidden = false;
    exBtn.disabled = !String(picked.lastOutput || '').trim();
    exBtn.title = String(picked.lastOutput || '').trim() ? 'Salva l\'ultima risposta come esempio da imitare' : 'Prima assegna un compito a questo agente';
    exBtn.onclick = async () => {
      const text = String(picked.lastOutput || '').trim();
      if (!text) { toast(`Nessuna risposta da salvare per ${picked.label}.`); return; }
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'example_add', agent: picked.key, text }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'esempio non salvato')); return; }
        toast(r.duplicate ? 'Esempio già salvato.' : `Esempio salvato per ${picked.label}: lo imiterà nei prossimi compiti.`);
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  if (exBox) {
    const list = picked.examples || [];
    exBox.innerHTML = list.length
      ? '<div class="sp-ex-head">Esempi di risposte buone per ' + escHtml(picked.label) + '</div>' + list.map(x => `<span class="sp-saved-chip"><button type="button" class="sp-ex-view" data-id="${escHtml(x.id)}" title="${escHtml(x.text)}">★ ${escHtml(String(x.text).replace(/\s+/g, ' ').slice(0, 50))}…</button><button type="button" class="sp-saved-del" data-del="${escHtml(x.id)}" title="Togli questo esempio">×</button></span>`).join('')
      : '';
    for (const b of exBox.querySelectorAll('.sp-ex-view')) {
      const item = list.find(x => x.id === b.dataset.id);
      b.onclick = () => toast(String(item?.text || '').slice(0, 200));
    }
    for (const b of exBox.querySelectorAll('.sp-saved-del')) b.onclick = async () => {
      try {
        const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'example_del', agent: picked.key, id: b.dataset.del }) })).json();
        if (!r.ok) { toast('Errore: ' + (r.error || 'esempio non rimosso')); return; }
        toast('Esempio rimosso.');
        await loadCompany(true); paintSector();
      } catch (e) { toast('Errore: ' + e.message); }
    };
  }
  // Compiti salvati del reparto o dell'agente: clic riempie il campo, × lo toglie.
  const savedBox = $('#sp-saved');
  if (savedBox) {
    savedBox.innerHTML = '';
    const list = (sec.savedTasks || []).filter(x => !x.agent || x.agent === picked.key);
    for (const s of list) {
      const wrap = document.createElement('span');
      wrap.className = 'sp-saved-chip';
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = '★ ' + String(s.text).slice(0, 60);
      b.title = s.text;
      b.onclick = async () => { const value = await fillPlaceholders(s.text); if (value === null) return; const inp = $('#sp-input'); if (inp) { inp.value = value; inp.focus(); } };
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'sp-saved-del'; del.textContent = '×'; del.title = 'Togli questo compito salvato';
      del.onclick = async () => {
        try {
          const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'saved_del', id: s.id }) })).json();
          if (!r.ok) { toast('Errore: ' + (r.error || 'non rimosso')); return; }
          await loadCompany(true); paintSector();
        } catch (e) { toast('Errore: ' + e.message); }
      };
      wrap.append(b, del);
      savedBox.appendChild(wrap);
    }
  }
  const saveBtn = $('#sp-save-btn');
  if (saveBtn) saveBtn.onclick = async () => {
    const text = ($('#sp-input')?.value || '').trim();
    if (!text) { toast(`Scrivi il compito da salvare per ${picked.label}.`); $('#sp-input')?.focus(); return; }
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'saved_add', department: sec.department, agent: picked.key, text }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'compito non salvato')); return; }
      toast(r.duplicate ? 'Compito già salvato.' : 'Compito salvato: lo ritrovi sopra il campo.');
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
  };
  // Copia un compito salvato in piu reparti in un solo clic.
  const copySrcSel = $('#sp-copy-src'), copyBtn = $('#sp-copy-btn'), copyDestsBox = $('#sp-copy-dests');
  if (copySrcSel) {
    const list = sec.savedTasks || [];
    copySrcSel.innerHTML = list.length
      ? list.map(s => `<option value="${escHtml(s.id)}">${escHtml(String(s.text).slice(0, 60))}${s.agent ? ' (' + escHtml(sec.agents.find(a => a.key === s.agent)?.label || s.agent) + ')' : ''}</option>`).join('')
      : '<option value="">Nessun compito salvato</option>';
    copySrcSel.disabled = !list.length;
    if (list.some(s => s.id === copySrc)) copySrcSel.value = copySrc;
    copySrcSel.onchange = () => { copySrc = copySrcSel.value; };
  }
  if (copyDestsBox) {
    const deps = (sectorData.departments || []).filter(d => d.key !== sec.department);
    copyDestsBox.innerHTML = '';
    for (const d of deps) {
      const lab = document.createElement('label');
      lab.className = 'sp-multi-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.value = d.key; cb.checked = copyDests.has(d.key);
      cb.onchange = () => { if (cb.checked) copyDests.add(d.key); else copyDests.delete(d.key); };
      lab.append(cb, document.createTextNode(` ${d.subtitle || d.title}`));
      copyDestsBox.appendChild(lab);
    }
  }
  if (copyBtn) copyBtn.onclick = async () => {
    const id = copySrcSel?.value;
    const toDepartments = [...copyDests].filter(k => k !== sec.department);
    if (!id || !toDepartments.length) { toast('Scegli un compito salvato e segna almeno un reparto.'); return; }
    copyBtn.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'saved_copy', id, toDepartments }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'compito non copiato')); copyBtn.disabled = false; return; }
      const names = (r.copied || []).map(x => (sectorData.departments || []).find(d => d.key === x.department)?.subtitle || x.department);
      toast(`Compito copiato in ${names.length} reparti: ${names.join(', ')}${(r.skipped || []).length ? ` · ${r.skipped.length} saltati` : ''}.`);
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    copyBtn.disabled = false;
  };
  // Compiti programmati del reparto.
  const schedBox = $('#sp-scheduled');
  if (schedBox) {
    const list = (sectorData.scheduled || []).filter(x => x.department === sec.department);
    schedBox.innerHTML = '';
    if (list.length) {
      const head = document.createElement('div');
      head.className = 'sp-sched-head';
      head.textContent = 'Compiti programmati';
      schedBox.appendChild(head);
      for (const it of list) {
        const row = document.createElement('div');
        row.className = 'sp-sched-row';
        const when = new Date(it.at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
        const repLabel = it.repeat === 'daily' ? ' · ogni giorno' : it.repeat === 'weekly' ? ' · ogni settimana' : '';
        const remLabel = it.remind ? ` · promemoria ${it.remind >= 60 ? `${Math.round(it.remind / 60)} ora` : `${it.remind} min`} prima` : '';
        const waitLabel = it.waitingHours ? ` · in attesa dell'apertura${it.openAt ? ' (' + it.openAt + ')' : ''}` : '';
        const nextLabel = it.nextAgent ? ` · poi ${sec.agents.find(a => a.key === it.nextAgent)?.label || it.nextAgent}: ${String(it.nextPrompt || '').slice(0, 60)}` : '';
        const txt = document.createElement('span');
        txt.innerHTML = `<b>${escHtml(it.label || it.agent)}</b> · ${escHtml(when)}${escHtml(repLabel + remLabel + waitLabel + nextLabel)} · ${escHtml(String(it.prompt || '').slice(0, 90))}`;
        const edit = document.createElement('button');
        edit.type = 'button'; edit.textContent = 'Orario'; edit.title = 'Cambia l\'orario di questo compito programmato';
        edit.onclick = () => {
          const inp = document.createElement('input');
          inp.type = 'datetime-local'; inp.className = 'sp-sched-edit'; inp.value = localWhen(it.at); inp.setAttribute('aria-label', 'Nuovo orario del compito programmato');
          const saveWhen = document.createElement('button');
          saveWhen.type = 'button'; saveWhen.textContent = 'Salva'; saveWhen.title = 'Salva il nuovo orario';
          saveWhen.onclick = async () => {
            const at = new Date(inp.value).getTime();
            if (!Number.isFinite(at)) { toast('Scegli data e ora del compito.'); inp.focus(); return; }
            if (at <= Date.now() + 5000) { toast('Scegli un orario futuro.'); return; }
            saveWhen.disabled = true;
            try {
              const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'schedule_edit', id: it.id, at }) })).json();
              if (!r.ok) { toast('Errore: ' + (r.error || 'orario non cambiato')); saveWhen.disabled = false; return; }
              toast(`Nuovo orario: ${new Date(at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}.`);
              await loadCompany(true); paintSector();
            } catch (e) { toast('Errore: ' + e.message); saveWhen.disabled = false; }
          };
          const back = document.createElement('button');
          back.type = 'button'; back.textContent = 'Chiudi'; back.title = 'Lascia l\'orario come prima';
          back.onclick = () => paintSector();
          row.innerHTML = '';
          row.append(inp, saveWhen, back);
        };
        const cancel = document.createElement('button');
        cancel.type = 'button'; cancel.textContent = 'Annulla'; cancel.title = 'Annulla questo compito programmato';
        cancel.onclick = async () => {
          cancel.disabled = true;
          try {
            const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'schedule_cancel', id: it.id }) })).json();
            if (!r.ok) { toast('Errore: ' + (r.error || 'non annullato')); cancel.disabled = false; return; }
            toast('Compito programmato annullato.');
            await loadCompany(true); paintSector();
          } catch (e) { toast('Errore: ' + e.message); cancel.disabled = false; }
        };
        row.append(txt, edit, cancel);
        schedBox.appendChild(row);
      }
    }
  }
  // Compito in serie: fino a 5 passi, ognuno con agente e testo. Il DOM non si ricrea a ogni aggiornamento.
  const chainBox = $('#sp-chain-rows'), chainAdd = $('#sp-chain-add');
  const renderChain = () => {
    if (!chainBox) return;
    chainBox.innerHTML = '';
    chainRows.forEach((row, i) => {
      const wrap = document.createElement('div');
      wrap.className = 'sp-copy-row';
      const sel = document.createElement('select');
      sel.setAttribute('aria-label', `Agente del passo ${i + 1}`);
      sel.innerHTML = '<option value="">Scegli agente…</option>' + sec.agents.map(a => `<option value="${escHtml(a.key)}"${a.key === row.agent ? ' selected' : ''}>${escHtml(a.label)}</option>`).join('');
      sel.onchange = () => { row.agent = sel.value; };
      const inp = document.createElement('input');
      inp.placeholder = `Compito del passo ${i + 1}…`;
      inp.maxLength = 2000;
      inp.setAttribute('aria-label', `Compito del passo ${i + 1}`);
      inp.value = row.prompt || '';
      inp.oninput = () => { row.prompt = inp.value; };
      const del = document.createElement('button');
      del.type = 'button'; del.textContent = '×'; del.title = 'Togli questo passo';
      del.onclick = () => { chainRows.splice(i, 1); renderChain(); };
      wrap.append(sel, inp, del);
      chainBox.appendChild(wrap);
    });
    chainBox.dataset.sector = sec.key;
    chainBox.dataset.len = String(chainRows.length);
  };
  if (chainBox && (chainBox.dataset.sector !== sec.key || chainBox.dataset.len !== String(chainRows.length))) renderChain();
  if (chainAdd) chainAdd.onclick = () => {
    if (chainRows.length >= 5) { toast('Massimo 5 passi in serie.'); return; }
    chainRows.push({ agent: '', prompt: '' });
    renderChain();
  };
  const schedBtn = $('#sp-sched-btn');
  if (schedBtn) schedBtn.onclick = async () => {
    const text = ($('#sp-input')?.value || '').trim();
    if (!text) { toast(`Scrivi il compito da programmare per ${picked.label}.`); $('#sp-input')?.focus(); return; }
    const raw = $('#sp-when')?.value || '';
    const at = raw ? new Date(raw).getTime() : NaN;
    if (!Number.isFinite(at)) { toast('Scegli data e ora del compito programmato.'); $('#sp-when')?.focus(); return; }
    if (at <= Date.now() + 5000) { toast('Scegli un orario futuro.'); return; }
    schedBtn.disabled = true;
    try {
      const chain = chainRows.filter(r0 => r0.agent || String(r0.prompt || '').trim()).map(r0 => ({ agent: r0.agent || '', prompt: r0.prompt || '' }));
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'schedule', department: sec.department, agent: picked.key, prompt: text, priority: $('#sp-prio')?.value || 'media', at, repeat: $('#sp-repeat')?.value || 'none', remind: Number($('#sp-remind')?.value || 0), chain }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'compito non programmato')); return; }
      toast(`Compito programmato per ${new Date(at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}${chain.length ? ` · poi ${chain.length} ${chain.length === 1 ? 'compito in serie' : 'compiti in serie'}` : ''}.`);
      const inp = $('#sp-input'); if (inp) inp.value = '';
      const wh = $('#sp-when'); if (wh) wh.value = '';
      chainRows.length = 0;
      if (chainBox) chainBox.dataset.len = '';
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    schedBtn.disabled = false;
  };
  // Stesso compito a piu agenti: caselle da segnare, poi un solo invio.
  const multiBox = $('#sp-multi-agents'), multiBtn = $('#sp-multi-btn');
  if (multiBox) {
    multiBox.innerHTML = '';
    for (const a of sec.agents) {
      const lab = document.createElement('label');
      lab.className = 'sp-multi-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.value = a.key; cb.checked = multiPick.has(a.key);
      cb.onchange = () => { if (cb.checked) multiPick.add(a.key); else multiPick.delete(a.key); };
      lab.append(cb, document.createTextNode(` ${a.label}`));
      multiBox.appendChild(lab);
    }
  }
  if (multiBtn) multiBtn.onclick = async () => {
    const text = ($('#sp-input')?.value || '').trim();
    if (!text) { toast('Scrivi il compito da mandare a più agenti.'); $('#sp-input')?.focus(); return; }
    const agents = [...multiPick].filter(k => sec.agents.some(a => a.key === k));
    if (!agents.length) { toast('Segna almeno un agente nella lista.'); return; }
    multiBtn.disabled = true;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'task_multi', department: sec.department, agents, prompt: text, priority: $('#sp-prio')?.value || 'media' }) })).json();
      if (!r.ok) { toast('Errore: ' + (r.error || 'compito non assegnato')); multiBtn.disabled = false; return; }
      toast(`Compito mandato a ${r.done} agenti${r.failed ? ` · ${r.failed} non riusciti` : ''}.`);
      multiPick.clear();
      const inp = $('#sp-input'); if (inp) inp.value = '';
      await loadCompany(true); paintSector();
    } catch (e) { toast('Errore: ' + e.message); }
    multiBtn.disabled = false;
  };
  // Confronta due o tre risposte: stesso compito a questo agente e ad altri del reparto.
  const cmpSel = $('#sp-compare-agent'), cmpSel2 = $('#sp-compare-agent2'), cmpBtn = $('#sp-compare-btn'), cmpOut = $('#sp-compare-out');
  if (cmpSel) {
    const prev = cmpSel.value;
    cmpSel.innerHTML = '';
    for (const a of sec.agents) {
      if (a.key === picked.key) continue;
      const o = document.createElement('option');
      o.value = a.key; o.textContent = `Con ${a.label}`;
      cmpSel.appendChild(o);
    }
    if ([...cmpSel.options].some(o => o.value === prev)) cmpSel.value = prev;
  }
  if (cmpSel2) {
    const prev = cmpThird;
    cmpSel2.innerHTML = '<option value="">Terzo agente (facoltativo)</option>';
    for (const a of sec.agents) {
      if (a.key === picked.key) continue;
      const o = document.createElement('option');
      o.value = a.key; o.textContent = `Anche con ${a.label}`;
      cmpSel2.appendChild(o);
    }
    if ([...cmpSel2.options].some(o => o.value === prev)) cmpSel2.value = prev;
    cmpSel2.onchange = () => { cmpThird = cmpSel2.value; };
  }
  if (cmpBtn && cmpOut) cmpBtn.onclick = async () => {
    const text = ($('#sp-input')?.value || '').trim();
    if (!text) { toast('Scrivi il compito da far confrontare agli agenti.'); $('#sp-input')?.focus(); return; }
    const other = cmpSel?.value;
    if (!other || other === picked.key) { toast('Scegli un secondo agente nel menu.'); return; }
    const third = cmpSel2?.value || '';
    if (third && (third === picked.key || third === other)) { toast('Scegli un terzo agente diverso dagli altri due.'); return; }
    if (compareBusy) { toast('Confronto già in corso: aspetta la risposta.'); return; }
    compareBusy = true; cmpBtn.disabled = true;
    cmpOut.hidden = false;
    const names = [picked.label, sec.agents.find(a => a.key === other)?.label || other, ...(third ? [sec.agents.find(a => a.key === third)?.label || third] : [])];
    cmpOut.innerHTML = `<div class="sp-cmp-wait">Confronto in corso: ${escHtml(names.join(', '))} stanno rispondendo…</div>`;
    try {
      const r = await (await fetch('/api/company', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'compare', department: sec.department, agentA: picked.key, agentB: other, agentC: third || undefined, prompt: text }) })).json();
      if (!r.ok) { cmpOut.innerHTML = `<div class="sp-cmp-wait">Errore: ${escHtml(r.error || 'confronto non riuscito')}</div>`; }
      else {
        lastCompare = r.comparison;
        renderCompare(r.comparison);
        await loadCompany(true);
      }
    } catch (e) { cmpOut.innerHTML = `<div class="sp-cmp-wait">Errore: ${escHtml(e.message)}</div>`; }
    compareBusy = false; cmpBtn.disabled = false;
  };
  if (!compareBusy && lastCompare) renderCompare(lastCompare);
  // Storico degli ultimi confronti del reparto: clic per rivederlo.
  const histBox = $('#sp-compare-history');
  if (histBox) {
    const hist = (sectorData.comparisons || []).filter(x => x.department === sec.department);
    histBox.innerHTML = hist.length
      ? '<div class="sp-cmp-hist-head">Ultimi confronti</div>' + hist.map(x => {
          const labels = ['a', 'b', ...(x.c ? ['c'] : [])].map(k => x[k]?.label || '').filter(Boolean).join(' vs ');
          const win = x.winner && x[x.winner] ? `→ migliore: ${x[x.winner].label}` : '→ nessuna scelta';
          return `<button type="button" class="sp-cmp-hist" data-id="${escHtml(x.id)}"><span>${escHtml(String(x.prompt || '').slice(0, 50))}</span><small>${escHtml(labels)} ${escHtml(win)} · ${new Date(x.at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></button>`;
        }).join('')
      : '';
    for (const b of histBox.querySelectorAll('.sp-cmp-hist')) b.onclick = () => {
      const c = hist.find(x => x.id === b.dataset.id);
      if (c) { lastCompare = c; renderCompare(c); cmpOut?.scrollIntoView({ block: 'nearest' }); }
    };
  }
  const sug = $('#sp-suggest');
  sug.innerHTML = '';
  for (const t of picked.suggest || []) {
    const c = document.createElement('button');
    c.type = 'button';
    c.textContent = String(t).trim();
    c.onclick = () => assignSectorTask(picked, t);
    sug.appendChild(c);
  }
  $('#sp-input').placeholder = `Scrivi il compito per ${picked.label}…`;
  out.hidden = false;
  sectorPanel.classList.toggle('sp-busy', !!picked.running);
  const when = picked.running ? 'Al lavoro…' : picked.lastRun ? `Ultimo risultato · ${new Date(picked.lastRun).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : 'Nessun compito ancora';
  const text = picked.running ? `${picked.label} sta lavorando al compito. Il risultato arriva qui.` : (picked.lastOutput || 'Scegli un suggerimento o scrivi il compito qui sotto.');
  out.innerHTML = `<div class="sp-out-head"><span>${escHtml(picked.label)}</span><span>${escHtml(when)}</span></div><div class="sp-out-text">${escHtml(text)}</div>`;
  paintKlipflix();
}

async function assignSectorTask(agent, text) {
  text = String(text || '').trim();
  const sec = sectorData?.sectors?.find(x => x.key === sectorOpen);
  if (!sec) return;
  if (!text) { toast(`Scrivi il compito per ${agent.label}.`); $('#sp-input').focus(); return; }
  if (agent.running) { toast(`${agent.label} sta già lavorando.`); return; }
  agent.running = true;
  sectorPanel.classList.add('sp-busy');
  paintSector();
  const inp = $('#sp-input');
  if (inp && inp.value.trim() === text) inp.value = '';
  try {
    const r = await fetch('/api/company', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op: 'task', sector: sec.key, department: sec.department, agent: agent.key, prompt: text, priority: $('#sp-prio')?.value || 'media' }),
    });
    const j = await r.json();
    if (!j.ok) toast('Errore: ' + (j.error || 'compito non assegnato'));
  } catch (e) { toast('Errore: ' + e.message); }
  await loadCompany(true);
  paintSector();
  const done = sectorData?.sectors?.find(x => x.key === sectorOpen)?.agents.find(a => a.key === agent.key);
  if (done && !done.running && done.lastOutput) toast(`${done.label}: compito finito.`);
}

// Aggiunge video alla cartella shorts dal pannello YouTube.
const spFile = $('#sp-shorts-file');
if (spFile) spFile.onchange = async () => {
  const files = [...spFile.files];
  spFile.value = '';
  if (!files.length) return;
  const count = $('#sp-shorts-count');
  let added = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (count) count.textContent = `carico ${f.name} (${i + 1}/${files.length})…`;
    try {
      const r = await fetch(`/api/shorts?name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f });
      const j = await r.json();
      if (j.ok) added++;
      else toast('Video non aggiunto: ' + (j.error || f.name));
    } catch (e) { toast('Video non aggiunto: ' + e.message); }
  }
  await loadShorts();
  paintShorts();
  if (added) toast(added === 1 ? 'Video aggiunto alla cartella shorts.' : `${added} video aggiunti alla cartella shorts.`);
};

// Studio Cinema 3D AI locale: Regista AI + Wan 2.2 14B (RTX 5070 Ti) + Edge TTS + ffmpeg.
const stGo = $('#st-go');
if (stGo) stGo.onclick = async () => {
  const promptEl = $('#st-prompt');
  const prompt = promptEl.value.trim();
  if (!prompt) { toast('Scrivi cosa deve mostrare il video.'); promptEl.focus(); return; }
  stGo.disabled = true;
  try {
    const r = await fetch('/api/studio', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        op: 'create', prompt,
        ratio: $('#st-ratio').value,
        duration: Number($('#st-dur').value),
        lang: $('#st-lang')?.value || 'it',
        preset: $('#st-preset')?.value || 'auto',
        camera: $('#st-camera')?.value || 'auto',
        voiceover: $('#st-voice')?.checked !== false,
        subs: !!$('#st-subs')?.checked,
        karaoke: !!$('#st-karaoke')?.checked,
      }),
    });
    const j = await r.json();
    if (!j.ok) toast('Errore: ' + (j.error || 'video non avviato'));
    else { promptEl.value = ''; toast('Film 3D avviato sulla RTX 5070 Ti (Wan 2.2 14B).'); }
  } catch (e) { toast('Errore: ' + e.message); }
  stGo.disabled = false;
  await loadStudio();
  paintStudio();
};
// Modelli rapidi cinema per lo Studio 3D fotorealistico.
const STUDIO_TEMPLATES = {
  rally: { ratio: '16:9', dur: '8', preset: 'fpv_action', prompt: 'Gara di rally cinematografica sotto la pioggia su strada sterrata di montagna: pilota realistico dentro l\'abitacolo che controsterza, auto WRC sporca di fango che derapa tra schizzi d\'acqua, fari accesi nella nebbia e drone FPV rasoterra.' },
  cyberpunk: { ratio: '16:9', dur: '8', preset: 'cyberpunk', prompt: 'Inseguimento ad alta velocità tra grattacieli 3D giganteschi in vetro e neon sotto la pioggia notturna, asfalto bagnato pieno di riflessi, nuvole volumetriche nel cielo e auto futuristica che sfreccia tra vapore e ologrammi.' },
  fantasy: { ratio: '16:9', dur: '8', preset: 'dark_fantasy', prompt: 'Guerriero in armatura graffiata e mantello mosso dal vento in piedi su una scogliera vulcanica, drago gigantesco che sorvola le nuvole infuocate tra lapilli, cenere volante e raggi di luce volumetrici.' },
  fpv: { ratio: '9:16', dur: '8', preset: 'fpv_action', prompt: 'Ripresa FPV ad altissima velocità tra grattacieli 3D e ponti sospesi al tramonto dorato, elicottero in volo, riflessi solari sui vetri e nuvole realistiche.' },
};
document.querySelectorAll('#st-tpl [data-tpl]').forEach(b => {
  b.onclick = () => {
    const t = STUDIO_TEMPLATES[b.dataset.tpl];
    if (!t) return;
    const p = $('#st-prompt'); if (p) { p.value = t.prompt; p.focus(); }
    const r = $('#st-ratio'); if (r) r.value = t.ratio;
    const d = $('#st-dur'); if (d && [...d.options].some(o => o.value === t.dur)) d.value = t.dur;
    const pr = $('#st-preset'); if (pr && t.preset) pr.value = t.preset;
    toast('Scena cinema caricata: personalizzala se vuoi e premi Crea film 3D.');
  };
});
const openStudio = async () => {
  await openSector('youtube', 'yt_shorts');
  $('#sp-studio')?.scrollIntoView({ block: 'nearest' });
  setTimeout(() => $('#st-prompt')?.focus(), 60);
};
for (const id of ['#yt-ai-video', '#protocol-video', '#quick-video']) {
  const b = $(id);
  if (b) b.onclick = openStudio;
}

$('#sp-close').onclick = () => {
  if (sectorPanel.hidden || sectorPanel.classList.contains('sp-closing')) return;
  sectorPanel.classList.add('sp-closing');
  clearInterval(sectorPoll);
  setTimeout(() => { sectorPanel.classList.remove('sp-closing'); sectorPanel.hidden = true; sectorOpen = null; }, 200);
};
$('#sp-form').onsubmit = e => {
  e.preventDefault();
  const sec = sectorData?.sectors?.find(x => x.key === sectorOpen);
  const picked = sec?.agents.find(a => a.key === sectorPick);
  if (picked) assignSectorTask(picked, $('#sp-input').value);
};
loadCompany(true);

placeHud(orb);
window.addEventListener('resize', () => placeHud(orb));
window.ultron = { orb, toast, openRoom, closeRoom };   // handles for ULTRON's own gui_js scripts
restoreGui();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  let src = null;
  if (state.speaking) src = inApp ? null : analyser;
  else if ((state.awaiting || (state.talk && followOpen())) && micAnalyser) src = micAnalyser;
  if (src) {
    src.getByteTimeDomainData(timeBuf);
    src.getByteFrequencyData(freqBuf);
  } else if (inApp && state.speaking) {
    // Her voice plays natively in the app: shape a waveform from the level it reports.
    for (let i = 0; i < 512; i++) timeBuf[i] = 128 + Math.round(nativeLevel * 110 * Math.sin(i * 0.11 + now * 0.02) * Math.sin(i * 0.031 + now * 0.007));
    for (let i = 0; i < 256; i++) freqBuf[i] = Math.min(255, nativeLevel * 420 * Math.exp(-i / 40));
  } else {
    timeBuf.fill(128);
    freqBuf.fill(0);
  }
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    const v = timeBuf[i * 2];
    orbWave[i] = v;
    const d = (v - 128) / 128;
    sum += d * d;
  }
  orbFreq.set(freqBuf.subarray(0, 128));
  orb.update(dt, {
    wave: orbWave, freq: orbFreq, level: Math.sqrt(sum / 256),
    speaking: state.speaking, listening: state.awaiting || (state.talk && followOpen()),
    thinking: state.busy && !state.speaking,
  });
  if (orb.moved) placeHud(orb);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

$('#boot-btn').onclick = async () => {
  $('#boot-btn').disabled = true;
  initAudio();
  if (inApp) nativeBridge.postMessage({ cmd: 'volume', value: voice.volume });
  await intro();   // the face, the wink, the line (ultron.js); any key skips it
  $('#boot').classList.add('gone');
  powerOn();
  restoreView();
  connect();
  await initMic();
  restoreListening();
  $('#input').focus();
};

// Email mailbox in the diagnostics panel: connected or not, and how many emails are waiting.
async function refreshEmailStatus() {
  const el = $('#email-status');
  if (!el) return;
  try {
    const r = await (await fetch('/api/email', { cache: 'no-store' })).json();
    if (!r.configured) { el.textContent = 'non collegata'; el.title = r.error || 'Esegui setup-email.bat per collegarla'; }
    else if (r.ok) { el.textContent = `collegata · ${r.user}`; el.title = r.total != null ? `${r.total} email in arrivo` : ''; }
    else { el.textContent = 'errore'; el.title = r.error || ''; }
  } catch { el.textContent = '—'; }
}
refreshEmailStatus();
setInterval(refreshEmailStatus, 120000);

// Strumenti di ULTRON: Ollama, ffmpeg, Python, voci e trascrizione, con le istruzioni per installarli.
async function refreshHealth() {
  const pills = $('#tool-pills'), note = $('#tool-note');
  if (!pills || !note) return;
  try {
    const r = await (await fetch('/api/health', { cache: 'no-store' })).json();
    if (!r.ok) { note.textContent = r.error || 'Controllo strumenti non riuscito.'; return; }
    const mem = $('#health-mem');
    if (mem && r.memoryMB != null) mem.textContent = `${r.memoryMB} MB`;
    const up = $('#health-up');
    if (up && r.uptimeSec != null) {
      const s = r.uptimeSec, h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
      up.textContent = h ? `${h} h ${m} min` : `${m} min ${s % 60} s`;
    }
    pills.innerHTML = r.tools.map(t => `<span class="pill ${t.ok ? 'on' : 'off'}" title="${escHtml(t.detail)}${t.ok ? '' : ' — ' + escHtml(t.repair)}"><i></i>${escHtml(t.label)}</span>`).join('');
    const missing = r.tools.filter(t => !t.ok);
    note.innerHTML = '';
    if (!missing.length) note.textContent = 'Tutti gli strumenti necessari sono pronti.';
    else for (const t of missing) {
      const d = document.createElement('div');
      d.className = 'tool-fix';
      d.innerHTML = `<b>${escHtml(t.label)}</b>: ${escHtml(t.repair)}`;
      note.appendChild(d);
    }
  } catch { note.textContent = 'Controllo strumenti non disponibile.'; }
}
refreshHealth();
setInterval(refreshHealth, 120000);

// Elenco dei tasti rapidi.
const hotkeysModal = $('#hotkeys');
if (hotkeysModal) {
  $('#hotkeys-btn').onclick = () => { hotkeysModal.hidden = false; };
  $('#hotkeys-close').onclick = () => { hotkeysModal.hidden = true; };
  hotkeysModal.addEventListener('click', e => { if (e.target === hotkeysModal) hotkeysModal.hidden = true; });
}

// Lingua delle risposte e del riconoscimento vocale (italiano, inglese, spagnolo).
const langSel = $('#lang');
if (langSel) {
  langSel.value = localGet('ultron.lang') || 'it';
  const LANG_EDGE = { it: 'edge:it-IT-IsabellaNeural', en: 'edge:en-US-AriaNeural', es: 'edge:es-ES-ElviraNeural' };
  const LANG_PREFIX = { it: 'edge:it-', en: 'edge:en-', es: 'edge:es-' };
  langSel.onchange = () => {
    const lg = langSel.value;
    localSet('ultron.lang', lg);
    const vs = $('#voice');
    if (vs && vs.value && vs.value.startsWith('edge:') && !vs.value.startsWith(LANG_PREFIX[lg]) && [...vs.options].some(o => o.value === LANG_EDGE[lg])) {
      vs.value = LANG_EDGE[lg];
      localSet('ultron.voice', LANG_EDGE[lg]);
    }
    sendConfig();
  };
}

// Registro leggibile (errori, avvio, tempi dei turni).
async function refreshLogs() {
  const pre = $('#log-lines');
  if (!pre) return;
  try {
    const r = await (await fetch('/api/logs', { cache: 'no-store' })).json();
    if (!r.ok) return;
    const lines = r.lines || [];
    pre.textContent = lines.slice().reverse().join('\n') || 'Nessuna riga ancora.';
    const meta = $('#log-meta');
    if (meta && r.startupMs != null) meta.textContent = `Avvio ${(r.startupMs / 1000).toFixed(1)} s · ultime ${Math.min(80, lines.length)} righe`;
  } catch { /* riprovo dopo */ }
}
refreshLogs();
setInterval(refreshLogs, 60000);
$('#log-copy')?.addEventListener('click', () => {
  navigator.clipboard.writeText($('#log-lines')?.textContent || '').then(() => toast('Log copiato.'), () => toast('Non riesco a copiare il log.'));
});

// Annulla l'ultima azione (file spostati o rinominati).
$('#undo-btn')?.addEventListener('click', () => send({ type: 'do', tool: 'undo_last', args: {} }));

// Pannello Skill: catalogo con stato reale, filtro, ricerca e interruttore attiva/disattiva.
let skillsAll = [];
const SK_STATUS = { funzionante: 'funzionante', parziale: 'parziale', da_fare: 'da fare', non_fattibile: 'non possibile' };
async function refreshSkills() {
  const box = $('#skills-list');
  if (!box) return;
  try {
    const r = await (await fetch('/api/skills', { cache: 'no-store' })).json();
    if (!r.ok) return;
    skillsAll = r.skills || [];
    const by = r.byStatus || {};
    const cnt = $('#sk-count');
    if (cnt) cnt.textContent = `${by.funzionante || 0} su ${r.total || 0}`;
    renderSkills();
  } catch { /* il pannello resta con gli ultimi dati */ }
}
function renderSkills() {
  const box = $('#skills-list');
  if (!box) return;
  const f = $('#sk-filter')?.value || 'funzionante';
  const q = ($('#sk-q')?.value || '').trim().toLowerCase();
  const rows = skillsAll.filter(s => ((f === 'tutte' || (f === 'preferite' ? s.favorite : s.status === f)))
    && (!q || `${s.title} ${s.categoryLabel} ${s.id}`.toLowerCase().includes(q)));
  box.innerHTML = '';
  if (!rows.length) { box.innerHTML = '<li class="mem-empty">Nessuna skill con questo filtro</li>'; return; }
  for (const s of rows.slice(0, 80)) {
    const li = document.createElement('li');
    li.className = 'sk-row' + (s.enabled ? '' : ' off');
    li.innerHTML = '<button class="sk-fav" type="button"></button><button class="sk-tog" type="button"></button><span class="sk-text"></span><small class="sk-st"></small>';
    const fav = li.querySelector('.sk-fav');
    fav.textContent = s.favorite ? '★' : '☆';
    if (s.favorite) fav.classList.add('on');
    fav.title = s.favorite ? 'Togli dai preferiti' : 'Metti nei preferiti';
    fav.onclick = async () => {
      try {
        const r = await (await fetch('/api/skills', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: s.id, favorite: !s.favorite }) })).json();
        if (!r.ok) return toast('Errore: ' + (r.error || 'modifica non riuscita'));
        s.favorite = !s.favorite;
        renderSkills();
      } catch { toast('Modifica non riuscita.'); }
    };
    const tog = li.querySelector('.sk-tog');
    tog.textContent = s.enabled ? '●' : '○';
    tog.title = s.enabled ? 'Disattiva' : 'Attiva';
    tog.onclick = async () => {
      try {
        const r = await (await fetch('/api/skills', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: s.id, enabled: !s.enabled }) })).json();
        if (!r.ok) return toast('Errore: ' + (r.error || 'modifica non riuscita'));
        s.enabled = !s.enabled;
        renderSkills();
      } catch { toast('Modifica non riuscita.'); }
    };
    li.querySelector('.sk-text').textContent = s.title;
    li.querySelector('.sk-st').textContent = `${s.categoryLabel} · ${SK_STATUS[s.status] || s.status}`;
    box.appendChild(li);
  }
  const note = $('#sk-note');
  if (note) note.textContent = rows.length > 80
    ? `Mostro 80 di ${rows.length} skill. Scrivi nel campo per cercare.`
    : 'Le skill disattivate non vengono proposte a ULTRON.';
}
$('#sk-filter')?.addEventListener('change', renderSkills);
$('#sk-q')?.addEventListener('input', renderSkills);
refreshSkills();

// Palette comandi (Ctrl+K): azioni, skill funzionanti e comandi rapidi.
const palette = $('#palette'), palInput = $('#pal-input'), palList = $('#pal-list');
let palItems = [], palSel = 0;
const PAL_ACTIONS = [
  { label: 'Terminale', hint: 'apri o chiudi', run: () => $('#mode-term').click() },
  { label: 'Mondo', hint: 'mappa, meteo, viaggi', run: () => $('#mode-world').click() },
  { label: 'Ultron', hint: 'torna alla chat', run: () => $('#mode-chat').click() },
  { label: 'Crea video', hint: 'Studio video AI', run: () => $('#quick-video').click() },
  { label: 'Tasti rapidi', hint: 'scorciatoie', run: () => $('#hotkeys-btn').click() },
  { label: 'Cerca nella memoria', hint: 'fatti e diario', run: () => { const el = $('#mem-q'); el?.focus(); el?.scrollIntoView({ block: 'center' }); } },
  { label: 'Cerca nella cronologia', hint: 'conversazioni', run: () => { const el = $('#hist-q'); el?.focus(); el?.scrollIntoView({ block: 'center' }); } },
  { label: 'Tema chiaro', hint: 'accendi o spegni', run: () => $('#opt-light')?.click() },
  { label: 'Suoni dell’interfaccia', hint: 'accendi o spegni', run: () => $('#opt-sfx')?.click() },
];
function palCollect() {
  const q = (palInput.value || '').trim().toLowerCase();
  const all = [...PAL_ACTIONS];
  for (const s of skillsAll) if (s.status === 'funzionante' && s.enabled) {
    all.push({ label: s.title, hint: 'skill · ' + s.categoryLabel, run: () => window.ultronRunSkill(s.id) });
  }
  for (const b of document.querySelectorAll('.chip[data-cmd]')) {
    const t = b.textContent.trim();
    if (t) all.push({ label: t, hint: 'comando rapido', run: () => b.click() });
  }
  if (typeof window.ultronPaletteExtras === 'function') {
    try { all.push(...(window.ultronPaletteExtras(q) || [])); } catch {}
  }
  const seen = new Set();
  palItems = all.filter(i => {
    const key = i.label + '|' + i.hint;
    if (seen.has(key)) return false;
    seen.add(key);
    return !q || (i.label + ' ' + i.hint).toLowerCase().includes(q);
  }).slice(0, 50);
  palSel = 0;
  palRender();
}
function palRender() {
  palList.innerHTML = '';
  if (!palItems.length) { palList.innerHTML = '<li>Nessun risultato</li>'; return; }
  palItems.forEach((it, i) => {
    const li = document.createElement('li');
    if (i === palSel) li.className = 'sel';
    li.innerHTML = '<span></span><small></small>';
    li.querySelector('span').textContent = it.label;
    li.querySelector('small').textContent = it.hint;
    li.onclick = () => palRun(i);
    palList.appendChild(li);
  });
}
function palOpen() {
  palette.hidden = false;
  palInput.value = '';
  palCollect();
  palInput.focus();
}
function palClose() { palette.hidden = true; }
function palRun(i) {
  const it = palItems[i];
  if (!it) return;
  palClose();
  try { it.run(); } catch { toast('Azione non riuscita.'); }
}
palInput?.addEventListener('input', palCollect);
palette?.addEventListener('click', e => { if (e.target === palette) palClose(); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    if (palette.hidden) palOpen(); else palClose();
    return;
  }
  if (palette.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); palClose(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); if (palItems.length) { palSel = (palSel + 1) % palItems.length; palRender(); palList.children[palSel]?.scrollIntoView({ block: 'nearest' }); } }
  else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); if (palItems.length) { palSel = (palSel - 1 + palItems.length) % palItems.length; palRender(); palList.children[palSel]?.scrollIntoView({ block: 'nearest' }); } }
  else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); palRun(palSel); }
}, true);

// PWA: service worker per aprire ULTRON come app e ripartire senza rete.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
refreshMemory();

// Bring back saved listening preferences once the mic is live.
function restoreListening() {
  state.clapWake = localGet('fri.clap') === 'true';
  $('#opt-clap').checked = state.clapWake;
  if (state.clapWake) { setClapDetector(true); send({ type: 'keep_awake', on: true }); }

  state.always = localGet('fri.always') !== 'false';
  state.wake = !state.always && localGet('fri.wake') === 'true';
  $('#opt-always').checked = state.always;
  $('#opt-wake').checked = state.wake;
  if (wantsContinuous()) startRec();
  refresh();
}
