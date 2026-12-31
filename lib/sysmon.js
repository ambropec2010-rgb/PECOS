// Monitoraggio hardware avanzato (#46): GPU/VRAM (NVIDIA/WMI), dischi per unità e processi più pesanti.
// Zero dipendenze esterne, cache breve di 5s per non caricare mai la CPU.
import os from 'node:os';
import { execFile } from 'node:child_process';

const IS_WIN = process.platform === 'win32';
let cache = null;
let cacheAt = 0;

function run(cmd, args, timeout = 4000) {
  return new Promise(resolve => {
    execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 2 * 1024 * 1024 }, (err, stdout) => {
      resolve({ ok: !err, out: String(stdout || '').trim() });
    });
  });
}

async function getGpu() {
  // 1. NVIDIA (dati precisi di VRAM usata/totale, temperatura e utilizzo).
  const nv = await run('nvidia-smi', ['--query-gpu=name,memory.used,memory.total,temperature.gpu,utilization.gpu', '--format=csv,noheader,nounits'], 2500);
  if (nv.ok && nv.out) {
    const line = nv.out.split(/\r?\n/)[0];
    const [name, used, total, temp, util] = line.split(',').map(s => s.trim());
    if (name && total) {
      return {
        name,
        vramUsedMB: Number(used) || 0,
        vramTotalMB: Number(total) || 0,
        tempC: Number(temp) || null,
        utilPct: Number(util) || 0,
        vendor: 'nvidia',
      };
    }
  }
  // 2. Fallback Windows WMI (AMD / Intel / generica).
  if (IS_WIN) {
    const ps = await run('powershell', [
      '-NoProfile', '-Command',
      'Get-CimInstance Win32_VideoController | Select-Object -First 1 Name,AdapterRAM | ConvertTo-Json -Compress',
    ], 3500);
    if (ps.ok && ps.out) {
      try {
        const j = JSON.parse(ps.out);
        if (j && j.Name) {
          return {
            name: String(j.Name),
            vramUsedMB: null,
            vramTotalMB: j.AdapterRAM ? Math.round(Number(j.AdapterRAM) / 1048576) : null,
            tempC: null,
            utilPct: null,
            vendor: 'wmi',
          };
        }
      } catch {}
    }
  }
  return null;
}

async function getDisks() {
  if (IS_WIN) {
    const ps = await run('powershell', [
      '-NoProfile', '-Command',
      'Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Used -ne $null -and ($_.Used + $_.Free) -gt 0 } | ForEach-Object { [PSCustomObject]@{ name=$_.Name + ":"; freeGB=[math]::Round($_.Free/1GB,1); totalGB=[math]::Round(($_.Used+$_.Free)/1GB,1) } } | ConvertTo-Json -Compress',
    ], 3500);
    if (ps.ok && ps.out) {
      try {
        const raw = JSON.parse(ps.out);
        const list = Array.isArray(raw) ? raw : [raw];
        return list.filter(d => d && d.name).map(d => ({
          name: String(d.name),
          freeGB: Number(d.freeGB) || 0,
          totalGB: Number(d.totalGB) || 0,
          usedPct: d.totalGB ? Math.round(((d.totalGB - d.freeGB) / d.totalGB) * 100) : 0,
        }));
      } catch {}
    }
  } else {
    const df = await run('df', ['-kP', '/'], 2500);
    if (df.ok && df.out) {
      const parts = df.out.split(/\r?\n/)[1]?.trim().split(/\s+/);
      if (parts && parts.length >= 5) {
        const totalGB = Math.round((Number(parts[1]) / 1048576) * 10) / 10;
        const freeGB = Math.round((Number(parts[3]) / 1048576) * 10) / 10;
        return [{ name: '/', freeGB, totalGB, usedPct: parseInt(parts[4], 10) || 0 }];
      }
    }
  }
  return [];
}

async function getTopProcesses() {
  if (!IS_WIN) return [];
  const ps = await run('powershell', [
    '-NoProfile', '-Command',
    'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 5 ProcessName,@{n="ramMB";e={[math]::Round($_.WorkingSet64/1MB)}} | ConvertTo-Json -Compress',
  ], 3500);
  if (!ps.ok || !ps.out) return [];
  try {
    const raw = JSON.parse(ps.out);
    return (Array.isArray(raw) ? raw : [raw]).filter(p => p && p.ProcessName).map(p => ({
      name: String(p.ProcessName),
      ramMB: Number(p.ramMB) || 0,
    }));
  } catch { return []; }
}

export async function hardwareSnapshot({ force = false } = {}) {
  const now = Date.now();
  if (!force && cache && now - cacheAt < 5000) return cache;
  const totalRamGB = Math.round((os.totalmem() / 1073741824) * 10) / 10;
  const freeRamGB = Math.round((os.freemem() / 1073741824) * 10) / 10;
  const [gpu, disks, topProcs] = await Promise.all([getGpu(), getDisks(), getTopProcesses()]);
  cache = {
    at: now,
    ram: {
      totalGB: totalRamGB,
      freeGB: freeRamGB,
      usedGB: Math.round((totalRamGB - freeRamGB) * 10) / 10,
      usedPct: totalRamGB ? Math.round(((totalRamGB - freeRamGB) / totalRamGB) * 100) : 0,
    },
    cores: os.cpus().length,
    gpu,
    disks,
    topProcs,
  };
  cacheAt = now;
  return cache;
}
