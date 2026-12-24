// Runs the store in Node: a small stand-in for the phone's storage, and a clock the tests can set.
import { mock } from 'node:test';

export const events = [];
globalThis.window = { dispatchEvent: (e) => events.push(e.type) };

/** What's "on the phone": saved[store] is a Map of id → item. */
export const saved = {};
export const storage = { failing: 0 }; // how many of the next transactions fail, like a dropped connection

const later = (fn) => queueMicrotask(fn);
const connection = {
  close() {},
  transaction() {
    if (storage.failing > 0) { storage.failing--; throw new Error('The database connection is closing.'); }
    const tx = {
      objectStore: (name) => {
        const items = (saved[name] ??= new Map());
        return {
          put: (x) => items.set(x.id, structuredClone(x)),
          delete: (id) => items.delete(id),
          clear: () => items.clear(),
          getAll: () => { const req = { result: structuredClone([...items.values()]) }; later(() => req.onsuccess()); return req; },
        };
      },
    };
    later(() => tx.oncomplete?.());
    return tx;
  },
};
globalThis.indexedDB = { open: () => { const req = { result: connection }; later(() => req.onsuccess()); return req; } };

export function setNow(day, time = '15:00') {
  const [y, m, d] = day.split('-').map(Number), [hh, mm] = time.split(':').map(Number);
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date(y, m - 1, d, hh, mm) });
}

export const store = await import('../js/store.js');

/** Empty app on Monday 11 January 2027, 15:00, free 16:00–21:00 every day. */
export async function fresh() {
  setNow('2027-01-11');
  for (const items of Object.values(saved)) items.clear();
  events.length = 0;
  storage.failing = 0;
  await store.load();
  await store.updateSettings({ availability: Array(7).fill({ on: true, start: '16:00', end: '21:00' }) });
}

export async function addTask(fields) {
  const task = store.newTask({ title: 'Task', ...fields });
  await store.saveTask(task);
  return task;
}
export const planned = () => store.state.blocks.filter((b) => b.status === 'planned');
export const minutes = (blocks) => blocks.reduce((n, b) => n + b.duration, 0);
