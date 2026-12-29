import crypto from 'node:crypto';
import { supabase } from '#/lib/db-client/supaClientFS.ts';
import { runInBackground } from '#/lib/utils/server/background.ts';
import { Cap } from '#/lib/vendor/cap-server.ts';

let lastCleanupAt = 0;
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

export const getCapChallengeConfig = () => ({
  challengeCount: 30,
  challengeSize: 28,
  challengeDifficulty: 4,
  expiresMs: 900_000,
  store: true
});

/**
 * Periodically removes expired challenges and tokens from `fsk_cap` in the background
 * so the table doesn't grow indefinitely without slowing down user requests.
 */
const scheduleCapCleanup = (platform?: App.Platform) => {
  const now = Date.now();
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) return;

  lastCleanupAt = now;

  // Run cleanup via setTimeout + waitUntil so Netlify Edge does not kill the DELETE
  // query after returning the CAPTCHA challenge response to the client.
  runInBackground(async () => {
    const { error } = await supabase.from('fsk_cap').delete().lt('expires_at', Date.now());
    if (error) {
      console.error('[cap] Failed to clean up expired rows:', error);
    }
  }, platform);
};

export const createAndStoreChallenge = async (platform?: App.Platform) => {
  const cap = new Cap({ noFSState: true });
  const generated = cap.createChallenge(getCapChallengeConfig());

  if (generated.token) {
    await supabase.from('fsk_cap').insert({
      key: generated.token,
      type: 'challenge',
      payload: generated.challenge,
      expires_at: generated.expires
    });
  }

  scheduleCapCleanup(platform);

  return generated;
};

export const redeemAndStoreChallenge = async (token: string, solutions: [string, string, string][]) => {
  const { data: row } = await supabase
    .from('fsk_cap')
    .delete()
    .eq('key', token)
    .eq('type', 'challenge')
    .select('*')
    .single();

  if (!row || Number(row.expires_at) < Date.now()) {
    return { success: false, message: 'Challenge expired' };
  }

  const cap = new Cap({
    noFSState: true,
    state: {
      challengesList: {
        [token]: {
          challenge: row.payload,
          expires: Number(row.expires_at),
          token
        }
      },
      tokensList: {}
    }
  });

  const result = await cap.redeemChallenge({ token, solutions });

  if (result.success && result.token && result.expires) {
    const [id, vertoken] = result.token.split(':');
    const hash = crypto.createHash('sha256').update(vertoken).digest('hex');

    await supabase.from('fsk_cap').insert({
      key: `${id}:${hash}`,
      type: 'token',
      payload: null,
      expires_at: result.expires
    });
  }

  return result;
};

export const consumeCapToken = async (capToken: string): Promise<boolean> => {
  if (!capToken || typeof capToken !== 'string') return false;

  const [id, vertoken] = capToken.split(':');
  if (!id || !vertoken) return false;

  const hash = crypto.createHash('sha256').update(vertoken).digest('hex');
  const key = `${id}:${hash}`;

  const { data: row } = await supabase
    .from('fsk_cap')
    .delete()
    .eq('key', key)
    .eq('type', 'token')
    .select('expires_at')
    .single();

  if (!row || Number(row.expires_at) < Date.now()) {
    return false;
  }

  return true;
};
