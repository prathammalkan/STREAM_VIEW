import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { MAX_TILES } from '../../constants';
import type { VideoEntry } from '../../types';

function makeEntry(videoId: string, index: number): VideoEntry {
  return {
    id: `entry-${index}`,
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    title: null,
    addedAt: Date.now(),
  };
}

describe('useAppStore', () => {
  beforeEach(() => {
    act(() => {
      useAppStore.getState().clearVideos();
      useAppStore.getState().setView('dashboard');
      useAppStore.getState().setRawInput('');
    });
  });

  it('starts with an empty video list', () => {
    expect(useAppStore.getState().videos).toHaveLength(0);
  });

  it('sets videos and respects MAX_TILES limit', () => {
    const tooMany = Array.from({ length: MAX_TILES + 5 }, (_, i) =>
      makeEntry(`videoid${i}xx`.slice(0, 11), i)
    );
    act(() => useAppStore.getState().setVideos(tooMany));
    expect(useAppStore.getState().videos).toHaveLength(MAX_TILES);
  });

  it('adds a single video', () => {
    const entry = makeEntry('dQw4w9WgXcQ', 0);
    act(() => useAppStore.getState().addVideo(entry));
    expect(useAppStore.getState().videos).toHaveLength(1);
    expect(useAppStore.getState().videos[0].videoId).toBe('dQw4w9WgXcQ');
  });

  it('does not add video when at MAX_TILES', () => {
    const entries = Array.from({ length: MAX_TILES }, (_, i) =>
      makeEntry(`videoid${i}xx`.slice(0, 11), i)
    );
    act(() => useAppStore.getState().setVideos(entries));
    const extra = makeEntry('extravideos', MAX_TILES);
    act(() => useAppStore.getState().addVideo(extra));
    expect(useAppStore.getState().videos).toHaveLength(MAX_TILES);
  });

  it('removes a video by id', () => {
    const entry = makeEntry('dQw4w9WgXcQ', 0);
    act(() => { useAppStore.getState().addVideo(entry); });
    act(() => { useAppStore.getState().removeVideo(entry.id); });
    expect(useAppStore.getState().videos).toHaveLength(0);
  });

  it('replaces a video without affecting others', () => {
    const e1 = makeEntry('dQw4w9WgXcQ', 0);
    const e2 = makeEntry('xvFZjo5PgG0', 1);
    const newEntry = makeEntry('newvideoidxyz'.slice(0, 11), 2);
    act(() => {
      useAppStore.getState().addVideo(e1);
      useAppStore.getState().addVideo(e2);
    });
    act(() => useAppStore.getState().replaceVideo(e1.id, newEntry));
    const videos = useAppStore.getState().videos;
    expect(videos).toHaveLength(2);
    expect(videos[0].id).toBe(newEntry.id);
    expect(videos[1].id).toBe(e2.id);
  });

  it('clears all videos', () => {
    act(() => {
      useAppStore.getState().addVideo(makeEntry('dQw4w9WgXcQ', 0));
      useAppStore.getState().clearVideos();
    });
    expect(useAppStore.getState().videos).toHaveLength(0);
    expect(useAppStore.getState().playerStates).toEqual({});
  });

  it('switches view', () => {
    act(() => useAppStore.getState().setView('grid'));
    expect(useAppStore.getState().view).toBe('grid');
    act(() => useAppStore.getState().setView('dashboard'));
    expect(useAppStore.getState().view).toBe('dashboard');
  });

  it('adds and removes toasts', () => {
    act(() => useAppStore.getState().addToast('success', 'Test toast', 0));
    const toasts = useAppStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0].message).toBe('Test toast');
    act(() => useAppStore.getState().removeToast(toasts[0].id));
    expect(useAppStore.getState().toasts).toHaveLength(0);
  });

  it('updates player state for a specific tile without affecting others', () => {
    const e1 = makeEntry('dQw4w9WgXcQ', 0);
    const e2 = makeEntry('xvFZjo5PgG0', 1);
    act(() => {
      useAppStore.getState().addVideo(e1);
      useAppStore.getState().addVideo(e2);
      useAppStore.getState().setPlayerStatus(e1.id, 'playing');
    });
    expect(useAppStore.getState().playerStates[e1.id].status).toBe('playing');
    expect(useAppStore.getState().playerStates[e2.id].status).toBe('idle');
  });
});
