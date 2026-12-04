/**
 * @file offline-store.js - IndexedDB persistence for Guard Offline Gate Queue & Cached Resident Data (QR/Menu/Notices)
 */

const DB_NAME = 'dormio-offline-v1';
const DB_VERSION = 1;
const STORE_GUARD_QUEUE = 'guardQueue';
const STORE_CACHE = 'cachedStayData';

function openOfflineDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return reject(new Error('IndexedDB unavailable'));
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GUARD_QUEUE)) {
        db.createObjectStore(STORE_GUARD_QUEUE, { keyPath: 'idempotencyKey' });
      }
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getGuardOfflineQueue() {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_GUARD_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_GUARD_QUEUE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = window.localStorage.getItem('DORMIO_GUARD_OFFLINE_QUEUE');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

export async function saveGuardOfflineQueue(items) {
  try {
    window.localStorage.setItem('DORMIO_GUARD_OFFLINE_QUEUE', JSON.stringify(items));
    const db = await openOfflineDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_GUARD_QUEUE, 'readwrite');
      const store = tx.objectStore(STORE_GUARD_QUEUE);
      store.clear();
      for (const item of items) {
        store.put({
          ...item,
          idempotencyKey: item.idempotencyKey || item.id || `scan-${Date.now()}-${Math.random()}`,
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback already mirrored to localStorage
  }
}

export async function saveCachedStayResource(key, data) {
  const payload = { key, data, cachedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(`DORMIO_CACHE_${key}`, JSON.stringify(payload));
    const db = await openOfflineDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite');
      tx.objectStore(STORE_CACHE).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Local fallback saved
  }
}

export async function getCachedStayResource(key) {
  try {
    const db = await openOfflineDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readonly');
      const req = tx.objectStore(STORE_CACHE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (record) return record;
  } catch {
    // Fall back to localStorage
  }
  try {
    const raw = window.localStorage.getItem(`DORMIO_CACHE_${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
