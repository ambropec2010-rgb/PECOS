// Storage SQLite locale con ricerca full-text FTS5 (usa node:sqlite integrato in Node 22.5+, zero dipendenze).
// Se node:sqlite non e' disponibile (es. Node 20), degrada automaticamente in no-op senza rompere nulla:
// i file JSON/JSONL esistenti continuano a funzionare esattamente come prima.
import fs from 'node:fs';
import path from 'node:path';

let sqliteMod = null;
try {
  sqliteMod = await import('node:sqlite');
} catch {
  sqliteMod = null;
}

export const sqliteAvailable = () => !!(sqliteMod && sqliteMod.DatabaseSync);

function toFtsQuery(query) {
  const words = (String(query || '').toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 8);
  if (!words.length) return '';
  return words.map(w => `"${w.replace(/"/g, '')}"*`).join(' OR ');
}

export class UltronDb {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'ultron.db');
    this.db = null;
    this.fts = false;
    this.enabled = false;
    this.open();
  }

  open() {
    if (!sqliteAvailable()) return;
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      this.db = new sqliteMod.DatabaseSync(this.file);
      this.db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          t INTEGER NOT NULL,
          role TEXT NOT NULL,
          text TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_messages_t ON messages(t);

        CREATE TABLE IF NOT EXISTS facts (
          id INTEGER PRIMARY KEY,
          text TEXT NOT NULL,
          time INTEGER NOT NULL,
          expires_at INTEGER
        );

        CREATE TABLE IF NOT EXISTS journal (
          t INTEGER PRIMARY KEY,
          from_t INTEGER NOT NULL,
          to_t INTEGER NOT NULL,
          summary TEXT NOT NULL
        );
      `);
      try {
        this.db.exec(`
          CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
            text, content='messages', content_rowid='id', tokenize='unicode61'
          );
          CREATE TRIGGER IF NOT EXISTS messages_ai AFTER INSERT ON messages BEGIN
            INSERT INTO messages_fts(rowid, text) VALUES (new.id, new.text);
          END;
          CREATE TRIGGER IF NOT EXISTS messages_ad AFTER DELETE ON messages BEGIN
            INSERT INTO messages_fts(messages_fts, rowid, text) VALUES ('delete', old.id, old.text);
          END;
        `);
        this.fts = true;
      } catch {
        this.fts = false;
      }
      this.enabled = true;
    } catch {
      this.db = null;
      this.enabled = false;
    }
  }

  // Importa una volta sola lo storico JSONL/JSON esistente se il DB e' ancora vuoto.
  seedFromLegacy({ log = [], facts = [], journal = [] } = {}) {
    if (!this.enabled) return;
    try {
      const mCount = this.db.prepare('SELECT COUNT(*) AS c FROM messages').get().c;
      if (mCount === 0 && log.length) {
        const ins = this.db.prepare('INSERT INTO messages(t, role, text) VALUES (?, ?, ?)');
        this.db.exec('BEGIN');
        try {
          for (const e of log) {
            if (e && e.text) ins.run(Number(e.t) || 0, String(e.role || 'user'), String(e.text));
          }
          this.db.exec('COMMIT');
        } catch (err) { this.db.exec('ROLLBACK'); throw err; }
      }
      const fCount = this.db.prepare('SELECT COUNT(*) AS c FROM facts').get().c;
      if (fCount === 0 && facts.length) {
        const ins = this.db.prepare('INSERT OR REPLACE INTO facts(id, text, time, expires_at) VALUES (?, ?, ?, ?)');
        for (const f of facts) {
          if (f && f.text) ins.run(Number(f.id) || 0, String(f.text), Number(f.time) || Date.now(), f.expiresAt ? Number(f.expiresAt) : null);
        }
      }
      const jCount = this.db.prepare('SELECT COUNT(*) AS c FROM journal').get().c;
      if (jCount === 0 && journal.length) {
        const ins = this.db.prepare('INSERT OR REPLACE INTO journal(t, from_t, to_t, summary) VALUES (?, ?, ?, ?)');
        for (const j of journal) {
          if (j && j.summary) ins.run(Number(j.t) || Number(j.from) || Date.now(), Number(j.from) || 0, Number(j.to) || 0, String(j.summary));
        }
      }
    } catch { /* fallback ai file JSON */ }
  }

  addMessage(e) {
    if (!this.enabled || !e || !e.text) return;
    try {
      this.db.prepare('INSERT INTO messages(t, role, text) VALUES (?, ?, ?)').run(
        Number(e.t) || Date.now(), String(e.role || 'user'), String(e.text),
      );
    } catch {}
  }

  syncFacts(facts = []) {
    if (!this.enabled) return;
    try {
      this.db.exec('BEGIN');
      this.db.exec('DELETE FROM facts');
      const ins = this.db.prepare('INSERT OR REPLACE INTO facts(id, text, time, expires_at) VALUES (?, ?, ?, ?)');
      for (const f of facts) {
        if (f && f.text) ins.run(Number(f.id) || 0, String(f.text), Number(f.time) || Date.now(), f.expiresAt ? Number(f.expiresAt) : null);
      }
      this.db.exec('COMMIT');
    } catch { try { this.db.exec('ROLLBACK'); } catch {} }
  }

  addJournal(entry) {
    if (!this.enabled || !entry || !entry.summary) return;
    try {
      this.db.prepare('INSERT OR REPLACE INTO journal(t, from_t, to_t, summary) VALUES (?, ?, ?, ?)').run(
        Number(entry.t) || Date.now(), Number(entry.from) || 0, Number(entry.to) || 0, String(entry.summary),
      );
    } catch {}
  }

  searchMessages(query, { beforeT = Infinity, limit = 10 } = {}) {
    if (!this.enabled) return [];
    const maxT = Number.isFinite(beforeT) ? beforeT : Number.MAX_SAFE_INTEGER;
    try {
      if (this.fts) {
        const q = toFtsQuery(query);
        if (!q) return [];
        return this.db.prepare(`
          SELECT m.id, m.t, m.role, m.text, bm25(messages_fts) AS rank
          FROM messages_fts f
          JOIN messages m ON m.id = f.rowid
          WHERE messages_fts MATCH ? AND m.t < ?
          ORDER BY rank ASC, m.t DESC
          LIMIT ?
        `).all(q, maxT, limit);
      }
      const like = `%${String(query || '').trim()}%`;
      return this.db.prepare(`
        SELECT id, t, role, text FROM messages
        WHERE text LIKE ? AND t < ?
        ORDER BY t DESC LIMIT ?
      `).all(like, maxT, limit);
    } catch { return []; }
  }

  stats() {
    if (!this.enabled) return { enabled: false, fts: false, messages: 0, facts: 0, journal: 0 };
    try {
      return {
        enabled: true,
        fts: this.fts,
        messages: this.db.prepare('SELECT COUNT(*) AS c FROM messages').get().c,
        facts: this.db.prepare('SELECT COUNT(*) AS c FROM facts').get().c,
        journal: this.db.prepare('SELECT COUNT(*) AS c FROM journal').get().c,
      };
    } catch {
      return { enabled: false, fts: false, messages: 0, facts: 0, journal: 0 };
    }
  }

  close() {
    try { this.db?.close(); } catch {}
    this.db = null;
    this.enabled = false;
  }
}
