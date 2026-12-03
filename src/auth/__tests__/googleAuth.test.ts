import { describe, it, expect, beforeEach } from 'vitest';
import {
  decodeGoogleCredential,
  persistAuthUser,
  loadPersistedAuthUser,
  clearPersistedAuthUser,
} from '../../auth/googleAuth';
import { SESSION_STORAGE_AUTH_KEY } from '../../constants';

function makeJwt(payloadObj: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).replace(/=/g, '');
  const payload = btoa(JSON.stringify(payloadObj)).replace(/=/g, '');
  return `${header}.${payload}.fakesig`;
}

describe('decodeGoogleCredential', () => {
  const futureExp = Math.floor(Date.now() / 1000) + 3600;

  it('returns null for an invalid token string', () => {
    expect(decodeGoogleCredential('not.a.jwt')).toBeNull();
  });

  it('returns null for an empty string', () => {
    expect(decodeGoogleCredential('')).toBeNull();
  });

  it('returns null for a clearly expired token', () => {
    const expired = makeJwt({
      sub: '123',
      name: 'Test',
      email: 't@t.com',
      picture: 'https://lh3.googleusercontent.com/a.png',
      given_name: 'Test',
      iss: 'https://accounts.google.com',
      exp: 1,
    });
    expect(decodeGoogleCredential(expired)).toBeNull();
  });

  it('returns null when exp is missing or non-numeric', () => {
    const noExp = makeJwt({
      sub: '123',
      name: 'Test',
      email: 't@t.com',
      iss: 'https://accounts.google.com',
    });
    expect(decodeGoogleCredential(noExp)).toBeNull();
  });

  it('returns null when iss is not an allowed Google issuer', () => {
    const badIss = makeJwt({
      sub: '123',
      name: 'Test',
      email: 't@t.com',
      iss: 'https://evil.example.com',
      exp: futureExp,
    });
    expect(decodeGoogleCredential(badIss)).toBeNull();
  });

  it('returns null when aud mismatches expectedClientId', () => {
    const badAud = makeJwt({
      sub: '123',
      name: 'Test',
      email: 't@t.com',
      iss: 'https://accounts.google.com',
      aud: 'wrong-client.apps.googleusercontent.com',
      exp: futureExp,
    });
    expect(
      decodeGoogleCredential(badAud, 'expected-client.apps.googleusercontent.com')
    ).toBeNull();
  });

  it('returns null when sub is missing or empty', () => {
    const noSub = makeJwt({
      sub: '',
      name: 'Test',
      email: 't@t.com',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    });
    expect(decodeGoogleCredential(noSub)).toBeNull();
  });

  it('strips non-https picture URLs and accepts valid Google claims', () => {
    const token = makeJwt({
      sub: 'user-123',
      name: 'Test User',
      email: 't@t.com',
      picture: 'http://insecure.example.com/pic.png',
      given_name: 'Test',
      iss: 'accounts.google.com',
      aud: 'expected-client.apps.googleusercontent.com',
      exp: futureExp,
    });
    const decoded = decodeGoogleCredential(
      token,
      'expected-client.apps.googleusercontent.com'
    );
    expect(decoded).toEqual({
      sub: 'user-123',
      name: 'Test User',
      email: 't@t.com',
      picture: '',
      given_name: 'Test',
    });
  });

  it('preserves valid https picture URL', () => {
    const token = makeJwt({
      sub: 'user-456',
      name: 'Jane Doe',
      email: 'jane@example.com',
      picture: 'https://lh3.googleusercontent.com/avatar.jpg',
      given_name: 'Jane',
      iss: 'https://accounts.google.com',
      exp: futureExp,
    });
    const decoded = decodeGoogleCredential(token, null);
    expect(decoded?.picture).toBe('https://lh3.googleusercontent.com/avatar.jpg');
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

  it('rejects malformed or insecure sessionStorage payloads', () => {
    window.sessionStorage.setItem(
      SESSION_STORAGE_AUTH_KEY,
      JSON.stringify({ sub: '123', name: 'A', email: 'a@b.c', given_name: 'A', picture: 'javascript:alert(1)' })
    );
    expect(loadPersistedAuthUser()).toBeNull();

    window.sessionStorage.setItem(SESSION_STORAGE_AUTH_KEY, '{"bad":true}');
    expect(loadPersistedAuthUser()).toBeNull();
  });
});
