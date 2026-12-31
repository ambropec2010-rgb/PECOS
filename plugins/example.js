// Plugin di esempio per ULTRON (#99): aggiungi qualsiasi file .js in plugins/ per creare nuovi tool al volo!
export default {
  name: 'utilita',
  description: 'Plugin locale di esempio: calcolo rapido, numeri casuali e password sicure.',
  tools: [
    {
      name: 'genera_password',
      description: 'Genera una password casuale robusta (argomento opzionale: length, default 18)',
      async run({ length = 18 } = {}) {
        const crypto = await import('node:crypto');
        const len = Math.max(8, Math.min(64, Math.round(Number(length) || 18)));
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_';
        let out = '';
        for (let i = 0; i < len; i++) out += chars[crypto.randomInt(chars.length)];
        return { ok: true, password: out, length: len };
      },
    },
    {
      name: 'dado',
      description: 'Lancia un dado con N facce (argomento opzionale: sides, default 6)',
      async run({ sides = 6 } = {}) {
        const crypto = await import('node:crypto');
        const n = Math.max(2, Math.min(1000, Math.round(Number(sides) || 6)));
        return { ok: true, sides: n, value: crypto.randomInt(1, n + 1) };
      },
    },
  ],
};
