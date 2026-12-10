// Kópia histórie v zariadení (IndexedDB – localStorage by pri stovkách testov nestačil).
const DB = 'pm_offline';
const STORE = 'kv';

function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return new Promise((resolve) => {
    try {
      const open = indexedDB.open(DB, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE);
      open.onerror = () => resolve(undefined);
      open.onsuccess = () => {
        const db = open.result;
        const req = op(db.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => { resolve(req.result); db.close(); };
        req.onerror = () => { resolve(undefined); db.close(); };
      };
    } catch { resolve(undefined); } // súkromný režim a pod. – appka funguje ďalej, len bez kópie
  });
}
export const kvGet = <T>(key: string) => run<T>('readonly', (s) => s.get(key) as IDBRequest<T>);
export const kvSet = (key: string, value: unknown) => run('readwrite', (s) => s.put(value, key));
