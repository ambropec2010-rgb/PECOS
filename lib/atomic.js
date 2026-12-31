// Scritture atomiche su disco: scrive prima un file temporaneo nella stessa cartella
// e poi lo rinomina, evitando file JSON troncati o corrotti in caso di crash o riavvio.
import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

function tempPathFor(filePath) {
  const dir = path.dirname(filePath);
  const base = path.basename(filePath);
  return path.join(dir, `.${base}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`);
}

function renameWithRetrySync(tmp, target) {
  for (let i = 0; i < 4; i++) {
    try {
      fs.renameSync(tmp, target);
      return;
    } catch (e) {
      if ((e.code === 'EPERM' || e.code === 'EBUSY' || e.code === 'EACCES') && i < 3) {
        try {
          fs.copyFileSync(tmp, target);
          fs.rmSync(tmp, { force: true });
          return;
        } catch { /* riprova */ }
      } else {
        throw e;
      }
    }
  }
}

export function writeFileAtomicSync(filePath, content, options = 'utf8') {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = tempPathFor(filePath);
  try {
    fs.writeFileSync(tmp, content, options);
    renameWithRetrySync(tmp, filePath);
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }); } catch {}
    throw e;
  }
}

export function writeJsonAtomicSync(filePath, value, opts = {}) {
  const space = opts.space !== undefined ? opts.space : 2;
  const writeOpts = opts.mode ? { encoding: 'utf8', mode: opts.mode } : 'utf8';
  writeFileAtomicSync(filePath, JSON.stringify(value, null, space), writeOpts);
}

export async function writeFileAtomic(filePath, content, options = 'utf8') {
  const dir = path.dirname(filePath);
  await fsp.mkdir(dir, { recursive: true });
  const tmp = tempPathFor(filePath);
  try {
    await fsp.writeFile(tmp, content, options);
    try {
      await fsp.rename(tmp, filePath);
    } catch (e) {
      if (e.code === 'EPERM' || e.code === 'EBUSY' || e.code === 'EACCES') {
        await fsp.copyFile(tmp, filePath);
        await fsp.rm(tmp, { force: true });
      } else throw e;
    }
  } catch (e) {
    try { await fsp.rm(tmp, { force: true }); } catch {}
    throw e;
  }
}

export async function writeJsonAtomic(filePath, value, opts = {}) {
  const space = opts.space !== undefined ? opts.space : 2;
  const writeOpts = opts.mode ? { encoding: 'utf8', mode: opts.mode } : 'utf8';
  await writeFileAtomic(filePath, JSON.stringify(value, null, space), writeOpts);
}
