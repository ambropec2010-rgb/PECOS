// Assistente Git locale (#78): riassume branch, file modificati, ultimi commit e bozza changelog.
import { execFile } from 'node:child_process';

function git(cwd, args) {
  return new Promise(resolve => {
    execFile('git', args, { cwd, windowsHide: true, timeout: 6000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ ok: !err, out: String(stdout || '').trim(), err: String(stderr || '').trim() });
    });
  });
}

export async function gitSummary(cwd, { limit = 10 } = {}) {
  const n = Math.max(1, Math.min(30, Math.round(Number(limit) || 10)));
  const [branch, status, log, stat] = await Promise.all([
    git(cwd, ['rev-parse', '--abbrev-ref', 'HEAD']),
    git(cwd, ['status', '--short']),
    git(cwd, ['log', `-n`, String(n), '--pretty=format:%h|%ad|%s', '--date=short']),
    git(cwd, ['diff', '--shortstat']),
  ]);
  if (!branch.ok) return { ok: false, error: 'Non è una repository Git valida.' };
  const commits = log.out ? log.out.split(/\r?\n/).map(line => {
    const [hash, date, ...rest] = line.split('|');
    return { hash, date, subject: rest.join('|') };
  }) : [];
  const changedFiles = status.out ? status.out.split(/\r?\n/).filter(Boolean) : [];
  const changelog = commits.map(c => `- ${c.date} (${c.hash}): ${c.subject}`).join('\n');
  return {
    ok: true,
    branch: branch.out,
    changedCount: changedFiles.length,
    changedFiles: changedFiles.slice(0, 40),
    diffStat: stat.out || 'nessuna modifica non committata',
    commits,
    changelog,
  };
}
