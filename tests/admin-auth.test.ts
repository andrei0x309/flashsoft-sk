import { describe, expect, it, mock, spyOn } from 'bun:test';

let role = 'admin';
mock.module('$app/env/private', () => ({ SECRET_ADMIN_SESSION: 'test-secret-with-at-least-thirty-two-characters' }));
mock.module('#/lib/db-client/supaClientFS.ts', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: role === 'admin' ? { id: 1 } : null, error: null }) })
        })
      })
    })
  }
}));

const { createSession, isAdmin, passwordHash } = await import('#/lib/utils/server/admin-auth.ts');

describe('admin sessions', () => {
  it('uses the blog password hash format', async () => {
    expect(await passwordHash('password')).toBe('XohImNooBHFR0OVvjcYpJ3NgPQ1qq73WKhHvch0VQtg=');
  });

  it('rejects tampered sessions and rechecks the admin role', async () => {
    const token = await createSession(1);
    expect(await isAdmin(token)).toBe(true);
    expect(await isAdmin(`${token}x`)).toBe(false);
    role = 'editor';
    expect(await isAdmin(token)).toBe(false);
    role = 'admin';
  });

  it('expires sessions after two days', async () => {
    const now = 1_800_000_000_000;
    const clock = spyOn(Date, 'now').mockReturnValue(now);
    try {
      const token = await createSession(1);
      clock.mockReturnValue(now + 2 * 24 * 60 * 60 * 1000 - 1);
      expect(await isAdmin(token)).toBe(true);
      clock.mockReturnValue(now + 2 * 24 * 60 * 60 * 1000);
      expect(await isAdmin(token)).toBe(false);
    } finally {
      clock.mockRestore();
    }
  });
});
