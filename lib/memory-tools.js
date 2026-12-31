// Utility Memoria avanzate: Tag automatici (#36), Export Markdown/Obsidian (#38) e Pulizia duplicati (#39).

const TAG_RULES = [
  ['#youtube', /\b(youtube|short|video|canale|iscritt|miniatura|thumbnail)\b/i],
  ['#lavoro', /\b(lavoro|progetto|cliente|riunione|ufficio|codice|server|app)\b/i],
  ['#finanza', /\b(euro|soldi|spes|budget|fattur|banca|risparm|invest)\b/i],
  ['#viaggi', /\b(viagg|volo|treno|hotel|vacanz|roma|milano|parigi|giappone)\b/i],
  ['#salute', /\b(palestra|corsa|dieta|sonno|medic|salute|allenamento)\b/i],
  ['#preferenze', /\b(mi piace|adoro|odio|preferisco|tema|colore|musica|caffe|caffè)\b/i],
];

export function extractTags(text) {
  const explicit = (String(text || '').match(/#[a-z0-9àèéìòù_-]{2,24}/gi) || []).map(t => t.toLowerCase());
  const auto = [];
  for (const [tag, re] of TAG_RULES) if (re.test(String(text || ''))) auto.push(tag);
  return [...new Set([...explicit, ...auto])];
}

export function dedupeFacts(facts = []) {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const seen = new Map();
  for (const f of facts) {
    if (!f || !f.text) continue;
    const key = norm(f.text);
    if (!key) continue;
    // Tiene la versione più recente dello stesso fatto.
    const prev = seen.get(key);
    if (!prev || (f.time || 0) >= (prev.time || 0)) seen.set(key, { ...f, tags: extractTags(f.text) });
  }
  const kept = [...seen.values()];
  return { kept, removed: Math.max(0, facts.length - kept.length) };
}

export function exportObsidianMarkdown({ facts = [], journal = [], bookmarks = [] } = {}) {
  const lines = [
    '---',
    'title: ULTRON Memoria & Diario',
    `exported: ${new Date().toISOString()}`,
    'tags: [ultron, memoria, ai]',
    '---',
    '',
    '# Memoria ULTRON',
    '',
    '## Fatti ricordati',
  ];
  for (const f of facts) {
    const tags = extractTags(f.text).join(' ');
    lines.push(`- ${f.text}${tags ? ` ${tags}` : ''}`);
  }
  if (bookmarks.length) {
    lines.push('', '## Segnalibri ★');
    for (const b of bookmarks) lines.push(`- **${b.who === 'user' ? 'Tu' : 'ULTRON'}**: ${b.text}`);
  }
  if (journal.length) {
    lines.push('', '## Diario delle conversazioni');
    for (const j of journal) {
      const day = j.from ? new Date(j.from).toISOString().slice(0, 10) : '';
      lines.push(`### ${day || 'Nota'}`, String(j.summary || '').trim(), '');
    }
  }
  return lines.join('\n') + '\n';
}
