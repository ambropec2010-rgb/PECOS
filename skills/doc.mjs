// Genera l'elenco completo delle skill in Markdown (con stato e motivo).
// Uso: node skills/doc.mjs > docs/skills-elenco.md
import { SKILLS } from './catalog.js';
import { statusOf } from './registry.js';

const STATUS_LABEL = { funzionante: 'funzionante', parziale: 'parziale', non_fattibile: 'non fattibile', da_fare: 'da fare' };
const out = [];
out.push(`# Elenco completo delle skill (1-${SKILLS.length})`);
out.push('');
out.push('Generato da `skills/catalog.js`. Stato al momento di questa fase:');
out.push('');
const counts = {};
for (const s of SKILLS) { const st = statusOf(s); counts[st] = (counts[st] || 0) + 1; }
out.push(`- Funzionanti: ${counts.funzionante || 0}`);
out.push(`- Parziali: ${counts.parziale || 0}`);
out.push(`- Non fattibili: ${counts.non_fattibile || 0}`);
out.push(`- Da fare (fattibili, non ancora implementate): ${counts.da_fare || 0}`);
out.push('');
out.push('Legenda: **funzionante** = pronta e testata; **parziale** = si può fare solo in parte o con limiti; **non fattibile** = non si può fare con API ufficiali o regole di sicurezza; **da fare** = fattibile, ancora da implementare.');
out.push('');
let cat = null;
for (const s of SKILLS) {
  if (s.category !== cat) {
    cat = s.category;
    out.push('');
    out.push(`## ${s.categoryLabel}`);
    out.push('');
    out.push('| # | Skill | Permesso | Stato | Motivo / nota |');
    out.push('|---:|---|---|---|---|');
  }
  const st = statusOf(s);
  const note = s.note || (st === 'da_fare' ? 'fattibile, da implementare' : '');
  out.push(`| ${s.n} | ${s.title} (\`${s.id}\`) | ${s.perm} | ${STATUS_LABEL[st] || st} | ${note} |`);
}
console.log(out.join('\n'));
