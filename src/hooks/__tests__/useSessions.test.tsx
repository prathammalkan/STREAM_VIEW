import React, { act } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../auth/authContextInstance';
import { SessionList } from '../../components/Dashboard/SessionList';
import { useAppStore } from '../../store/useAppStore';
import type { SavedSession } from '../../types';
import { sessionStorage } from '../../utils/storage';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

function session(owner: string, name: string): SavedSession {
  return {
    id: `session-${owner}`,
    userId: owner,
    name,
    videoIds: [],
    urls: [],
    createdAt: 1,
    updatedAt: 1,
  };
}

function savedSessions(owner: string) {
  return (
    <AuthContext.Provider
      value={{
        user: { sub: owner, name: owner, email: `${owner}@example.com`, picture: '', given_name: owner },
        isLoading: false,
        error: null,
        signIn: () => true,
        signOut: () => {},
      }}
    >
      <SessionList />
    </AuthContext.Provider>
  );
}

describe('saved sessions across account switches', () => {
  beforeEach(() => {
    useAppStore.setState({ sessions: [], sessionsLoading: false, sessionsError: null });
  });

  afterEach(() => {
    cleanup();
  });

  it('keeps the current account visible when an older account resolves last', async () => {
    const oldRequest = deferred<SavedSession[]>();
    const currentRequest = deferred<SavedSession[]>();
    const fetch = vi.spyOn(sessionStorage, 'getSessions')
      .mockReturnValueOnce(oldRequest.promise)
      .mockReturnValueOnce(currentRequest.promise);

    try {
      const view = render(savedSessions('alice'));
      view.rerender(savedSessions('bob'));
      expect(fetch.mock.calls).toEqual([['alice'], ['bob']]);

      await act(async () => {
        currentRequest.resolve([session('bob', 'Current account grid')]);
      });
      expect(screen.getByText('Current account grid')).toBeInTheDocument();

      await act(async () => {
        oldRequest.resolve([session('alice', 'Previous account grid')]);
      });
      expect(screen.getByText('Current account grid')).toBeInTheDocument();
      expect(screen.queryByText('Previous account grid')).not.toBeInTheDocument();
      expect(useAppStore.getState().sessions.map((entry) => entry.userId)).toEqual(['bob']);
    } finally {
      fetch.mockRestore();
    }
  });

  it('does not publish a stale error or clear the newer request loading state', async () => {
    const oldRequest = deferred<SavedSession[]>();
    const currentRequest = deferred<SavedSession[]>();
    const fetch = vi.spyOn(sessionStorage, 'getSessions')
      .mockReturnValueOnce(oldRequest.promise)
      .mockReturnValueOnce(currentRequest.promise);

    try {
      const view = render(savedSessions('alice'));
      view.rerender(savedSessions('bob'));
      await act(async () => {
        oldRequest.reject(new Error('IndexedDB fixture error'));
      });

      expect(screen.getByText('Loading sessions…')).toBeInTheDocument();
      expect(screen.queryByText('Failed to load saved sessions.')).not.toBeInTheDocument();

      await act(async () => {
        currentRequest.resolve([session('bob', 'Current account grid')]);
      });
      expect(screen.getByText('Current account grid')).toBeInTheDocument();
    } finally {
      fetch.mockRestore();
    }
  });
});
