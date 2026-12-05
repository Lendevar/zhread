/* IndexedDB storage: settings, reading progress, read chapters. */
const DB_NAME = "zhread";
const DB_VERSION = 1;

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (!("indexedDB" in globalThis)) {
      reject(new Error("IndexedDB недоступен"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings");
      }
      if (!db.objectStoreNames.contains("progress")) {
        db.createObjectStore("progress", { keyPath: "textId" });
      }
      if (!db.objectStoreNames.contains("read")) {
        const store = db.createObjectStore("read", { keyPath: "key" });
        store.createIndex("textId", "textId");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function run(storeName, mode, action) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);
        const request = action(store);
        transaction.oncomplete = () => resolve(request ? request.result : undefined);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      }),
  );
}

async function guarded(action, fallback) {
  try {
    return await action();
  } catch {
    return fallback;
  }
}

export function getSetting(key, fallback) {
  return guarded(async () => {
    const value = await run("settings", "readonly", (store) => store.get(key));
    return value === undefined ? fallback : value;
  }, fallback);
}

export async function getSettings(defaults) {
  const entries = await Promise.all(
    Object.keys(defaults).map(async (key) => [key, await getSetting(key, defaults[key])]),
  );
  return Object.fromEntries(entries);
}

export function setSetting(key, value) {
  return guarded(() => run("settings", "readwrite", (store) => store.put(value, key)), undefined);
}

export function getProgress(textId) {
  return guarded(async () => {
    const record = await run("progress", "readonly", (store) => store.get(textId));
    return record || null;
  }, null);
}

export function listProgress() {
  return guarded(() => run("progress", "readonly", (store) => store.getAll()), []);
}

export function saveProgress({ textId, chapterId, scrollRatio }) {
  const record = {
    textId,
    chapterId,
    scrollRatio: Math.min(1, Math.max(0, Number(scrollRatio) || 0)),
    updatedAt: Date.now(),
  };
  return guarded(() => run("progress", "readwrite", (store) => store.put(record)), undefined);
}

export function markRead(textId, chapterId) {
  const record = {
    key: `${textId}/${chapterId}`,
    textId,
    chapterId,
    at: Date.now(),
  };
  return guarded(() => run("read", "readwrite", (store) => store.put(record)), undefined);
}

export function getReadChapters(textId) {
  return guarded(async () => {
    const records = await run("read", "readonly", (store) =>
      store.index("textId").getAll(IDBKeyRange.only(textId)),
    );
    return records.map((record) => record.chapterId);
  }, []);
}
