import { useState, useCallback } from 'react';
import { sessionStorage as storage } from '../utils/storage';
import type { SavedSession } from '../types';

export interface UseSessionsReturn {
  sessions: SavedSession[];
  isLoading: boolean;
  error: string | null;
  fetchSessions: (userId: string) => Promise<void>;
  createSession: (
    userId: string,
    name: string,
    videoIds: string[],
    urls: string[]
  ) => Promise<SavedSession>;
  renameSession: (sessionId: string, name: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  updateSessionVideos: (
    sessionId: string,
    videoIds: string[],
    urls: string[]
  ) => Promise<void>;
}

export function useSessions(): UseSessionsReturn {
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = useCallback(async (userId: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await storage.getSessions(userId);
      setSessions(data);
    } catch (err) {
      setError('Failed to load saved sessions.');
      console.error('[Sessions] fetchSessions error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createSession = useCallback(
    async (userId: string, name: string, videoIds: string[], urls: string[]) => {
      const session = await storage.saveSession({ userId, name, videoIds, urls });
      setSessions((prev) => [session, ...prev]);
      return session;
    },
    []
  );

  const renameSession = useCallback(async (sessionId: string, name: string) => {
    const updated = await storage.updateSession(sessionId, { name });
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? updated : s))
    );
  }, []);

  const deleteSession = useCallback(async (sessionId: string) => {
    await storage.deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }, []);

  const updateSessionVideos = useCallback(
    async (sessionId: string, videoIds: string[], urls: string[]) => {
      const updated = await storage.updateSession(sessionId, { videoIds, urls });
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? updated : s))
      );
    },
    []
  );

  return {
    sessions,
    isLoading,
    error,
    fetchSessions,
    createSession,
    renameSession,
    deleteSession,
    updateSessionVideos,
  };
}
