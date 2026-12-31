// Reciprocal Rank Fusion (#37): combina piu' liste ordinate (FTS5, BM25, Embeddings)
// in un unico ranking ibrido robusto e privo di distorsioni di scala.
export function rrfMerge(lists = [], { k = 60, limit = 8 } = {}) {
  const scores = new Map();
  const items = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (let rank = 0; rank < list.length; rank++) {
      const it = list[rank];
      if (!it || !it.key) continue;
      scores.set(it.key, (scores.get(it.key) || 0) + 1 / (k + rank + 1));
      if (!items.has(it.key)) items.set(it.key, it);
    }
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, score]) => ({ ...items.get(key), rrfScore: Math.round(score * 10000) / 10000 }));
}
