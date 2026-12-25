import { openDB, type IDBPDatabase } from 'idb';
import {
  IDB_DATABASE_NAME,
  IDB_DATABASE_VERSION,
  IDB_SESSIONS_STORE,
} from '../constants';
import type { SavedSession } from '../types';
import { generateId, getWatchUrl, isValidVideoId } from './youtube';

// ─── Database Initialization ───────────────────────────────────────────────

let dbPromise: Promise<IDBPDatabase> | null = null;

function canonicalSession<T extends { videoIds: string[]; urls: string[] }>(record: T): T {
  const videoIds = record.videoIds.filter(isValidVideoId);
  return { ...record, videoIds, urls: videoIds.map(getWatchUrl) };
}

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(IDB_DATABASE_NAME, IDB_DATABASE_VERSION, {
      upgrade(db, oldVersion, _newVersion, tx) {
        if (!db.objectStoreNames.contains(IDB_SESSIONS_STORE)) {
          const store = db.createObjectStore(IDB_SESSIONS_STORE, {
            keyPath: 'id',
          });
          store.createIndex('userId', 'userId', { unique: false });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        } else if (oldVersion < 2) {
          void (async () => {
            let cursor = await tx.objectStore(IDB_SESSIONS_STORE).openCursor();
            while (cursor) {
              await cursor.update(canonicalSession(cursor.value));
              cursor = await cursor.continue();
            }
          })().catch(() => { try { tx.abort(); } catch { /* already aborted */ } });
        }
      },
      terminated() {
        dbPromise = null;
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

// ─── Storage Interface ─────────────────────────────────────────────────────
// This interface is the contract. Swap the implementation below for a
// backend API without touching any UI component.

export interface ISessionStorage {
  getSessions(userId: string): Promise<SavedSession[]>;
  getSession(userId: string, sessionId: string): Promise<SavedSession | undefined>;
  saveSession(session: Omit<SavedSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<SavedSession>;
  updateSession(userId: string, sessionId: string, updates: Partial<Pick<SavedSession, 'name' | 'videoIds' | 'urls'>>): Promise<SavedSession>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  clearAllSessions(): Promise<void>;
}

// ─── IndexedDB Implementation ──────────────────────────────────────────────

export const sessionStorage: ISessionStorage = {
  async getSessions(userId: string): Promise<SavedSession[]> {
    const db = await getDb();
    const all = await db.getAllFromIndex(IDB_SESSIONS_STORE, 'userId', userId);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async getSession(userId: string, sessionId: string): Promise<SavedSession | undefined> {
    const db = await getDb();
    const record = await db.get(IDB_SESSIONS_STORE, sessionId);
    return record?.userId === userId ? record : undefined;
  },

  async saveSession(
    session: Omit<SavedSession, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SavedSession> {
    const db = await getDb();
    const now = Date.now();
    const full: SavedSession = {
      ...canonicalSession(session),
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await db.put(IDB_SESSIONS_STORE, full);
    return full;
  },

  async updateSession(
    userId: string,
    sessionId: string,
    updates: Partial<Pick<SavedSession, 'name' | 'videoIds' | 'urls'>>
  ): Promise<SavedSession> {
    const db = await getDb();
    const tx = db.transaction(IDB_SESSIONS_STORE, 'readwrite');
    const existing = await tx.store.get(sessionId);
    if (!existing || existing.userId !== userId) { await tx.done; throw new Error('Session not found.'); }
    const updated: SavedSession = canonicalSession({
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    });
    await tx.store.put(updated);
    await tx.done;
    return updated;
  },

  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(IDB_SESSIONS_STORE, 'readwrite');
    const existing = await tx.store.get(sessionId);
    if (!existing || existing.userId !== userId) { await tx.done; throw new Error('Session not found.'); }
    await tx.store.delete(sessionId);
    await tx.done;
  },

  async clearAllSessions(): Promise<void> {
    const db = await getDb();
    await db.clear(IDB_SESSIONS_STORE);
  },
};
