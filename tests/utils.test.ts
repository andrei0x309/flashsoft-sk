import { describe, expect, it } from 'bun:test';
import crypto from 'node:crypto';
import { getDiffFromNow } from '#/lib/common/misc.ts';
import { getPrjFeatureImage, makeTitle } from '#/lib/utils/common.ts';
import { optionalChain } from '#/lib/utils/index.ts';
import { extractPage } from '#/lib/utils/page.ts';
import { validateEmail } from '#/lib/utils/server/email.ts';
import { renderRobots } from '#/lib/utils/server/robots.ts';
import { Cap } from '#/lib/vendor/cap-server.ts';

describe('common & page utilities', () => {
  it('slugifies titles with makeTitle', () => {
    expect(makeTitle('Hello World! 2026')).toBe('hello-world--2026');
  });

  it('builds project feature image paths', () => {
    expect(getPrjFeatureImage('clear-wallet.svg')).toBe('/res/project/feature-img/clear-wallet.svg');
  });

  it('computes elapsed time differences', () => {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    expect(getDiffFromNow(tenMinutesAgo, 'minutes')).toBe(10);
  });

  it('extracts page numbers from rest paths', () => {
    expect(extractPage('')).toBe(1);
    expect(extractPage('page/3')).toBe(3);
    expect(() => extractPage('page/0')).toThrow();
  });

  it('chains conditional transformations via optionalChain', () => {
    const res = optionalChain(5)
      .if(true, (n: number) => n * 2)
      .if(false, (n: number) => n + 100)
      .end();
    expect(res).toBe(10);
  });
});

describe('server utilities & Cap PoW', () => {
  it('validates email addresses properly', () => {
    expect(validateEmail('andrei@flashsoft.eu')).toBeTruthy();
    expect(validateEmail('invalid-email')).toBeNull();
  });

  it('renders robots.txt with sitemap URL', () => {
    const robots = renderRobots();
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Sitemap: https://flashsoft.eu');
  });

  it('creates and redeems a Cap proof-of-work challenge', async () => {
    const cap = new Cap({ noFSState: true });
    const { challenge, token } = cap.createChallenge({
      challengeCount: 2,
      challengeSize: 16,
      challengeDifficulty: 2,
      expiresMs: 60_000,
      store: true
    });

    const solutions: [string, string, string][] = challenge.map(([salt, target]) => {
      let nonce = 0;
      while (true) {
        const hash = crypto.createHash('sha256').update(`${salt}${nonce}`).digest('hex');
        if (hash.startsWith(target)) {
          return [salt, target, String(nonce)];
        }
        nonce++;
      }
    });

    const redeemed = await cap.redeemChallenge({ token: token!, solutions });
    expect(redeemed.success).toBe(true);
    expect(redeemed.token).toContain(':');
  });
});
