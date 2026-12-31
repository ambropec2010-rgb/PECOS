// Rimozione silenzi e pause morte automatica per video (#114 Auto Jump-Cut) usando ffmpeg locale.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';

function run(cmd, args, timeout = 300000) {
  return new Promise(resolve => {
    execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || ''), error: err ? err.message : '' });
    });
  });
}

// Estrae gli intervalli parlati complementari ai silenzi rilevati da ffmpeg silencedetect.
export function computeKeepSegments(silences = [], totalDuration = 0, padSec = 0.08) {
  if (!(totalDuration > 0)) return [];
  const sorted = [...silences].sort((a, b) => a.start - b.start);
  const keep = [];
  let cursor = 0;
  for (const s of sorted) {
    const segEnd = Math.min(totalDuration, Math.max(cursor, s.start + padSec));
    if (segEnd - cursor >= 0.15) keep.push({ start: Number(cursor.toFixed(3)), end: Number(segEnd.toFixed(3)) });
    cursor = Math.max(cursor, s.end - padSec);
  }
  if (totalDuration - cursor >= 0.15) keep.push({ start: Number(cursor.toFixed(3)), end: Number(totalDuration.toFixed(3)) });
  return keep;
}

export function parseSilences(stderr) {
  const starts = [];
  const out = [];
  for (const line of String(stderr || '').split(/\r?\n/)) {
    const ms = line.match(/silence_start:\s*([0-9.]+)/);
    if (ms) starts.push(parseFloat(ms[1]));
    const me = line.match(/silence_end:\s*([0-9.]+)/);
    if (me && starts.length) out.push({ start: starts.shift(), end: parseFloat(me[1]) });
  }
  return out;
}

export async function autoJumpCut(inputPath, { outputPath = '', noiseDb = -32, minSilenceSec = 0.55 } = {}) {
  if (!inputPath || !fs.existsSync(inputPath)) return { ok: false, error: 'File video non trovato.' };
  const probe = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', inputPath], 15000);
  const total = parseFloat(probe.stdout) || 0;
  if (!(total > 0)) return { ok: false, error: 'Impossibile leggere la durata del video (serve ffprobe/ffmpeg).' };

  const det = await run('ffmpeg', ['-i', inputPath, '-af', `silencedetect=n=${noiseDb}dB:d=${minSilenceSec}`, '-f', 'null', '-'], 180000);
  const silences = parseSilences(det.stderr);
  const keep = computeKeepSegments(silences, total);
  if (!silences.length || !keep.length || keep.length > 60) {
    return { ok: true, skipped: true, reason: !silences.length ? 'Nessuna pausa lunga rilevata' : 'Video già compatto', silences: silences.length, originalSec: total };
  }

  const ext = path.extname(inputPath) || '.mp4';
  const out = outputPath || path.join(path.dirname(inputPath), `${path.basename(inputPath, ext)}-jumpcut${ext}`);
  const filters = [];
  const concatInputs = [];
  keep.forEach((seg, i) => {
    filters.push(`[0:v]trim=start=${seg.start}:end=${seg.end},setpts=PTS-STARTPTS[v${i}]`);
    filters.push(`[0:a]atrim=start=${seg.start}:end=${seg.end},asetpts=PTS-STARTPTS[a${i}]`);
    concatInputs.push(`[v${i}][a${i}]`);
  });
  filters.push(`${concatInputs.join('')}concat=n=${keep.length}:v=1:a=1[outv][outa]`);

  const cut = await run('ffmpeg', [
    '-y', '-i', inputPath, '-filter_complex', filters.join(';'),
    '-map', '[outv]', '-map', '[outa]', '-c:v', 'libx264', '-preset', 'fast', '-c:a', 'aac', out,
  ], 300000);
  if (!cut.ok || !fs.existsSync(out)) return { ok: false, error: (cut.stderr || cut.error).slice(-240) };
  const newSec = keep.reduce((s, k) => s + (k.end - k.start), 0);
  return { ok: true, output: out, silencesRemoved: silences.length, originalSec: Math.round(total * 10) / 10, newSec: Math.round(newSec * 10) / 10 };
}
