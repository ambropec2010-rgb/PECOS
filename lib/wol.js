// Wake-on-LAN (#85): costruisce e invia un Magic Packet UDP (6x0xFF + 16xMAC) puro Node.js.
import dgram from 'node:dgram';

const MAC_RE = /^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i;

export function buildMagicPacket(mac) {
  const clean = String(mac || '').trim();
  if (!MAC_RE.test(clean)) return null;
  const bytes = clean.split(/[:-]/).map(h => parseInt(h, 16));
  const buf = Buffer.alloc(6 + 16 * 6);
  buf.fill(0xff, 0, 6);
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 6; j++) buf[6 + i * 6 + j] = bytes[j];
  }
  return buf;
}

export function sendWakeOnLan(mac, { address = '255.255.255.255', port = 9 } = {}) {
  const packet = buildMagicPacket(mac);
  if (!packet) return Promise.resolve({ ok: false, error: 'Indirizzo MAC non valido (usa AA:BB:CC:DD:EE:FF).' });
  return new Promise(resolve => {
    const sock = dgram.createSocket('udp4');
    sock.on('error', e => { try { sock.close(); } catch {} resolve({ ok: false, error: e.message }); });
    sock.bind(() => {
      try { sock.setBroadcast(true); } catch {}
      sock.send(packet, 0, packet.length, Number(port) || 9, address, err => {
        try { sock.close(); } catch {}
        resolve(err ? { ok: false, error: err.message } : { ok: true, mac: String(mac).toUpperCase(), address, port: Number(port) || 9 });
      });
    });
  });
}
