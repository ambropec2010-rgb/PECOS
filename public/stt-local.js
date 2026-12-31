// Riconoscimento vocale 100% locale (Whisper sul PC + Voice Activity Detection WebAudio).
// Zero dipendenza dalla Web Speech API di Chrome: funziona anche offline se Whisper e' installato.

const $ = s => document.querySelector(s);
const STORE_KEY = 'ultron.stt.local';

let enabled = false;
let stream = null;
let ctx = null;
let analyser = null;
let rafId = 0;
let recorder = null;
let chunks = [];
let speaking = false;
let speechStart = 0;
let lastVoiceAt = 0;
let transcribing = false;
let noiseFloor = 0.015;
let bargeFrames = 0;

const SPEECH_MIN_MS = 350;
const SILENCE_END_MS = 950;
const MAX_CLIP_MS = 18000;
const BARGE_FRAMES_NEEDED = 9; // ~150ms sustained user speech over ULTRON audio to trigger barge-in

function pickMime() {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

function setStatus(msg) {
  const el = $('#stt-local-status');
  if (el) el.textContent = msg;
}

async function sendClip(blob) {
  if (!blob || blob.size < 1200 || transcribing) return;
  transcribing = true;
  setStatus('Whisper locale: trascrivo…');
  try {
    const lang = $('#lang')?.value || 'it';
    const r = await fetch(`/api/stt?lang=${encodeURIComponent(lang)}`, {
      method: 'POST',
      headers: { 'content-type': blob.type || 'audio/webm' },
      body: blob,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      setStatus(`Whisper locale: ${j.error || 'errore trascrizione'}`);
      return;
    }
    const text = String(j.text || '').replace(/\[.*?\]|\(.*?\)/g, '').trim();
    setStatus(text ? `Whisper locale (${j.engine || 'ok'}): "${text.slice(0, 48)}"` : 'Whisper locale: in ascolto (VAD)');
    if (text && text.length >= 2) {
      const inp = $('#input');
      const form = $('#form');
      if (inp && form) {
        inp.value = text;
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }
  } catch (e) {
    setStatus(`Whisper locale: ${e.message}`);
  } finally {
    transcribing = false;
  }
}

function startClip() {
  if (!stream || recorder) return;
  chunks = [];
  const mime = pickMime();
  try {
    recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  } catch {
    recorder = null;
    return;
  }
  recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    const dur = performance.now() - speechStart;
    const blob = chunks.length ? new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' }) : null;
    recorder = null;
    chunks = [];
    if (dur >= SPEECH_MIN_MS && blob) sendClip(blob);
    else if (enabled) setStatus('Whisper locale: in ascolto (VAD)');
  };
  recorder.start();
  speechStart = performance.now();
  setStatus('Whisper locale: registro la voce…');
}

function stopClip() {
  if (recorder && recorder.state !== 'inactive') {
    try { recorder.stop(); } catch {}
  }
}

function vadLoop() {
  if (!enabled || !analyser) return;
  const buf = new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
  const rms = Math.sqrt(sum / buf.length);
  const now = performance.now();

  // Adatta il rumore di fondo quando l'utente non sta parlando e ULTRON tace.
  const ultronSpeaking = document.body.classList.contains('speaking');
  if (!speaking && !ultronSpeaking) noiseFloor = noiseFloor * 0.985 + rms * 0.015;
  const threshold = Math.max(0.025, noiseFloor * 2.8);
  const bargeThreshold = Math.max(0.058, noiseFloor * 4.4);

  let voiceNow = false;
  if (ultronSpeaking) {
    // Barge-in reale (#14): se l'utente parla chiaramente sopra ULTRON per ~150ms,
    // interrompe subito l'audio di ULTRON e registra la nuova frase.
    if (rms > bargeThreshold && !transcribing) {
      bargeFrames++;
      if (bargeFrames >= BARGE_FRAMES_NEEDED) {
        bargeFrames = 0;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        setStatus('Whisper locale: interruzione rilevata (barge-in), ascolto…');
        voiceNow = true;
      }
    } else {
      bargeFrames = Math.max(0, bargeFrames - 1);
    }
  } else {
    bargeFrames = 0;
    voiceNow = rms > threshold;
  }

  if (voiceNow) {
    lastVoiceAt = now;
    if (!speaking && !transcribing) {
      speaking = true;
      startClip();
    }
  } else if (speaking && (now - lastVoiceAt > SILENCE_END_MS || now - speechStart > MAX_CLIP_MS)) {
    speaking = false;
    stopClip();
  }
  rafId = requestAnimationFrame(vadLoop);
}

async function startLocalStt() {
  if (enabled) return;
  try {
    const check = await fetch('/api/stt').then(r => r.json()).catch(() => ({ ok: false }));
    if (!check.available) {
      setStatus('Whisper locale non trovato (installa whisper-cli o faster-whisper).');
      const cb = $('#opt-stt-local');
      if (cb) cb.checked = false;
      return;
    }
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    enabled = true;
    try { localStorage.setItem(STORE_KEY, '1'); } catch {}
    setStatus(`Whisper locale attivo (${check.engine}) · parla quando vuoi`);
    vadLoop();
  } catch (e) {
    setStatus(`Microfono non disponibile: ${e.message}`);
    const cb = $('#opt-stt-local');
    if (cb) cb.checked = false;
  }
}

function stopLocalStt() {
  enabled = false;
  speaking = false;
  cancelAnimationFrame(rafId);
  stopClip();
  try { stream?.getTracks().forEach(t => t.stop()); } catch {}
  try { ctx?.close(); } catch {}
  stream = null; ctx = null; analyser = null;
  try { localStorage.setItem(STORE_KEY, '0'); } catch {}
  setStatus('Whisper locale: spento (usa la voce browser o attivalo per STT offline).');
}

function init() {
  const cb = $('#opt-stt-local');
  if (!cb) return;
  cb.onchange = () => { if (cb.checked) startLocalStt(); else stopLocalStt(); };
  fetch('/api/stt').then(r => r.json()).then(st => {
    if (st.available) setStatus(`Whisper locale pronto (${st.engine}) · spento`);
    else setStatus('Whisper locale non rilevato sul PC.');
  }).catch(() => {});
  if (localStorage.getItem(STORE_KEY) === '1') {
    cb.checked = true;
    startLocalStt();
  }
}

window.ultronLocalStt = { start: startLocalStt, stop: stopLocalStt, isOn: () => enabled };
init();
