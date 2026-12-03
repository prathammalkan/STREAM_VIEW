import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { act } from 'react';
import { useAppStore } from '../../store/useAppStore';

// Minimal stubs for heavy dependencies
vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { sub: 'test-user', name: 'Test', email: 't@t.com', picture: '', given_name: 'Test' },
    isLoading: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
    error: null,
  }),
}));

vi.mock('../../hooks/useSessions', () => ({
  useSessions: () => ({
    sessions: [],
    isLoading: false,
    error: null,
    fetchSessions: vi.fn(),
    createSession: vi.fn(),
    renameSession: vi.fn(),
    deleteSession: vi.fn(),
    updateSessionVideos: vi.fn(),
    clearAllSessions: vi.fn(),
  }),
}));

import { UrlInput } from '../../components/Dashboard/UrlInput';

// The button's accessible name is set via aria-label
const CREATE_BTN_LABEL = /create video grid from pasted urls/i;

describe('UrlInput', () => {
  beforeEach(() => {
    act(() => {
      useAppStore.getState().setView('dashboard');
      useAppStore.getState().setRawInput('');
      useAppStore.getState().clearVideos();
    });
  });

  it('renders the textarea and Create Grid button', () => {
    render(<UrlInput />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: CREATE_BTN_LABEL })).toBeInTheDocument();
  });

  it('Create Grid button is disabled when input is empty', () => {
    render(<UrlInput />);
    expect(screen.getByRole('button', { name: CREATE_BTN_LABEL })).toBeDisabled();
  });

  it('button is enabled when input has content', async () => {
    const user = userEvent.setup();
    render(<UrlInput />);
    await user.type(screen.getByRole('textbox'), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(screen.getByRole('button', { name: CREATE_BTN_LABEL })).not.toBeDisabled();
  });

  it('shows validation errors for invalid URLs', async () => {
    const user = userEvent.setup();
    render(<UrlInput />);
    await user.type(screen.getByRole('textbox'), 'https://vimeo.com/123');
    await user.click(screen.getByRole('button', { name: CREATE_BTN_LABEL }));
    // Should show validation summary with the invalid URL
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('accepts valid YouTube URLs and navigates to grid view', async () => {
    const user = userEvent.setup();
    render(<UrlInput />);
    await user.type(
      screen.getByRole('textbox'),
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    );
    await user.click(screen.getByRole('button', { name: CREATE_BTN_LABEL }));
    // Should navigate to grid view
    expect(useAppStore.getState().view).toBe('grid');
    expect(useAppStore.getState().videos).toHaveLength(1);
    expect(useAppStore.getState().videos[0].videoId).toBe('dQw4w9WgXcQ');
  });

  it('preserves mixed invalid URLs for review before entering grid', async () => {
    const user = userEvent.setup({ delay: null });
    render(<UrlInput />);
    const textarea = screen.getByRole('textbox');
    await user.click(textarea);
    await user.paste(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://vimeo.com/123'
    );
    await user.click(screen.getByRole('button', { name: CREATE_BTN_LABEL }));

    expect(useAppStore.getState().view).toBe('dashboard');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    const continueBtn = screen.getByRole('button', { name: /continue with 1 valid video/i });
    await user.click(continueBtn);

    expect(useAppStore.getState().view).toBe('grid');
    expect(useAppStore.getState().videos).toHaveLength(1);
  });

  it('enforces maximum 12 URLs', async () => {
    const user = userEvent.setup({ delay: null });
    render(<UrlInput />);
    // Build 15 valid YouTube URLs with proper 11-char IDs
    const makeId = (i: number) => `videoid${String(i).padStart(4, '0')}`.slice(0, 11);
    const urls = Array.from({ length: 15 }, (_, i) =>
      `https://www.youtube.com/watch?v=${makeId(i)}`
    ).join('\n');
    const textarea = screen.getByRole('textbox');
    await user.click(textarea);
    await user.paste(urls);
    await user.click(screen.getByRole('button', { name: CREATE_BTN_LABEL }));
    // Should cap at 12
    expect(useAppStore.getState().videos.length).toBeLessThanOrEqual(12);
  }, 10000);
});
