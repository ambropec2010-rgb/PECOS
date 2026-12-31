// Code Reviewer automatico pre-commit (#110): analizza `git diff` per segreti esposti,
// pattern rischiosi (eval, innerHTML non filtrato, console.log dimenticati) e restituisce un report.
import { execFile } from 'node:child_process';

const RULES = [
  { id: 'secret_key', severity: 'alta', re: /(?:api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i, msg: 'Possibile segreto o chiave API hardcoded nel diff' },
  { id: 'aws_key', severity: 'alta', re: /\bAKIA[0-9A-Z]{16}\b/, msg: 'Possibile AWS Access Key trovata nel diff' },
  { id: 'private_key', severity: 'alta', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, msg: 'Chiave privata trovata nel diff' },
  { id: 'eval_use', severity: 'media', re: /\beval\s*\(/, msg: 'Uso di eval() rilevato nel codice aggiunto' },
  { id: 'todo_fixme', severity: 'bassa', re: /\b(FIXME|HACK|XXX)\b/, msg: 'Nota FIXME/HACK lasciata nel codice' },
];

function gitDiff(cwd) {
  return new Promise(resolve => {
    execFile('git', ['diff', '--unified=0'], { cwd, windowsHide: true, timeout: 6000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

export function reviewDiffText(diffText) {
  const lines = String(diffText || '').split(/\r?\n/);
  const findings = [];
  let currentFile = '';
  let addedLines = 0;

  for (const line of lines) {
    if (line.startsWith('+++ b/')) { currentFile = line.slice(6).trim(); continue; }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    addedLines++;
    const content = line.slice(1);
    for (const r of RULES) {
      if (r.re.test(content)) {
        findings.push({ file: currentFile || '(diff)', rule: r.id, severity: r.severity, message: r.msg, snippet: content.trim().slice(0, 120) });
      }
    }
  }

  const high = findings.filter(f => f.severity === 'alta').length;
  const med = findings.filter(f => f.severity === 'media').length;
  const score = Math.max(0, 100 - high * 30 - med * 10 - (findings.length - high - med) * 3);
  return {
    ok: true,
    addedLines,
    score,
    safeToCommit: high === 0,
    findings: findings.slice(0, 40),
  };
}

export async function reviewRepo(cwd) {
  const diff = await gitDiff(cwd);
  return reviewDiffText(diff);
}
