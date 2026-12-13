/** Petite surcouche à IndexedDB (stockage du navigateur), sans dépendance. */

export const DB_NAME = "traceur";
const DB_VERSION = 1;
export type StoreName = "projects" | "raw" | "cache" | "meta";

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(factory: IDBFactory = indexedDB): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = factory.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of ["projects", "raw", "cache", "meta"])
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
    };
    req.onsuccess = () => {
      const db = req.result;
      // Une autre version (autre onglet, mise à jour) demande la base : on libère la connexion.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(new Error("Stockage local indisponible (navigation privée ou stockage désactivé ?)."));
    };
  });
  return dbPromise;
}

/** Ferme et réinitialise la connexion (tests). */
export async function resetDbConnection() {
  const p = dbPromise;
  dbPromise = null;
  if (p) (await p.catch(() => null))?.close();
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Erreur de stockage local."));
  });
}

export async function idbGet<T>(store: StoreName, key: string): Promise<T | undefined> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).get(key)) as Promise<T | undefined>;
}

export async function idbPut(store: StoreName, key: string, value: unknown): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value, key);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Écriture locale impossible (espace plein ?)."));
    tx.onabort = () => reject(tx.error ?? new Error("Écriture locale interrompue (espace plein ?)."));
  });
}

export async function idbPutMany(store: StoreName, entries: [string, unknown][]): Promise<void> {
  if (entries.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  const os = tx.objectStore(store);
  for (const [k, v] of entries) os.put(v, k);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Écriture locale impossible (espace plein ?)."));
    tx.onabort = () => reject(tx.error ?? new Error("Écriture locale interrompue (espace plein ?)."));
  });
}

export async function idbDelete(store: StoreName, key: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).delete(key);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbAll<T>(store: StoreName): Promise<T[]> {
  const db = await openDb();
  return wrap(db.transaction(store, "readonly").objectStore(store).getAll()) as Promise<T[]>;
}

export async function idbKeys(store: StoreName): Promise<string[]> {
  const db = await openDb();
  return (await wrap(db.transaction(store, "readonly").objectStore(store).getAllKeys())) as string[];
}
