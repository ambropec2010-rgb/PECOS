// Sicurezza dei comandi: rilevamento comandi distruttivi/offuscati ed elenco comandi autorizzati.
// I comandi distruttivi o pericolosi non si possono aggiungere all'allowlist: chiedono sempre conferma.
import fs from 'node:fs';
import path from 'node:path';
import { writeJsonAtomicSync } from './atomic.js';

const FILE = dir => path.join(dir, 'command-allowlist.json');
const MAX = 200;

export const DANGEROUS_RE = new RegExp([
  // Unix / macOS distruttivi
  String.raw`\brm\s+(-\w+\s+)*(\/|~|\$HOME)(\/?\*?)?(\s|$)`,
  String.raw`\b(sudo|mkfs|shutdown|reboot|halt|poweroff)\b`,
  String.raw`\bdiskutil\s+(erase|zero|partition|reformat)`,
  String.raw`\bdd\b.*\bof=\/dev\/`,
  String.raw`:\(\)\s*\{`, // fork bomb
  String.raw`>\s*\/dev\/disk`,
  String.raw`\bcsrutil\b`,
  String.raw`\bchmod\s+(-[rR]\s+)?0?777\s+\/(\s|$)`,
  // Download + esecuzione diretta da rete (Unix e PowerShell)
  String.raw`\b(curl|wget)\b[^|;\n]*\|\s*(sh|bash|zsh|dash|ksh|pwsh|powershell)\b`,
  String.raw`\b(irm|iwr|Invoke-RestMethod|Invoke-WebRequest)\b[^|;\n]*\|\s*(iex|Invoke-Expression)\b`,
  // PowerShell offuscato o esecuzione dinamica arbitraria
  String.raw`(^|[\s;&|])-(?:e|ec|enc|enco|encod|encode|encoded|encodedcommand)\s+[A-Za-z0-9+/=]{12,}`,
  String.raw`\b(Invoke-Expression|iex)\b`,
  String.raw`\bSet-ExecutionPolicy\b[^;&|\n]*\b(Bypass|Unrestricted)\b`,
  String.raw`\bSet-MpPreference\b[^;&|\n]*-Disable`,
  // Windows distruttivi e privilege escalation
  String.raw`(^|[;&|]\s*)(format\s+[a-z]:|diskpart|bcdedit)`,
  String.raw`\bcipher\s+\/w|\bvssadmin\s+delete`,
  String.raw`\b(Stop-Computer|Restart-Computer|Clear-Disk|Format-Volume|Remove-Partition|Initialize-Disk)\b`,
  String.raw`\b(Remove-Item|rm|del|rd|rmdir|erase|ri)\b[^;|&]*\s['"]?([a-z]:\\?|\$env:(USERPROFILE|SystemRoot|windir|HOMEDRIVE)\\?|~\\?)['"]?(\s|$)`,
  String.raw`\breg(\.exe)?\s+delete\s+HKLM`,
  String.raw`\b(Start-Process\b.*-Verb\s+RunAs|runas)\b`,
  String.raw`\bnet(\.exe)?\s+user\b[^\n]*\/add\b`,
  String.raw`\btakeown\b[^\n]*\\windows\\|\bicacls\b[^\n]*\\windows\\`,
].join('|'), 'i');

export const isDangerousCommand = command => DANGEROUS_RE.test(String(command || ''));

export const normalizeCommand = c => String(c || '').trim().replace(/\s+/g, ' ');

export function loadAllowlist(dir) {
  try {
    const j = JSON.parse(fs.readFileSync(FILE(dir), 'utf8'));
    return Array.isArray(j) ? j.filter(x => typeof x === 'string') : [];
  } catch { return []; }
}

export const listAllowed = dir => loadAllowlist(dir);

function saveAllowlist(dir, list) {
  try {
    writeJsonAtomicSync(FILE(dir), list.slice(-MAX));
  } catch {}
}

export function isAllowed(dir, command) {
  const c = normalizeCommand(command);
  if (!c || isDangerousCommand(c)) return false;
  return loadAllowlist(dir).includes(c);
}

export function allowCommand(dir, command) {
  const c = normalizeCommand(command);
  if (!c || isDangerousCommand(c)) return null;
  const list = loadAllowlist(dir);
  if (!list.includes(c)) list.push(c);
  saveAllowlist(dir, list);
  return c;
}

export function removeAllowed(dir, command) {
  const c = normalizeCommand(command);
  const list = loadAllowlist(dir);
  const next = list.filter(x => x !== c);
  saveAllowlist(dir, next);
  return next.length !== list.length;
}
