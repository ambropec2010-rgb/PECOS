// Client e orchestratore locale per ComfyUI + Wan 2.2 T2V-A14B (GGUF Q4_K_M + LightX2V 4-step)
// ottimizzato per NVIDIA RTX 5070 Ti (16 GB VRAM) su Windows.
// Gestisce: verifica modelli, avvio automatico ComfyUI, scaricamento VRAM Ollama prima del render,
// invio workflow Wan 2.2, polling avanzamento live, download clip MP4 e pulizia memoria GPU.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

export const COMFY_ROOT = process.env.ULTRON_COMFY_ROOT || 'D:\\UltronComfy';
export const COMFY_PORTABLE = process.env.ULTRON_COMFY_DIR || path.join(COMFY_ROOT, 'ComfyUI_windows_portable');
export const COMFY_MODELS_DIR = process.env.ULTRON_COMFY_MODELS || path.join(COMFY_ROOT, 'models');
export const COMFY_URL = (process.env.ULTRON_COMFY_URL || 'http://127.0.0.1:8188').replace(/\/$/, '');
const OLLAMA_URL = (process.env.ULTRON_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');

export const REQUIRED_MODELS = {
  unetHigh: {
    rel: path.join('unet', 'Wan2.2-T2V-A14B-HighNoise-Q4_K_M.gguf'),
    name: 'Wan2.2-T2V-A14B-HighNoise-Q4_K_M.gguf',
    minBytes: 5_000_000_000,
  },
  unetLow: {
    rel: path.join('unet', 'Wan2.2-T2V-A14B-LowNoise-Q4_K_M.gguf'),
    name: 'Wan2.2-T2V-A14B-LowNoise-Q4_K_M.gguf',
    minBytes: 5_000_000_000,
  },
  loraHigh: {
    rel: path.join('loras', 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors'),
    name: 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors',
    minBytes: 500_000_000,
  },
  loraLow: {
    rel: path.join('loras', 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors'),
    name: 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors',
    minBytes: 500_000_000,
  },
  textEncoder: {
    rel: path.join('text_encoders', 'umt5_xxl_fp8_e4m3fn_scaled.safetensors'),
    name: 'umt5_xxl_fp8_e4m3fn_scaled.safetensors',
    minBytes: 3_000_000_000,
  },
  vae: {
    rel: path.join('vae', 'wan_2.1_vae.safetensors'),
    name: 'wan_2.1_vae.safetensors',
    minBytes: 100_000_000,
  },
};

function findModelFile(spec) {
  const candidates = [
    path.join(COMFY_MODELS_DIR, spec.rel),
    path.join(COMFY_PORTABLE, 'ComfyUI', 'models', spec.rel),
  ];
  // Alcune versioni mettono i modelli diffusion in diffusion_models/
  if (spec.rel.startsWith('unet' + path.sep)) {
    const alt = spec.rel.replace(/^unet/, 'diffusion_models');
    candidates.push(path.join(COMFY_MODELS_DIR, alt), path.join(COMFY_PORTABLE, 'ComfyUI', 'models', alt));
  }
  for (const full of candidates) {
    try {
      const st = fs.statSync(full);
      if (st.isFile() && st.size >= spec.minBytes) return { ok: true, path: full, size: st.size };
    } catch {}
  }
  return { ok: false, path: candidates[0], size: 0 };
}

export function pythonExe() {
  return path.join(COMFY_PORTABLE, 'python_embeded', 'python.exe');
}

export function mainPy() {
  return path.join(COMFY_PORTABLE, 'ComfyUI', 'main.py');
}

export function ggufNodeInstalled() {
  const dir = path.join(COMFY_PORTABLE, 'ComfyUI', 'custom_nodes', 'ComfyUI-GGUF');
  try { return fs.existsSync(path.join(dir, 'nodes.py')); } catch { return false; }
}

export function inspectLocalSetup() {
  const installed = fs.existsSync(pythonExe()) && fs.existsSync(mainPy());
  const gguf = ggufNodeInstalled();
  const models = {};
  const missing = [];
  for (const [k, spec] of Object.entries(REQUIRED_MODELS)) {
    const r = findModelFile(spec);
    models[k] = r;
    if (!r.ok) missing.push(spec.name);
  }
  return {
    installed,
    ggufNode: gguf,
    modelsReady: installed && gguf && missing.length === 0,
    missingModels: missing,
    comfyDir: COMFY_PORTABLE,
    modelsDir: COMFY_MODELS_DIR,
    url: COMFY_URL,
  };
}

export async function pingComfy(timeoutMs = 2500) {
  try {
    const res = await fetch(`${COMFY_URL}/system_stats`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return { running: false };
    const j = await res.json();
    const dev = Array.isArray(j?.devices) && j.devices[0] ? j.devices[0] : null;
    return {
      running: true,
      gpu: dev?.name || 'NVIDIA GPU',
      vramTotalMB: dev?.vram_total ? Math.round(dev.vram_total / 1024 / 1024) : null,
      vramFreeMB: dev?.vram_free ? Math.round(dev.vram_free / 1024 / 1024) : null,
      version: j?.system?.comfyui_version || null,
    };
  } catch {
    return { running: false };
  }
}

let comfyChild = null;

// Avvia ComfyUI in background in modo trasparente se installato ma spento.
export async function ensureComfyRunning({ onStatus, timeoutMs = 120000 } = {}) {
  const alive = await pingComfy(2000);
  if (alive.running) return { ok: true, ...alive };

  const setup = inspectLocalSetup();
  if (!setup.installed) {
    return { ok: false, error: `ComfyUI non trovato in ${COMFY_PORTABLE}.` };
  }
  if (!setup.ggufNode) {
    return { ok: false, error: 'Nodo custom ComfyUI-GGUF mancante in custom_nodes/ComfyUI-GGUF.' };
  }

  // Assicura che extra_model_paths.yaml punti a D:\UltronComfy\models
  try {
    const yamlPath = path.join(COMFY_PORTABLE, 'ComfyUI', 'extra_model_paths.yaml');
    if (fs.existsSync(COMFY_MODELS_DIR)) {
      const base = COMFY_MODELS_DIR.replace(/\\/g, '/');
      const yaml = [
        'ultron_models:',
        `  base_path: ${base}`,
        '  unet: unet',
        '  diffusion_models: unet',
        '  loras: loras',
        '  text_encoders: text_encoders',
        '  clip: text_encoders',
        '  vae: vae',
        '',
      ].join('\n');
      fs.writeFileSync(yamlPath, yaml, 'utf8');
    }
  } catch {}

  if (onStatus) onStatus('Avvio il motore locale ComfyUI sulla RTX 5070 Ti…');
  if (!comfyChild || comfyChild.exitCode !== null) {
    const logPath = path.join(COMFY_ROOT, 'comfyui.log');
    const outFd = fs.openSync(logPath, 'a');
    comfyChild = spawn(
      pythonExe(),
      ['-s', mainPy(), '--listen', '127.0.0.1', '--port', String(new URL(COMFY_URL).port || 8188), '--windows-standalone-build'],
      {
        cwd: COMFY_PORTABLE,
        detached: true,
        windowsHide: true,
        stdio: ['ignore', outFd, outFd],
      },
    );
    comfyChild.unref();
    try { fs.closeSync(outFd); } catch {}
  }

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 1500));
    const p = await pingComfy(2000);
    if (p.running) return { ok: true, ...p };
  }
  return { ok: false, error: 'ComfyUI non ha risposto entro 2 minuti. Controlla D:\\UltronComfy\\comfyui.log.' };
}

// Scarica tutti i modelli LLM dalla VRAM di Ollama prima di lanciare Wan 2.2 sulla RTX 5070 Ti (16 GB).
export async function unloadOllamaVram() {
  try {
    const ps = await fetch(`${OLLAMA_URL}/api/ps`, { signal: AbortSignal.timeout(4000) });
    if (!ps.ok) return;
    const j = await ps.json();
    const models = Array.isArray(j?.models) ? j.models : [];
    for (const m of models) {
      if (!m?.name) continue;
      try {
        await fetch(`${OLLAMA_URL}/api/generate`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ model: m.name, keep_alive: 0 }),
        });
      } catch {}
    }
    if (models.length) await new Promise(r => setTimeout(r, 1200));
  } catch {}
}

// Libera la cache VRAM di ComfyUI tra un clip e l'altro (evita frammentazione su 16 GB).
export async function freeComfyMemory(unloadModels = false) {
  try {
    await fetch(`${COMFY_URL}/free`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ unload_models: !!unloadModels, free_memory: true }),
    });
  } catch {}
}

// Calcola dimensioni native Wan 2.2 (divisibili per 16) e frame count 4n+1 ottimali per 16 GB VRAM.
export function wanDimensions({ ratio = '16:9', clipSeconds = 4.0, quality = 'cinema' } = {}) {
  // 832x480 (16:9) o 480x832 (9:16): sweet spot nativo Wan 2.2 14B su 16 GB VRAM (veloce e nitidissimo).
  // L'upscale finale HD/FullHD avviene poi in post-produzione ffmpeg Lanczos + detail enhance.
  const isVert = ratio !== '16:9';
  const width = isVert ? 480 : 832;
  const height = isVert ? 832 : 480;
  const fps = 16;
  const rawFrames = Math.round(Math.max(2.5, Math.min(5.1, Number(clipSeconds) || 4.0)) * fps);
  // Formula Wan 2.2: length = 4n + 1 (es. 49 = ~3.1s, 65 = ~4.1s, 81 = ~5.1s)
  const n = Math.max(8, Math.min(20, Math.round((rawFrames - 1) / 4)));
  const length = quality === 'fast' ? Math.min(49, n * 4 + 1) : (n * 4 + 1);
  return { width, height, length, fps };
}

// Costruisce il grafo API ComfyUI ufficiale per Wan 2.2 T2V-A14B (Dual Expert GGUF Q4_K_M + LightX2V 4-step).
export function buildWan22Workflow({
  positivePrompt,
  negativePrompt,
  width = 832,
  height = 480,
  length = 65,
  fps = 16,
  seed = Math.floor(Math.random() * 1e14),
  prefix = 'ultron_wan22',
  steps = 4,
  cfg = 1.0,
  shift = 5.0,
}) {
  const splitStep = Math.max(1, Math.floor(steps / 2));
  return {
    '1': {
      class_type: 'CLIPLoader',
      inputs: {
        clip_name: REQUIRED_MODELS.textEncoder.name,
        type: 'wan',
        device: 'default',
      },
    },
    '2': {
      class_type: 'VAELoader',
      inputs: {
        vae_name: REQUIRED_MODELS.vae.name,
      },
    },
    '3': {
      class_type: 'UnetLoaderGGUF',
      inputs: {
        unet_name: REQUIRED_MODELS.unetHigh.name,
      },
    },
    '4': {
      class_type: 'UnetLoaderGGUF',
      inputs: {
        unet_name: REQUIRED_MODELS.unetLow.name,
      },
    },
    '5': {
      class_type: 'LoraLoaderModelOnly',
      inputs: {
        model: ['3', 0],
        lora_name: REQUIRED_MODELS.loraHigh.name,
        strength_model: 1.0,
      },
    },
    '6': {
      class_type: 'LoraLoaderModelOnly',
      inputs: {
        model: ['4', 0],
        lora_name: REQUIRED_MODELS.loraLow.name,
        strength_model: 1.0,
      },
    },
    '7': {
      class_type: 'ModelSamplingSD3',
      inputs: {
        model: ['5', 0],
        shift,
      },
    },
    '8': {
      class_type: 'ModelSamplingSD3',
      inputs: {
        model: ['6', 0],
        shift,
      },
    },
    '9': {
      class_type: 'CLIPTextEncode',
      inputs: {
        clip: ['1', 0],
        text: String(positivePrompt || ''),
      },
    },
    '10': {
      class_type: 'CLIPTextEncode',
      inputs: {
        clip: ['1', 0],
        text: String(negativePrompt || ''),
      },
    },
    '11': {
      class_type: 'EmptyHunyuanLatentVideo',
      inputs: {
        width,
        height,
        length,
        batch_size: 1,
      },
    },
    '12': {
      class_type: 'KSamplerAdvanced',
      inputs: {
        model: ['7', 0],
        add_noise: 'enable',
        noise_seed: seed,
        steps,
        cfg,
        sampler_name: 'euler',
        scheduler: 'simple',
        positive: ['9', 0],
        negative: ['10', 0],
        latent_image: ['11', 0],
        start_at_step: 0,
        end_at_step: splitStep,
        return_with_leftover_noise: 'enable',
      },
    },
    '13': {
      class_type: 'KSamplerAdvanced',
      inputs: {
        model: ['8', 0],
        add_noise: 'disable',
        noise_seed: 0,
        steps,
        cfg,
        sampler_name: 'euler',
        scheduler: 'simple',
        positive: ['9', 0],
        negative: ['10', 0],
        latent_image: ['12', 0],
        start_at_step: splitStep,
        end_at_step: steps,
        return_with_leftover_noise: 'disable',
      },
    },
    '14': {
      class_type: 'VAEDecode',
      inputs: {
        samples: ['13', 0],
        vae: ['2', 0],
      },
    },
    '15': {
      class_type: 'CreateVideo',
      inputs: {
        images: ['14', 0],
        fps,
      },
    },
    '16': {
      class_type: 'SaveVideo',
      inputs: {
        video: ['15', 0],
        filename_prefix: prefix,
        format: 'mp4',
        codec: 'auto',
      },
    },
  };
}

// Genera un singolo clip video fotorealistico con Wan 2.2 14B via API locale di ComfyUI e salva l'MP4 in outPath.
export async function generateWanClip({
  positivePrompt,
  negativePrompt,
  outPath,
  ratio = '16:9',
  clipSeconds = 4.0,
  seed = Math.floor(Math.random() * 1e14),
  onProgress,
  timeoutMs = 900000,
}) {
  const dims = wanDimensions({ ratio, clipSeconds });
  const prefix = `ultron_${Date.now()}_${seed % 10000}`;
  const workflow = buildWan22Workflow({
    positivePrompt,
    negativePrompt,
    width: dims.width,
    height: dims.height,
    length: dims.length,
    fps: dims.fps,
    seed,
    prefix,
  });

  const clientId = `ultron-${Date.now()}`;
  const qRes = await fetch(`${COMFY_URL}/prompt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ prompt: workflow, client_id: clientId }),
  });
  if (!qRes.ok) {
    const txt = await qRes.text().catch(() => '');
    throw new Error(`ComfyUI rifiuta il workflow (HTTP ${qRes.status}): ${txt.slice(0, 300)}`);
  }
  const qJson = await qRes.json();
  if (qJson.node_errors && Object.keys(qJson.node_errors).length) {
    throw new Error(`Errore nodi ComfyUI: ${JSON.stringify(qJson.node_errors).slice(0, 300)}`);
  }
  const promptId = qJson.prompt_id;
  if (!promptId) throw new Error('ComfyUI non ha restituito prompt_id.');

  const t0 = Date.now();
  const deadline = t0 + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 2500));
    const elapsed = Math.round((Date.now() - t0) / 1000);
    if (onProgress) onProgress(`RTX 5070 Ti sta generando il clip 3D (${dims.width}x${dims.height}, ${dims.length} frame · ${elapsed}s)…`);

    let hist;
    try {
      const hr = await fetch(`${COMFY_URL}/history/${encodeURIComponent(promptId)}`, { signal: AbortSignal.timeout(10000) });
      if (!hr.ok) continue;
      hist = await hr.json();
    } catch { continue; }

    const entry = hist?.[promptId];
    if (!entry) continue;

    if (entry.status?.status_str === 'error') {
      const msgs = (entry.status.messages || []).map(m => JSON.stringify(m)).join(' ');
      throw new Error(`Errore generazione ComfyUI: ${msgs.slice(0, 350)}`);
    }

    const outputs = entry.outputs || {};
    let fileInfo = null;
    for (const nodeOut of Object.values(outputs)) {
      const list = nodeOut?.images || nodeOut?.videos || nodeOut?.gifs || [];
      const hit = list.find(x => x?.filename && /\.(mp4|webm|mov|mkv)$/i.test(x.filename));
      if (hit) { fileInfo = hit; break; }
    }
    if (!fileInfo && entry.status?.completed) {
      throw new Error('ComfyUI ha terminato il job ma non ha prodotto alcun file video MP4.');
    }
    if (fileInfo) {
      const qs = new URLSearchParams({
        filename: fileInfo.filename,
        subfolder: fileInfo.subfolder || '',
        type: fileInfo.type || 'output',
      });
      const vr = await fetch(`${COMFY_URL}/view?${qs.toString()}`, { signal: AbortSignal.timeout(60000) });
      if (!vr.ok) throw new Error(`Download clip da ComfyUI fallito (HTTP ${vr.status})`);
      const buf = Buffer.from(await vr.arrayBuffer());
      if (buf.length < 4096) throw new Error('Clip video restituito da ComfyUI vuoto.');
      await fsp.mkdir(path.dirname(outPath), { recursive: true });
      await fsp.writeFile(outPath, buf);
      return { ok: true, path: outPath, width: dims.width, height: dims.height, frames: dims.length, fps: dims.fps, seconds: elapsed };
    }
  }
  throw new Error('Timeout generazione clip ComfyUI.');
}
