/**
 * Unified Storage Layer for BP Tracker
 * - Web / PWA: IndexedDB (with automatic one-time migration from legacy localStorage)
 * - Native App (Electron / Capacitor): Local SQLite via window.BPNativeSQLite
 */
(function (global) {
  'use strict';

  const DB_NAME = 'bp_tracker_db';
  const DB_VERSION = 1;
  const STORE_RECORDS = 'records';
  const STORE_KV = 'kv';

  const LEGACY_KEYS = {
    records: 'bp_tracker_records_v1',
    settings: 'bp_tracker_settings_v1',
    fired: 'bp_tracker_fired_v1'
  };

  const DEFAULT_SETTINGS = {
    morningEnabled: true,
    eveningEnabled: true,
    morningTime: '08:00',
    eveningTime: '19:00',
    soundEnabled: true
  };

  function sortRecordsDesc(list) {
    return [...list].sort((a, b) => (b.date + ' ' + b.time).localeCompare(a.date + ' ' + a.time));
  }

  // --- IndexedDB Driver (Web / PWA) ---
  function createIndexedDBDriver() {
    let db = null;

    function openDB() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const database = event.target.result;
          if (!database.objectStoreNames.contains(STORE_RECORDS)) {
            const recStore = database.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
            recStore.createIndex('date', 'date', { unique: false });
          }
          if (!database.objectStoreNames.contains(STORE_KV)) {
            database.createObjectStore(STORE_KV, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('IndexedDB 開啟失敗'));
      });
    }

    function runTx(storeNames, mode, executor) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeNames, mode);
        let result;
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error || new Error('IndexedDB 交易失敗'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB 交易中止'));
        Promise.resolve(executor(tx)).then((val) => {
          result = val;
        }).catch(reject);
      });
    }

    function reqToPromise(req) {
      return new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    async function migrateFromLocalStorageIfNeeded() {
      const migrated = await getKV('migrated_from_localstorage');
      if (migrated) return;

      try {
        const rawRecords = localStorage.getItem(LEGACY_KEYS.records);
        const rawSettings = localStorage.getItem(LEGACY_KEYS.settings);
        const rawFired = localStorage.getItem(LEGACY_KEYS.fired);

        const existingRecords = await getAllRecords();
        if (existingRecords.length === 0 && rawRecords) {
          const parsed = JSON.parse(rawRecords);
          if (Array.isArray(parsed) && parsed.length > 0) {
            await saveManyRecords(parsed);
          }
        }
        if (rawSettings) {
          const parsedSettings = JSON.parse(rawSettings);
          if (parsedSettings && typeof parsedSettings === 'object') {
            await saveSettings({ ...DEFAULT_SETTINGS, ...parsedSettings });
          }
        }
        if (rawFired) {
          const parsedFired = JSON.parse(rawFired);
          if (parsedFired && typeof parsedFired === 'object') {
            await setKV('fired_reminders', parsedFired);
          }
        }
      } catch {
        // Ignore malformed legacy localStorage
      }
      await setKV('migrated_from_localstorage', true);
    }

    async function getKV(key) {
      return runTx([STORE_KV], 'readonly', async (tx) => {
        const row = await reqToPromise(tx.objectStore(STORE_KV).get(key));
        return row ? row.value : undefined;
      });
    }

    async function setKV(key, value) {
      return runTx([STORE_KV], 'readwrite', async (tx) => {
        await reqToPromise(tx.objectStore(STORE_KV).put({ key, value }));
      });
    }

    async function getAllRecords() {
      const list = await runTx([STORE_RECORDS], 'readonly', async (tx) => {
        return reqToPromise(tx.objectStore(STORE_RECORDS).getAll());
      });
      return sortRecordsDesc(list || []);
    }

    async function saveRecord(record) {
      return runTx([STORE_RECORDS], 'readwrite', async (tx) => {
        await reqToPromise(tx.objectStore(STORE_RECORDS).put(record));
      });
    }

    async function saveManyRecords(list) {
      return runTx([STORE_RECORDS], 'readwrite', async (tx) => {
        const store = tx.objectStore(STORE_RECORDS);
        for (const rec of list) {
          store.put(rec);
        }
      });
    }

    async function deleteRecord(id) {
      return runTx([STORE_RECORDS], 'readwrite', async (tx) => {
        await reqToPromise(tx.objectStore(STORE_RECORDS).delete(id));
      });
    }

    async function clearAllRecords() {
      return runTx([STORE_RECORDS], 'readwrite', async (tx) => {
        await reqToPromise(tx.objectStore(STORE_RECORDS).clear());
      });
    }

    async function getSettings() {
      const saved = await getKV('settings');
      return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
    }

    async function saveSettings(settings) {
      return setKV('settings', { ...DEFAULT_SETTINGS, ...settings });
    }

    async function getFiredMap() {
      const saved = await getKV('fired_reminders');
      return saved && typeof saved === 'object' ? saved : {};
    }

    async function saveFiredMap(map) {
      return setKV('fired_reminders', map || {});
    }

    async function getUserName() {
      const val = await getKV('user_name');
      return typeof val === 'string' ? val : '';
    }

    async function saveUserName(name) {
      return setKV('user_name', String(name || '').trim());
    }

    return {
      engine: 'indexeddb',
      label: 'IndexedDB（網頁版 PWA）',
      async init() {
        db = await openDB();
        await migrateFromLocalStorageIfNeeded();
      },
      getAllRecords,
      saveRecord,
      saveManyRecords,
      deleteRecord,
      clearAllRecords,
      getSettings,
      saveSettings,
      getFiredMap,
      saveFiredMap,
      getUserName,
      saveUserName
    };
  }

  // --- Native SQLite Driver (Electron / Capacitor) ---
  function createSQLiteDriver(nativeBridge) {
    return {
      engine: 'sqlite',
      label: '本機 SQLite（原生 App）',
      async init() {
        if (typeof nativeBridge.init === 'function') {
          await nativeBridge.init();
        }
      },
      async getAllRecords() {
        const list = await nativeBridge.getAllRecords();
        return sortRecordsDesc(Array.isArray(list) ? list : []);
      },
      saveRecord: (rec) => nativeBridge.saveRecord(rec),
      saveManyRecords: (list) => nativeBridge.saveManyRecords(list),
      deleteRecord: (id) => nativeBridge.deleteRecord(id),
      clearAllRecords: () => nativeBridge.clearAllRecords(),
      async getSettings() {
        const saved = await nativeBridge.getSettings();
        return saved ? { ...DEFAULT_SETTINGS, ...saved } : { ...DEFAULT_SETTINGS };
      },
      saveSettings: (s) => nativeBridge.saveSettings({ ...DEFAULT_SETTINGS, ...s }),
      async getFiredMap() {
        const map = await nativeBridge.getFiredMap();
        return map && typeof map === 'object' ? map : {};
      },
      saveFiredMap: (map) => nativeBridge.saveFiredMap(map || {}),
      async getUserName() {
        const val = typeof nativeBridge.getUserName === 'function' ? await nativeBridge.getUserName() : '';
        return typeof val === 'string' ? val : '';
      },
      saveUserName: (name) => typeof nativeBridge.saveUserName === 'function'
        ? nativeBridge.saveUserName(String(name || '').trim())
        : Promise.resolve()
    };
  }

  let activeDriver = null;

  async function init() {
    // Allow Capacitor native SQLite bridge to register if present
    if (!global.BPNativeSQLite && typeof global.initCapacitorSQLiteBridge === 'function') {
      await global.initCapacitorSQLiteBridge();
    }

    if (global.BPNativeSQLite) {
      activeDriver = createSQLiteDriver(global.BPNativeSQLite);
    } else if (typeof indexedDB !== 'undefined') {
      activeDriver = createIndexedDBDriver();
    } else {
      throw new Error('環境不支援 IndexedDB 或本機 SQLite');
    }

    await activeDriver.init();
    return {
      engine: activeDriver.engine,
      label: activeDriver.label
    };
  }

  function ensureDriver() {
    if (!activeDriver) {
      throw new Error('BPStorage 尚未初始化');
    }
    return activeDriver;
  }

  global.BPStorage = {
    init,
    getEngineInfo: () => activeDriver ? { engine: activeDriver.engine, label: activeDriver.label } : null,
    getAllRecords: () => ensureDriver().getAllRecords(),
    saveRecord: (rec) => ensureDriver().saveRecord(rec),
    saveManyRecords: (list) => ensureDriver().saveManyRecords(list),
    deleteRecord: (id) => ensureDriver().deleteRecord(id),
    clearAllRecords: () => ensureDriver().clearAllRecords(),
    getSettings: () => ensureDriver().getSettings(),
    saveSettings: (s) => ensureDriver().saveSettings(s),
    getFiredMap: () => ensureDriver().getFiredMap(),
    saveFiredMap: (m) => ensureDriver().saveFiredMap(m),
    getUserName: () => ensureDriver().getUserName(),
    saveUserName: (name) => ensureDriver().saveUserName(name)
  };
})(window);
