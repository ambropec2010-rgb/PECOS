// Categoria Sistema: letture vere di CPU, RAM, disco e rete.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import { execFile } from 'node:child_process';

const run = (cmd, args, timeout = 6000) => new Promise(res => {
  execFile(cmd, args, { timeout, windowsHide: true }, (e, out) => res({ ok: !e, out: String(out || '') }));
});

const gb = b => Math.round((b / 2 ** 30) * 10) / 10;
const pct = n => Math.round(n * 1000) / 10;

function cpuInfo() {
  const cpus = os.cpus() || [];
  const load = os.loadavg()[0];
  const model = cpus[0]?.model || 'CPU';
  return {
    model, cores: cpus.length, load: Math.round(load * 100) / 100, loadPerCore: Math.round((load / Math.max(1, cpus.length)) * 100) / 100,
    speedMHz: cpus[0]?.speed || null, uptimeHours: Math.round((os.uptime() / 3600) * 10) / 10,
  };
}

function ramInfo() {
  const total = os.totalmem(), free = os.freemem(), used = total - free;
  return { totalGB: gb(total), freeGB: gb(free), usedGB: gb(used), usedPct: pct(used / total) };
}

async function diskInfo() {
  try {
    const st = await fsp.statfs(os.homedir());
    const total = st.blocks * st.bsize, free = st.bavail * st.bsize;
    return { totalGB: gb(total), freeGB: gb(free), usedGB: gb(total - free), usedPct: pct(1 - free / total) };
  } catch { return null; }
}

async function netInfo() {
  const nets = Object.entries(os.networkInterfaces()).flatMap(([name, list]) =>
    (list || []).filter(a => a.family === 'IPv4' && !a.internal).map(a => ({ name, address: a.address })));
  let wifi = null, connected = nets.length > 0 ? null : false;
  if (process.platform === 'win32') {
    const r = await run('netsh', ['wlan', 'show', 'interfaces']);
    if (r.ok) {
      const state = (r.out.match(/State\s*:\s*(.+)/i) || r.out.match(/Stato\s*:\s*(.+)/))?.[1]?.trim();
      const ssid = (r.out.match(/^\s*SSID\s*:\s*(.+)$/mi) || [])[1]?.trim();
      wifi = { state: state || null, ssid: ssid || null };
      connected = connected === null ? /connected|connesso/i.test(state || '') : connected;
    }
  } else {
    const r = await run('networksetup', ['-getairportnetwork', 'en0']);
    const ssid = r.ok ? (r.out.match(/Current Wi-Fi Network:\s*(.+)/) || [])[1]?.trim() : null;
    wifi = { state: ssid ? 'connected' : null, ssid: ssid || null };
    connected = connected === null ? !!ssid : connected;
  }
  if (connected === null) connected = nets.length > 0;
  return { interfaces: nets, wifi, online: connected };
}

const OBJECTS = {
  cpu: {
    async read() {
      const d = cpuInfo();
      return { ...d, message: `CPU ${d.model}, ${d.cores} core, carico ${d.load} (${Math.round(d.loadPerCore * 100)}% per core), acceso da ${d.uptimeHours} ore` };
    },
  },
  ram: {
    async read() {
      const d = ramInfo();
      return { ...d, message: `RAM: ${d.usedGB} GB usati su ${d.totalGB} GB (${d.usedPct}%), liberi ${d.freeGB} GB` };
    },
  },
  disco: {
    async read() {
      const d = await diskInfo();
      if (!d) return { ok: false, error: 'Spazio su disco non leggibile in questa cartella' };
      return { ...d, message: `Disco: ${d.freeGB} GB liberi su ${d.totalGB} GB (${d.usedPct}% occupato)` };
    },
  },
  rete_wifi: {
    async read() {
      const d = await netInfo();
      const ifs = d.interfaces.map(x => `${x.name} ${x.address}`).join(', ') || 'nessuna interfaccia attiva';
      const w = d.wifi?.ssid ? ` Wi-Fi: ${d.wifi.ssid}.` : '';
      return { ...d, message: `Rete ${d.online ? 'collegata' : 'non collegata'}: ${ifs}.${w}` };
    },
  },
};

function wrap(object, action) {
  return async ({ args }) => {
    const def = OBJECTS[object];
    if (!def) return { ok: false, error: `Oggetto ${object} non supportato` };
    const r = await def.read(args || {});
    if (r && r.ok === false) return r;
    const stamp = new Date().toLocaleString('it-IT');
    if (action === 'report') return { ok: true, ...r, message: `Report ${object} · ${stamp}: ${r.message}` };
    if (action === 'diagnostica') return { ok: true, ...r, message: `Diagnostica ${object}: ${r.message}` };
    if (action === 'monitora') return { ok: true, ...r, message: `Monitoraggio ${object}: ${r.message}` };
    return { ok: true, ...r };
  };
}

export const handlers = {};
for (const object of Object.keys(OBJECTS)) {
  for (const action of ['controlla', 'monitora', 'diagnostica', 'report']) {
    handlers[`sistema.${action}.${object}`] = wrap(object, action);
  }
}
