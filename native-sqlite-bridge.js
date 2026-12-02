/**
 * Capacitor Native SQLite Bridge (@capacitor-community/sqlite)
 * Activates automatically inside Capacitor iOS / Android native containers.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'bp_tracker_db';

  const SCHEMA_SQL = `
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      slot TEXT NOT NULL,
      sys INTEGER NOT NULL,
      dia INTEGER NOT NULL,
      pulse INTEGER NOT NULL,
      note TEXT DEFAULT '',
      created_at TEXT DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_records_date ON records (date DESC, time DESC);
    CREATE TABLE IF NOT EXISTS kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `;

  global.initCapacitorSQLiteBridge = async function () {
    const cap = global.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) {
      return false;
    }

    const plugin = cap.Plugins && (cap.Plugins.CapacitorSQLite || cap.Plugins.SQLite);
    if (!plugin) {
      return false;
    }

    let dbReady = false;

    async function ensureConn() {
      if (dbReady) return;
      await plugin.createConnection({
        database: DB_NAME,
        encrypted: false,
        mode: 'no-encryption',
        version: 1,
        readonly: false
      });
      await plugin.open({ database: DB_NAME, readonly: false });
      await plugin.execute({ database: DB_NAME, statements: SCHEMA_SQL, transaction: true });
      dbReady = true;
    }

    async function getKV(key) {
      await ensureConn();
      const res = await plugin.query({
        database: DB_NAME,
        statement: 'SELECT value FROM kv WHERE key = ?',
        values: [key]
      });
      const row = res && res.values && res.values[0];
      if (!row || !row.value) return undefined;
      try {
        return JSON.parse(row.value);
      } catch {
        return undefined;
      }
    }

    async function setKV(key, value) {
      await ensureConn();
      await plugin.run({
        database: DB_NAME,
        statement: 'INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)',
        values: [key, JSON.stringify(value)]
      });
    }

    global.BPNativeSQLite = {
      async init() {
        await ensureConn();
      },
      async getAllRecords() {
        await ensureConn();
        const res = await plugin.query({
          database: DB_NAME,
          statement: 'SELECT id, date, time, slot, sys, dia, pulse, note, created_at AS createdAt FROM records ORDER BY date DESC, time DESC',
          values: []
        });
        return (res && res.values) || [];
      },
      async saveRecord(rec) {
        await ensureConn();
        await plugin.run({
          database: DB_NAME,
          statement: 'INSERT OR REPLACE INTO records (id, date, time, slot, sys, dia, pulse, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          values: [rec.id, rec.date, rec.time, rec.slot, rec.sys, rec.dia, rec.pulse, rec.note || '', rec.createdAt || '']
        });
      },
      async saveManyRecords(list) {
        await ensureConn();
        const set = list.map((rec) => ({
          statement: 'INSERT OR REPLACE INTO records (id, date, time, slot, sys, dia, pulse, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          values: [rec.id, rec.date, rec.time, rec.slot, rec.sys, rec.dia, rec.pulse, rec.note || '', rec.createdAt || '']
        }));
        if (set.length > 0) {
          await plugin.executeSet({ database: DB_NAME, set, transaction: true });
        }
      },
      async deleteRecord(id) {
        await ensureConn();
        await plugin.run({
          database: DB_NAME,
          statement: 'DELETE FROM records WHERE id = ?',
          values: [id]
        });
      },
      async clearAllRecords() {
        await ensureConn();
        await plugin.run({
          database: DB_NAME,
          statement: 'DELETE FROM records',
          values: []
        });
      },
      getSettings: () => getKV('settings'),
      saveSettings: (s) => setKV('settings', s),
      getFiredMap: () => getKV('fired_reminders'),
      saveFiredMap: (m) => setKV('fired_reminders', m),
      getUserName: () => getKV('user_name'),
      saveUserName: (name) => setKV('user_name', name)
    };

    return true;
  };
})(window);
