import type { SOSRequest } from '../types/rescue';

const DB_NAME = 'rescue_chain_offline_db';
const DB_VERSION = 1;
const STORE_OFFLINE_SOS = 'offline_sos';
const STORE_MAP_CACHE = 'map_cache';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_OFFLINE_SOS)) {
        db.createObjectStore(STORE_OFFLINE_SOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MAP_CACHE)) {
        db.createObjectStore(STORE_MAP_CACHE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveOfflineSOS(sos: SOSRequest): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_OFFLINE_SOS, 'readwrite');
    tx.objectStore(STORE_OFFLINE_SOS).put(sos);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineSOSQueue(): Promise<SOSRequest[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_OFFLINE_SOS, 'readonly');
      const req = tx.objectStore(STORE_OFFLINE_SOS).getAll();
      req.onsuccess = () => resolve((req.result as SOSRequest[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function clearOfflineSOSQueue(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_OFFLINE_SOS, 'readwrite');
    tx.objectStore(STORE_OFFLINE_SOS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMapCacheSnapshot(payload: unknown): Promise<string> {
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MAP_CACHE, 'readwrite');
      tx.objectStore(STORE_MAP_CACHE).put({
        key: 'latest_snapshot',
        savedAt: timestamp,
        payload,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback silent in restricted environments
  }
  return timestamp;
}

export async function getMapCacheMeta(): Promise<{ savedAt: string; itemCount: number } | null> {
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_MAP_CACHE, 'readonly');
      const req = tx.objectStore(STORE_MAP_CACHE).get('latest_snapshot');
      req.onsuccess = () => {
        const val = req.result as { savedAt: string; payload?: Record<string, unknown[]> } | undefined;
        if (!val) {
          resolve(null);
          return;
        }
        const total = val.payload
          ? Object.values(val.payload).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0)
          : 0;
        resolve({ savedAt: val.savedAt, itemCount: total });
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}
