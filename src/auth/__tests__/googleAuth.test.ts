import { describe, it, expect, beforeEach } from 'vitest';
import { decodeGoogleCredential, persistAuthUser, loadPersistedAuthUser, clearPersistedAuthUser } from '../../auth/googleAuth';

describe('decodeGoogleCredential', () => {
  it('returns null for an invalid token string', () => {
    expect(decodeGoogleCredential('not.a.jwt')).toBeNull();
  });

  it('returns null for an empty string', () => {
    expect(decodeGoogleCredential('')).toBeNull();
  });

  it('returns null for a clearly expired token', () => {
    // Minimal JWT with exp in the past
    // header: {"alg":"RS256","typ":"JWT"} payload: {"sub":"123","name":"Test","email":"t@t.com","picture":"","given_name":"Test","exp":1}
    const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).replace(/=/g, '');
    const payload = btoa(JSON.stringify({
      sub: '123', name: 'Test', email: 't@t.com', picture: '', given_name: 'Test', exp: 1
    })).replace(/=/g, '');
    const expired = `${header}.${payload}.fakesig`;
    expect(decodeGoogleCredential(expired)).toBeNull();
  });
});

describe('auth persistence', () => {
  const mockUser = {
    sub: 'user-123',
    name: 'Test User',
    email: 'test@example.com',
    picture: 'https://example.com/pic.jpg',
    given_name: 'Test',
  };

  beforeEach(() => {
    clearPersistedAuthUser();
  });

  it('loads null when nothing is persisted', () => {
    expect(loadPersistedAuthUser()).toBeNull();
  });

  it('persists and loads a user', () => {
    persistAuthUser(mockUser);
    const loaded = loadPersistedAuthUser();
    expect(loaded).toEqual(mockUser);
  });

  it('clears persisted user', () => {
    persistAuthUser(mockUser);
    clearPersistedAuthUser();
    expect(loadPersistedAuthUser()).toBeNull();
  });
});
