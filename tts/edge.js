// Voce neurale gratuita con Edge TTS (voci di Microsoft Edge): nessuna chiave, nessun account.
// Pacchetto Python: edge-tts (installato con: python -m pip install --user edge-tts).
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';

export const PY = process.platform === 'win32' ? 'python' : 'python3';

// Voci disponibili: italiano, inglese, spagnolo (tutte gratuite con Edge TTS).
export const VOICES = [
  { id: 'it-IT-IsabellaNeural', label: 'Isabella · italiana (gratis)' },
  { id: 'it-IT-ElsaNeural', label: 'Elsa · italiana (gratis)' },
  { id: 'it-IT-DiegoNeural', label: 'Diego · italiano (gratis)' },
  { id: 'en-US-AriaNeural', label: 'Aria · English (free)' },
  { id: 'en-US-GuyNeural', label: 'Guy · English (free)' },
  { id: 'es-ES-ElviraNeural', label: 'Elvira · español (gratis)' },
  { id: 'es-ES-AlvaroNeural', label: 'Alvaro · español (gratis)' },
];

// Voce predefinita per lingua.
export const LANG_VOICES = {
  it: { id: 'it-IT-IsabellaNeural', label: 'italiano', female: 'it-IT-IsabellaNeural', male: 'it-IT-DiegoNeural' },
  en: { id: 'en-US-AriaNeural', label: 'English', female: 'en-US-AriaNeural', male: 'en-US-GuyNeural' },
  es: { id: 'es-ES-ElviraNeural', label: 'español', female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural' },
};

let okCache = null;
// Vero se il pacchetto edge_tts e installato.
export function available() {
  if (okCache != null) return okCache;
  try {
    execFileSync(PY, ['-c', 'import edge_tts'], { stdio: 'ignore', windowsHide: true, timeout: 8000 });
    okCache = true;
  } catch { okCache = false; }
  return okCache;
}

// Testo -> MP3 in `out`. Restituisce true se il file e stato creato.
export function synth(text, voice, out, { pitch = 1, speed = 1 } = {}) {
  return new Promise(resolve => {
    const rate = `${speed >= 1 ? '+' : '-'}${Math.round(Math.abs(speed - 1) * 100)}%`;
    const hz = Math.max(-50, Math.min(50, Math.round(125 * Math.log2(Math.max(0.25, pitch)))));
    const pitchArg = `${hz >= 0 ? '+' : '-'}${Math.abs(hz)}Hz`;
    const p = spawn(PY, [
      '-m', 'edge_tts',
      `--voice=${voice || 'it-IT-IsabellaNeural'}`,
      `--rate=${rate}`,
      `--pitch=${pitchArg}`,
      `--text=${String(text || '').replace(/[\r\n]+/g, ' ')}`,
      `--write-media=${out}`,
    ], { stdio: 'ignore', windowsHide: true });
    let done = false;
    const finish = v => { if (done) return; done = true; clearTimeout(t); resolve(v); };
    const t = setTimeout(() => { try { p.kill(); } catch {} finish(false); }, 30000);
    p.on('error', () => finish(false));
    p.on('close', code => {
      try { finish(code === 0 && fs.existsSync(out) && fs.statSync(out).size > 500); }
      catch { finish(false); }
    });
  });
}
