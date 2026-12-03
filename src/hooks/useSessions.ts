import { useCallback } from 'react';
import { sessionStorage as storage } from '../utils/storage';
import { useAppStore } from '../store/useAppStore';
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
  ) => Promise<SavedSession>;
  clearAllSessions: () => Promise<void>;
}

export function useSessions(): UseSessionsReturn {
  const {
    sessions,
    sessionsLoading,
    sessionsError,
    setSessions,
    setSessionsLoading,
    setSessionsError,
  } = useAppStore((s) => ({
    sessions: s.sessions,
    sessionsLoading: s.sessionsLoading,
    sessionsError: s.sessionsError,
    setSessions: s.setSessions,
    setSessionsLoading: s.setSessionsLoading,
    setSessionsError: s.setSessionsError,
  }));

  const fetchSessions = useCallback(
    async (userId: string) => {
      setSessionsLoading(true);
      setSessionsError(null);
      try {
        const data = await storage.getSessions(userId);
        setSessions(data);
      } catch (err) {
        setSessionsError('Failed to load saved sessions.');
        console.error('[Sessions] fetchSessions error:', err);
      } finally {
        setSessionsLoading(false);
      }
    },
    [setSessions, setSessionsLoading, setSessionsError]
  );

  const createSession = useCallback(
    async (userId: string, name: string, videoIds: string[], urls: string[]) => {
      const session = await storage.saveSession({ userId, name, videoIds, urls });
      const prev = useAppStore.getState().sessions;
      setSessions([session, ...prev]);
      return session;
    },
    [setSessions]
  );

  const renameSession = useCallback(
    async (sessionId: string, name: string) => {
      const updated = await storage.updateSession(sessionId, { name });
      const prev = useAppStore.getState().sessions;
      setSessions(prev.map((s) => (s.id === sessionId ? updated : s)));
    },
    [setSessions]
  );

  const deleteSession = useCallback(
    async (sessionId: string) => {
      await storage.deleteSession(sessionId);
      const prev = useAppStore.getState().sessions;
      setSessions(prev.filter((s) => s.id !== sessionId));
    },
    [setSessions]
  );

  const updateSessionVideos = useCallback(
    async (sessionId: string, videoIds: string[], urls: string[]) => {
      const updated = await storage.updateSession(sessionId, { videoIds, urls });
      const prev = useAppStore.getState().sessions;
      setSessions(prev.map((s) => (s.id === sessionId ? updated : s)));
      return updated;
    },
    [setSessions]
  );

  const clearAllSessions = useCallback(async () => {
    await storage.clearAllSessions();
    setSessions([]);
  }, [setSessions]);

  return {
    sessions,
    isLoading: sessionsLoading,
    error: sessionsError,
    fetchSessions,
    createSession,
    renameSession,
    deleteSession,
    updateSessionVideos,
    clearAllSessions,
  };
}
