// Stato degli strumenti di ULTRON (Ollama, ffmpeg, Python, Pillow, TTS, Whisper).
// Mostra cosa manca e come installarlo. I controlli sono memorizzati per 60 secondi.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IS_WIN = process.platform === 'win32';
const PY = IS_WIN ? 'python' : 'python3';
const TTL = 60000;

let cache = { at: 0, key: '', value: null };

function cmdOk(cmd, args, timeout = 8000) {
  try { execFileSync(cmd, args, { stdio: 'ignore', windowsHide: true, timeout }); return true; } catch { return false; }
}

function pythonModule(mod) { return cmdOk(PY, ['-c', `import ${mod}`], 10000); }

async function ollamaModels(url) {
  try {
    const r = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    const j = await r.json();
    return (j.models || []).map(m => m.name);
  } catch { return null; }
}

export async function checkTools({ ollamaUrl = 'http://127.0.0.1:11434', model = '' } = {}, force = false) {
  const key = `${ollamaUrl}|${model}`;
  if (!force && cache.value && cache.key === key && Date.now() - cache.at < TTL) return cache.value;

  const models = await ollamaModels(ollamaUrl);
  const ollama = models !== null;
  const gemini = /^gemini-/.test(model);
  const modelList = models || [];
  const modelOk = !model || gemini || modelList.some(m => m === model || m.startsWith(`${model}:`) || m.split(':')[0] === model);
  const ffmpeg = cmdOk('ffmpeg', ['-version']);
  const python = cmdOk(PY, ['--version']);
  const pillow = python && pythonModule('PIL');
  const edge = python && pythonModule('edge_tts');
  const wcDir = path.join(ROOT, 'tts', 'whisper');
  const wcBin = path.join(wcDir, IS_WIN ? 'Release' : '', IS_WIN ? 'whisper-cli.exe' : 'whisper-cli');
  const wcModel = ['ggml-small-q5_1.bin', 'ggml-base.bin', 'ggml-small.bin'].some(n => { try { return fs.statSync(path.join(wcDir, 'models', n)).size > 1048576; } catch { return false; } });
  const whisper = (fs.existsSync(wcBin) && wcModel) || cmdOk('whisper', ['--help']) || (python && pythonModule('faster_whisper'));
  const kokoro = fs.existsSync(path.join(ROOT, 'tts', 'venv', IS_WIN ? 'Scripts' : 'bin', IS_WIN ? 'python.exe' : 'python'));

  const tools = [
    { key: 'ollama', label: 'Ollama', ok: ollama, optional: false,
      detail: ollama ? `${modelList.length} modelli` : 'non risponde',
      repair: IS_WIN ? 'Installa Ollama da https://ollama.com/download e avvialo.' : 'Installa Ollama da https://ollama.com/download (oppure brew install ollama).' },
    { key: 'model', label: 'Modello', ok: modelOk, optional: true,
      detail: model ? (modelOk ? model : 'non scaricato') : '—',
      repair: model && !gemini ? `Scaricalo con: ollama pull ${model}` : 'Scegli un modello nel pannello.' },
    { key: 'ffmpeg', label: 'ffmpeg', ok: ffmpeg, optional: false,
      detail: ffmpeg ? 'presente' : 'manca',
      repair: IS_WIN ? 'Installa ffmpeg con: winget install Gyan.FFmpeg — poi riapri ULTRON.' : 'Installa ffmpeg con: brew install ffmpeg' },
    { key: 'python', label: 'Python', ok: python, optional: true,
      detail: python ? 'presente' : 'manca',
      repair: IS_WIN ? 'Installa Python 3 da https://python.org (spunta "Add python.exe to PATH").' : 'Installa Python 3 da https://python.org (oppure brew install python).' },
    { key: 'pillow', label: 'Pillow', ok: pillow, optional: true,
      detail: pillow ? 'presente' : 'manca',
      repair: `${PY} -m pip install --user pillow` },
    { key: 'tts', label: 'Voce Edge', ok: edge, optional: true,
      detail: edge ? 'presente' : 'manca (si usa la voce locale)',
      repair: `${PY} -m pip install --user edge-tts` },
    { key: 'kokoro', label: 'Voce Kokoro', ok: kokoro, optional: true,
      detail: kokoro ? 'installata' : 'non installata (opzionale)',
      repair: IS_WIN ? 'Doppio clic su setup-voice.bat' : './setup-voice.sh' },
    { key: 'whisper', label: 'Trascrizione (Whisper)', ok: whisper, optional: true,
      detail: whisper ? 'presente' : 'non installata (opzionale)',
      repair: `${PY} -m pip install --user openai-whisper` },
  ];
  const value = { ok: tools.filter(t => !t.optional).every(t => t.ok), tools, checkedAt: Date.now() };
  cache = { at: Date.now(), key, value };
  return value;
}
