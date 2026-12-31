// Modalita' Gaming / Non disturbare automatica (#49): rileva giochi comuni attivi su Windows o toggle manuale.
import { execFile } from 'node:child_process';

const GAME_PROCS = new Set([
  'fortniteclient-win64-shipping', 'valorant-win64-shipping', 'cs2', 'gta5', 'cyberpunk2077',
  'eldenring', 'league of legends', 'r5apex', 'cod', 'minecraft.windows', 'javaw', 'rocketleague',
  'fc24', 'fc25', 'overwatch', 'dota2', 'bf2042', 'destiny2', 'robloxplayerbeta',
]);

let manualOn = false;
let detectedGame = '';

export function setGamingManual(on) {
  manualOn = !!on;
  return gamingStatus();
}

export function gamingStatus() {
  return {
    active: manualOn || !!detectedGame,
    manual: manualOn,
    detectedGame: detectedGame || null,
  };
}

export function detectGamesOnce() {
  if (process.platform !== 'win32') return Promise.resolve(gamingStatus());
  return new Promise(resolve => {
    execFile('powershell', ['-NoProfile', '-Command', '(Get-Process).ProcessName -join "`n"'], { windowsHide: true, timeout: 2500 }, (err, out) => {
      if (!err && out) {
        const names = String(out).toLowerCase().split(/\r?\n/).map(s => s.trim());
        detectedGame = names.find(n => GAME_PROCS.has(n)) || '';
      }
      resolve(gamingStatus());
    });
  });
}
