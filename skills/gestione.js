// Categoria "Gestione Ultron". Per ora solo la skill di prova che mostra il catalogo.
export const handlers = {
  async 'gestione.mostra.elenco_skill'({ args, api }) {
    const rows = api.list(args && args.categoria ? { category: String(args.categoria) } : undefined);
    if (!rows.length) return { ok: false, error: 'Nessuna skill trovata per questa categoria' };
    const counts = {};
    for (const r of rows) counts[r.status] = (counts[r.status] || 0) + 1;
    const parts = Object.entries(counts).map(([k, v]) => `${v} ${k.replace('_', ' ')}`).join(', ');
    // Prima quelle funzionanti, poi le parziali, poi le altre: cosi' l'elenco utile sta in cima.
    const order = { funzionante: 0, parziale: 1, da_fare: 2, non_fattibile: 3 };
    const sorted = rows.slice().sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || a.n - b.n);
    return {
      ok: true,
      total: rows.length,
      counts,
      working: counts.funzionante || 0,
      message: `${rows.length} skill nel catalogo: ${parts}. In cima trovi le ${counts.funzionante || 0} funzionanti.`,
      skills: sorted.slice(0, 60).map(r => ({ id: r.id, title: r.title, status: r.status })),
    };
  },
};
