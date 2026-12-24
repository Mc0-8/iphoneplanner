// Small IndexedDB wrapper. All data stays on the device.

const DB_NAME = 'planner';
const DB_VERSION = 3;
export const STORES = ['tasks', 'lists', 'settings', 'blocks', 'subjects', 'commitments', 'daysOff', 'notes', 'topics', 'habits', 'grades', 'timeLogs'];

let dbPromise;
let opened = false; // storage has worked at least once since the app started

// If storage is unavailable (e.g. a locked-down browser), the app still runs, just without saving.
function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch { resolve(null); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => { opened = true; resolve(req.result); };
      req.onerror = () => resolve(null);
    });
  }
  return dbPromise;
}

export async function available() { return !!(await open()); }

/**
 * Run `work(db)`. iPhones can drop the storage connection while the app is in the background, so if it
 * fails, connect again and try once more. Gives `fallback` when storage never worked at all.
 */
async function withDb(work, fallback) {
  for (let attempt = 1; ; attempt++) {
    const connection = open();
    const db = await connection;
    if (!db && !opened) return fallback;
    try {
      if (!db) throw new Error('Storage is not available.');
      return await work(db);
    } catch (err) {
      if (dbPromise === connection) { dbPromise = undefined; try { db?.close(); } catch { /* already closed */ } }
      if (attempt === 2) throw err;
    }
  }
}

/** Write in one transaction; resolves once it's really stored. */
function write(stores, work) {
  return withDb((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
    work(tx);
  }));
}

/**
 * A write that failed twice doesn't stop the app: the change stays in memory and the page is told with a
 * 'planner:unsaved' event, so it can warn and offer to save everything again (store.saveAll).
 */
async function writeOrWarn(stores, work) {
  try { await write(stores, work); } catch { window.dispatchEvent(new CustomEvent('planner:unsaved')); }
}

export function getAll(store) {
  return withDb((db) => new Promise((resolve, reject) => {
    const req = db.transaction(store).objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }), []);
}

export const put = (store, value) => writeOrWarn(store, (tx) => tx.objectStore(store).put(value));

export const remove = (store, id) => writeOrWarn(store, (tx) => tx.objectStore(store).delete(id));

function refill(os, items) {
  os.clear();
  for (const item of items) os.put(item);
}

/** Replace the contents of one store (used for the scheduler's blocks). */
export const replaceStore = (store, items) => writeOrWarn(store, (tx) => refill(tx.objectStore(store), items));

/** Replace the contents of every store in one transaction (used by restore). Throws if it can't be saved. */
export async function replaceAll(data) {
  if (!(await available())) throw new Error('Storage is not available in this browser.');
  await write(STORES, (tx) => { for (const name of STORES) refill(tx.objectStore(name), data[name] || []); });
}

/** Ask the browser to keep our data even when storage runs low. */
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch { /* not supported — fine */ }
}
