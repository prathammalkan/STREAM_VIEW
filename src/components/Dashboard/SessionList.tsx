import React, { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useSessions } from '../../hooks/useSessions';
import { useAppStore } from '../../store/useAppStore';
import { SessionCard } from './SessionCard';
import type { SavedSession } from '../../types';
import { parseAndValidateUrls } from '../../utils/youtube';
import { LOCAL_GUEST_USER_ID } from '../../constants';

export function SessionList() {
  const { user } = useAuth();
  const {
    sessions,
    isLoading,
    error,
    fetchSessions,
    renameSession,
    deleteSession,
  } = useSessions();
  const { setVideos, setView, setCurrentSession, clearCurrentSession, addToast } =
    useAppStore((s) => ({
      setVideos: s.setVideos,
      setView: s.setView,
      setCurrentSession: s.setCurrentSession,
      clearCurrentSession: s.clearCurrentSession,
      addToast: s.addToast,
    }));

  const ownerId = user?.sub ?? LOCAL_GUEST_USER_ID;
  // Do not show the previous owner's rows while React is applying the fetch effect.
  const ownerSessions = sessions.filter((session) => session.userId === ownerId);

  useEffect(() => {
    void fetchSessions(ownerId);
  }, [ownerId, fetchSessions]);

  const handleLoad = (session: SavedSession) => {
    if (session.urls.length === 0) {
      addToast('warning', 'This session has no videos.');
      return;
    }

    const result = parseAndValidateUrls(session.urls.join('\n'));
    if (result.valid.length === 0) {
      addToast('error', 'Could not restore session — no valid URLs found.');
      return;
    }

    setVideos(result.valid);
    setCurrentSession(session.id, session.name);
    setView('grid');
    addToast('success', `Loaded "${session.name}"`);
  };

  const handleRename = async (sessionId: string, newName: string) => {
    try {
      await renameSession(sessionId, newName);
      if (useAppStore.getState().currentSessionId === sessionId) {
        setCurrentSession(sessionId, newName);
      }
      addToast('success', 'Session renamed.');
    } catch {
      addToast('error', 'Failed to rename session.');
    }
  };

  const handleDelete = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      if (useAppStore.getState().currentSessionId === sessionId) {
        clearCurrentSession();
      }
      addToast('success', 'Session deleted.');
    } catch {
      addToast('error', 'Failed to delete session.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
        <div className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
        Loading sessions…
      </div>
    );
  }

  if (error) {
    return <p className="text-sm text-red-400 py-2">{error}</p>;
  }

  if (ownerSessions.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-slate-300 text-sm">No saved sessions yet.</p>
        <p className="text-slate-400 text-xs mt-1">
          Create a grid and save it locally in IndexedDB to see it here.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2" aria-label="Saved sessions">
      {ownerSessions.map((session) => (
        <li key={session.id}>
          <SessionCard
            session={session}
            onLoad={handleLoad}
            onRename={handleRename}
            onDelete={handleDelete}
          />
        </li>
      ))}
    </ul>
  );
}
