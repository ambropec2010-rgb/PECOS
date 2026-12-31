// Installer automatico e resiliente per ULTRON Studio Cinema 3D (ComfyUI + Wan 2.2 14B su RTX 5070 Ti).
// Scarica un file alla volta con ripresa automatica (-C -) e timeout anti-stallo, estrae ComfyUI Portable,
// installa il nodo ComfyUI-GGUF e configura extra_model_paths.yaml.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.env.ULTRON_COMFY_ROOT || 'D:\\UltronComfy';
const PORTABLE = path.join(ROOT, 'ComfyUI_windows_portable');
const MODELS = path.join(ROOT, 'models');
const ARCHIVE = path.join(ROOT, 'ComfyUI_windows_portable_nvidia.7z');

const FILES = [
  {
    label: 'ComfyUI Windows Portable NVIDIA (v0.50.0)',
    url: 'https://github.com/Comfy-Org/ComfyUI/releases/download/v0.50.0/ComfyUI_windows_portable_nvidia.7z',
    dest: ARCHIVE,
    minBytes: 1_900_000_000,
    skipIfExtracted: path.join(PORTABLE, 'ComfyUI', 'main.py'),
  },
  {
    label: 'Wan 2.1 VAE (per Wan 2.2 14B)',
    url: 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/vae/wan_2.1_vae.safetensors',
    dest: path.join(MODELS, 'vae', 'wan_2.1_vae.safetensors'),
    exactBytes: 253815318,
  },
  {
    label: 'LightX2V 4-step LoRA (HighNoise)',
    url: 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/loras/wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors',
    dest: path.join(MODELS, 'loras', 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_high_noise.safetensors'),
    exactBytes: 1226977424,
  },
  {
    label: 'LightX2V 4-step LoRA (LowNoise)',
    url: 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/loras/wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors',
    dest: path.join(MODELS, 'loras', 'wan2.2_t2v_lightx2v_4steps_lora_v1.1_low_noise.safetensors'),
    exactBytes: 1226977424,
  },
  {
    label: 'UMT5-XXL Text Encoder (FP8)',
    url: 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors',
    dest: path.join(MODELS, 'text_encoders', 'umt5_xxl_fp8_e4m3fn_scaled.safetensors'),
    exactBytes: 6735906897,
  },
  {
    label: 'Wan 2.2 T2V-A14B HighNoise (Q4_K_M GGUF)',
    url: 'https://huggingface.co/QuantStack/Wan2.2-T2V-A14B-GGUF/resolve/main/HighNoise/Wan2.2-T2V-A14B-HighNoise-Q4_K_M.gguf',
    dest: path.join(MODELS, 'unet', 'Wan2.2-T2V-A14B-HighNoise-Q4_K_M.gguf'),
    exactBytes: 9650090496,
  },
  {
    label: 'Wan 2.2 T2V-A14B LowNoise (Q4_K_M GGUF)',
    url: 'https://huggingface.co/QuantStack/Wan2.2-T2V-A14B-GGUF/resolve/main/LowNoise/Wan2.2-T2V-A14B-LowNoise-Q4_K_M.gguf',
    dest: path.join(MODELS, 'unet', 'Wan2.2-T2V-A14B-LowNoise-Q4_K_M.gguf'),
    exactBytes: 9650090496,
  },
];

function sizeOf(p) {
  try { return fs.statSync(p).size; } catch { return 0; }
}

function isDone(item) {
  if (item.skipIfExtracted && fs.existsSync(item.skipIfExtracted)) return true;
  const sz = sizeOf(item.dest);
  if (item.exactBytes) return sz === item.exactBytes;
  if (item.minBytes) return sz >= item.minBytes;
  return sz > 0;
}

function downloadFile(item) {
  if (isDone(item)) {
    console.log(`[OK] Gia presente: ${item.label}`);
    return;
  }
  fs.mkdirSync(path.dirname(item.dest), { recursive: true });
  for (let attempt = 1; attempt <= 25; attempt++) {
    const curMB = (sizeOf(item.dest) / 1024 / 1024).toFixed(1);
    console.log(`[DL] ${item.label} (tentativo ${attempt}, gia scaricati ${curMB} MB)...`);
    const r = spawnSync('curl.exe', [
      '-L', '-C', '-', '--fail',
      '--connect-timeout', '20',
      '--speed-limit', '20000',
      '--speed-time', '25',
      '--retry', '3',
      '-#',
      '-o', item.dest,
      item.url,
    ], { stdio: 'inherit', windowsHide: true });
    if (isDone(item)) {
      console.log(`[OK] Completato: ${item.label}`);
      return;
    }
    if (r.status === 33 || (item.exactBytes && sizeOf(item.dest) > item.exactBytes)) {
      console.log('[WARN] File parziale incoerente, ricomincio da capo...');
      try { fs.unlinkSync(item.dest); } catch {}
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
  }
  throw new Error(`Download fallito dopo 25 tentativi: ${item.label}`);
}

function extractComfy() {
  const mainPy = path.join(PORTABLE, 'ComfyUI', 'main.py');
  if (fs.existsSync(mainPy)) {
    console.log('[OK] ComfyUI gia estratto.');
    return;
  }
  console.log('[EXTRACT] Estraggo ComfyUI Portable in', ROOT, '...');
  const r = spawnSync('tar.exe', ['-xf', ARCHIVE, '-C', ROOT], { stdio: 'inherit', windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(mainPy)) {
    throw new Error(`Estrazione ComfyUI fallita (codice ${r.status}).`);
  }
  console.log('[OK] ComfyUI estratto con successo.');
}

function installGgufNode() {
  const customDir = path.join(PORTABLE, 'ComfyUI', 'custom_nodes');
  const ggufDir = path.join(customDir, 'ComfyUI-GGUF');
  fs.mkdirSync(customDir, { recursive: true });
  if (!fs.existsSync(path.join(ggufDir, 'nodes.py'))) {
    console.log('[NODE] Clono city96/ComfyUI-GGUF...');
    const c = spawnSync('git', ['clone', '--depth', '1', 'https://github.com/city96/ComfyUI-GGUF.git', ggufDir], { stdio: 'inherit', windowsHide: true });
    if (c.status !== 0) throw new Error('Clone ComfyUI-GGUF fallito.');
  } else {
    console.log('[OK] ComfyUI-GGUF gia clonato.');
  }
  const py = path.join(PORTABLE, 'python_embeded', 'python.exe');
  const req = path.join(ggufDir, 'requirements.txt');
  console.log('[PIP] Installo dipendenze ComfyUI-GGUF (gguf, sentencepiece, protobuf)...');
  const p = spawnSync(py, ['-s', '-m', 'pip', 'install', '--no-warn-script-location', '-r', req, 'gguf'], { stdio: 'inherit', windowsHide: true });
  if (p.status !== 0) throw new Error('Installazione dipendenze ComfyUI-GGUF fallita.');
  console.log('[OK] Dipendenze ComfyUI-GGUF pronte.');
}

function writeExtraPaths() {
  const yamlPath = path.join(PORTABLE, 'ComfyUI', 'extra_model_paths.yaml');
  const base = MODELS.replace(/\\/g, '/');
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
  console.log('[OK] Configurato extra_model_paths.yaml ->', base);
}

const mode = process.argv[2] || 'all';
console.log(`=== ULTRON Studio Cinema 3D Setup (${mode}) ===`);
if (mode === 'comfy' || mode === 'all') {
  downloadFile(FILES[0]);
  extractComfy();
  installGgufNode();
  writeExtraPaths();
}
if (mode === 'models' || mode === 'all') {
  for (const item of FILES.slice(1)) downloadFile(item);
}
console.log('=== SETUP COMPLETATO CON SUCCESSO ===');
