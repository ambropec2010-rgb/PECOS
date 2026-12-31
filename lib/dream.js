// Modalita' Dream / Manutenzione Notturna (#129): pulisce file temporanei, deduplica la memoria,
// aggiorna il backup cifrato, verifica la catena Audit SHA-256 e registra il report.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';
import { autoRepair } from './doctor.js';
import { dedupeFacts } from './memory-tools.js';
import { verifyAuditChain, appendAudit } from './audit.js';

const reportFile = memDir => path.join(memDir, 'dream-report.json');

export function lastDreamReport(memDir) {
  try { return JSON.parse(fs.readFileSync(reportFile(memDir), 'utf8')); }
  catch { return null; }
}

export async function runDreamCycle({ memDir, pluginsDir, ownerState, saveMemoryFn } = {}) {
  const startedAt = Date.now();
  const steps = [];

  // 1. Pulizia .tmp + backup cifrato forzato
  const rep = autoRepair({ memDir, pluginsDir });
  steps.push(...(rep.actions || []));

  // 2. Pulizia duplicati nei fatti della memoria
  if (ownerState && Array.isArray(ownerState.mem?.facts)) {
    const ded = dedupeFacts(ownerState.mem.facts);
    if (ded.removed > 0) {
      ownerState.mem.facts = ded.kept;
      if (typeof saveMemoryFn === 'function') saveMemoryFn(ownerState);
      steps.push(`Rimossi ${ded.removed} fatti duplicati in memoria`);
    } else {
      steps.push('Memoria gia pulita (0 duplicati)');
    }
  }

  // 3. Sincronizzazione embeddings semantici (best-effort)
  if (ownerState?.semantic) {
    try {
      const ok = await ownerState.semantic.sync(ownerState.mem?.facts || [], ownerState.journal || []);
      steps.push(ok ? 'Indice semantico sincronizzato' : 'Embeddings Ollama non attivi (saltato)');
    } catch {}
  }

  // 4. Verifica integrita' catena Audit SHA-256
  const chain = verifyAuditChain(memDir);
  steps.push(`Audit SHA-256: ${chain.intact ? 'integro' : 'ATTENZIONE alterato'} (${chain.entries} eventi)`);

  const report = {
    ok: true,
    at: Date.now(),
    durationMs: Date.now() - startedAt,
    auditIntact: chain.intact,
    steps,
  };
  try { writeJsonAtomicSync(reportFile(memDir), report); } catch {}
  appendAudit(memDir, { actor: 'system:dream', action: 'dream.cycle', target: 'maintenance', ok: true, detail: steps.join('; ') });
  return report;
}
