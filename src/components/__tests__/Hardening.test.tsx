import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { act } from 'react';
import { ReplaceVideoDialog } from '../Grid/ReplaceVideoDialog';
import { GlobalControls } from '../Grid/GlobalControls';
import { VideoTile } from '../Grid/VideoTile';
import { UserMenu } from '../Auth/UserMenu';
import { AuthContext, type AuthContextValue } from '../../auth/authContextInstance';
import { useAppStore } from '../../store/useAppStore';
import { MAX_TILES } from '../../constants';
import {
  loadYouTubeApi,
  _resetYouTubeApiPromiseForTests,
} from '../../hooks/useYouTubePlayer';

const mockUpdateSessionVideos = vi.fn().mockResolvedValue({
  id: 'sess-1',
  name: 'My Grid',
  userId: 'local-guest',
  videoIds: ['dQw4w9WgXcQ'],
  urls: ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
  createdAt: 1,
  updatedAt: 2,
});

vi.mock('../../hooks/useSessions', () => ({
  useSessions: () => ({
    sessions: [],
    isLoading: false,
    error: null,
    fetchSessions: vi.fn(),
    createSession: vi.fn(),
    renameSession: vi.fn(),
    deleteSession: vi.fn(),
    updateSessionVideos: mockUpdateSessionVideos,
    clearAllSessions: vi.fn(),
  }),
}));

function makeAuthCtx(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    user: null,
    isLoading: false,
    signIn: vi.fn(() => true),
    signOut: vi.fn(),
    error: null,
    ...overrides,
  };
}

describe('ReplaceVideoDialog strict URL validation', () => {
  it('rejects non-YouTube domains with embedded YouTube IDs', async () => {
    const user = userEvent.setup();
    const onReplace = vi.fn();
    render(
      <ReplaceVideoDialog
        currentVideoId="dQw4w9WgXcQ"
        onReplace={onReplace}
        onCancel={vi.fn()}
      />
    );

    await user.type(screen.getByRole('textbox'), 'https://evil.com/?youtu.be/xvFZjo5PgG0');
    await user.click(screen.getByRole('button', { name: /^replace$/i }));

    expect(onReplace).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('rejects >11-char IDs and accepts valid HTTPS YouTube URLs', async () => {
    const user = userEvent.setup();
    const onReplace = vi.fn();
    render(
      <ReplaceVideoDialog
        currentVideoId="dQw4w9WgXcQ"
        onReplace={onReplace}
        onCancel={vi.fn()}
      />
    );

    const input = screen.getByRole('textbox');
    await user.type(input, 'https://www.youtube.com/watch?v=xvFZjo5PgG0123');
    await user.click(screen.getByRole('button', { name: /^replace$/i }));
    expect(onReplace).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, 'https://www.youtube.com/live/xvFZjo5PgG0?si=test');
    await user.click(screen.getByRole('button', { name: /^replace$/i }));
    expect(onReplace).toHaveBeenCalledWith(
      expect.objectContaining({ videoId: 'xvFZjo5PgG0' })
    );
  });
});

describe('GlobalControls workflow fixes', () => {
  beforeEach(() => {
    mockUpdateSessionVideos.mockClear();
    act(() => {
      useAppStore.getState().clearVideos();
      useAppStore.getState().clearCurrentSession();
      useAppStore.getState().setView('grid');
    });
  });

  it('keeps Back to Dashboard button visible even at MAX_TILES (12)', () => {
    const twelve = Array.from({ length: MAX_TILES }, (_, i) => ({
      id: `v-${i}`,
      videoId: `videoid${String(i).padStart(4, '0')}`.slice(0, 11),
      url: `https://www.youtube.com/watch?v=videoid${String(i).padStart(4, '0')}`.slice(0, 43),
      title: null,
      addedAt: Date.now(),
    }));

    act(() => {
      useAppStore.getState().setVideos(twelve);
    });

    render(
      <AuthContext.Provider value={makeAuthCtx()}>
        <GlobalControls />
      </AuthContext.Provider>
    );

    const backBtn = screen.getByRole('button', { name: /back to dashboard/i });
    expect(backBtn).toBeInTheDocument();
  });

  it('updates existing session via updateSessionVideos when currentSessionId is set', async () => {
    const user = userEvent.setup();
    act(() => {
      useAppStore.getState().setVideos([
        {
          id: 'v-1',
          videoId: 'dQw4w9WgXcQ',
          url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          title: null,
          addedAt: Date.now(),
        },
      ]);
      useAppStore.getState().setCurrentSession('sess-1', 'My Grid');
    });

    render(
      <AuthContext.Provider value={makeAuthCtx()}>
        <GlobalControls />
      </AuthContext.Provider>
    );

    await user.click(screen.getByRole('button', { name: /update saved session/i }));
    await user.click(screen.getByRole('button', { name: /^update$/i }));

    expect(mockUpdateSessionVideos).toHaveBeenCalledWith(
      'sess-1',
      ['dQw4w9WgXcQ'],
      ['https://www.youtube.com/watch?v=dQw4w9WgXcQ']
    );
  });
});

describe('VideoTile autoplay notice behavior', () => {
  it('does not show autoplay-blocked warning after manual Pause', () => {
    const entry = {
      id: 'tile-1',
      videoId: 'dQw4w9WgXcQ',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      title: 'Test Video',
      addedAt: Date.now(),
    };

    act(() => {
      useAppStore.getState().setVideos([entry]);
      useAppStore.getState().setPlayerStatus(entry.id, 'playing');
    });

    render(<VideoTile entry={entry} />);

    fireEvent.click(screen.getByRole('button', { name: /^pause$/i }));
    act(() => {
      useAppStore.getState().setPlayerStatus(entry.id, 'paused');
    });

    expect(
      screen.queryByText(/browser requires user interaction before autoplay/i)
    ).not.toBeInTheDocument();
  });
});

describe('UserMenu security & optional auth UI', () => {
  it('shows Sign in and Privacy buttons when unauthenticated', () => {
    render(
      <AuthContext.Provider value={makeAuthCtx({ user: null })}>
        <UserMenu />
      </AuthContext.Provider>
    );
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /privacy/i })).toBeInTheDocument();
  });

  it('sets referrerPolicy="no-referrer" and falls back to initials on image error', () => {
    render(
      <AuthContext.Provider
        value={makeAuthCtx({
          user: {
            sub: 'sub-1',
            name: 'Alice Smith',
            email: 'alice@example.com',
            picture: 'https://lh3.googleusercontent.com/avatar.png',
            given_name: 'Alice',
          },
        })}
      >
        <UserMenu />
      </AuthContext.Provider>
    );

    const img = screen.getByRole('img', { name: 'Alice Smith' });
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
    fireEvent.error(img);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });
});

describe('loadYouTubeApi error recovery', () => {
  beforeEach(() => {
    _resetYouTubeApiPromiseForTests();
    document.getElementById('yt-iframe-api')?.remove();
    delete (window as unknown as { YT?: unknown }).YT;
  });

  it('rejects and resets apiLoadPromise when the script fails to load', async () => {
    const promise = loadYouTubeApi();
    const script = document.getElementById('yt-iframe-api');
    expect(script).not.toBeNull();

    fireEvent.error(script!);
    await expect(promise).rejects.toThrow(/failed to load/i);

    // Subsequent retry creates a fresh promise instead of returning rejected cache
    const retryPromise = loadYouTubeApi();
    expect(retryPromise).not.toBe(promise);
    const retryScript = document.getElementById('yt-iframe-api');
    expect(retryScript).not.toBeNull();
    fireEvent.error(retryScript!);
    await expect(retryPromise).rejects.toThrow();
  });
});
