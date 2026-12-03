import { openDB, type IDBPDatabase } from 'idb';
import {
  IDB_DATABASE_NAME,
  IDB_DATABASE_VERSION,
  IDB_SESSIONS_STORE,
} from '../constants';
import type { SavedSession } from '../types';
import { generateId } from './youtube';

// ─── Database Initialization ───────────────────────────────────────────────

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(IDB_DATABASE_NAME, IDB_DATABASE_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(IDB_SESSIONS_STORE)) {
          const store = db.createObjectStore(IDB_SESSIONS_STORE, {
            keyPath: 'id',
          });
          store.createIndex('userId', 'userId', { unique: false });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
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
  getSession(sessionId: string): Promise<SavedSession | undefined>;
  saveSession(session: Omit<SavedSession, 'id' | 'createdAt' | 'updatedAt'>): Promise<SavedSession>;
  updateSession(sessionId: string, updates: Partial<Pick<SavedSession, 'name' | 'videoIds' | 'urls'>>): Promise<SavedSession>;
  deleteSession(sessionId: string): Promise<void>;
  clearAllSessions(): Promise<void>;
}

// ─── IndexedDB Implementation ──────────────────────────────────────────────

export const sessionStorage: ISessionStorage = {
  async getSessions(userId: string): Promise<SavedSession[]> {
    const db = await getDb();
    const all = await db.getAllFromIndex(IDB_SESSIONS_STORE, 'userId', userId);
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async getSession(sessionId: string): Promise<SavedSession | undefined> {
    const db = await getDb();
    return db.get(IDB_SESSIONS_STORE, sessionId);
  },

  async saveSession(
    session: Omit<SavedSession, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SavedSession> {
    const db = await getDb();
    const now = Date.now();
    const full: SavedSession = {
      ...session,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    await db.put(IDB_SESSIONS_STORE, full);
    return full;
  },

  async updateSession(
    sessionId: string,
    updates: Partial<Pick<SavedSession, 'name' | 'videoIds' | 'urls'>>
  ): Promise<SavedSession> {
    const db = await getDb();
    const existing = await db.get(IDB_SESSIONS_STORE, sessionId);
    if (!existing) throw new Error(`Session "${sessionId}" not found.`);
    const updated: SavedSession = {
      ...existing,
      ...updates,
      updatedAt: Date.now(),
    };
    await db.put(IDB_SESSIONS_STORE, updated);
    return updated;
  },

  async deleteSession(sessionId: string): Promise<void> {
    const db = await getDb();
    await db.delete(IDB_SESSIONS_STORE, sessionId);
  },

  async clearAllSessions(): Promise<void> {
    const db = await getDb();
    await db.clear(IDB_SESSIONS_STORE);
  },
};
