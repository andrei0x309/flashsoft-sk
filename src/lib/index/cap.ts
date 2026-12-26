import crypto from 'node:crypto';
import { getDiffFromNow } from '#/lib/common/misc.ts';
import { supabase } from '#/lib/db-client/supaClientFS.ts';
import { Cap } from '#/lib/vendor/cap-server.ts';

export interface CapState {
  challengesList: Record<
    string,
    {
      challenge: [string, string][];
      token: string;
      expires: number;
    }
  >;
  tokensList: Record<string, number>;
}

export const loadCapState = async (): Promise<CapState | null> => {
  try {
    const { data } = await supabase.from('fsk_store').select('*').eq('name', 'capState').single();
    if (!data || getDiffFromNow(data.updated_at, 'minutes') > 20) {
      return null;
    }
    return data.value_json as CapState;
  } catch (_e) {
    return null;
  }
};

export const updateCapState = async (state: CapState) => {
  try {
    const now = Date.now();
    const newState: CapState = {
      challengesList: {},
      tokensList: {}
    };

    for (const [key, val] of Object.entries(state.challengesList ?? {})) {
      if (Number(val.expires) > now) {
        newState.challengesList[key] = val;
      }
    }

    for (const [key, expires] of Object.entries(state.tokensList ?? {})) {
      if (Number(expires) > now) {
        newState.tokensList[key] = expires;
      }
    }

    await supabase.from('fsk_store').upsert({
      name: 'capState',
      value_json: newState,
      updated_at: new Date().toISOString()
    });
  } catch (e) {
    console.error('Failed to update capState:', e);
  }
};

export const getCapChallengeConfig = () => {
  return {
    challengeCount: 30,
    challengeSize: 28,
    challengeDifficulty: 4,
    expiresMs: 900000,
    store: true
  };
};

export const getCapInstanceAndState = async () => {
  const defaultState: CapState = {
    challengesList: {},
    tokensList: {}
  };

  const state = (await loadCapState()) || defaultState;

  return {
    cap: new Cap({
      state: state as any,
      noFSState: true
    }),
    state
  };
};

export const consumeCapToken = async (capToken: string): Promise<boolean> => {
  if (!capToken || !capToken.includes(':')) return false;

  const { cap, state } = await getCapInstanceAndState();
  const { success } = await cap.validateToken(capToken, { keepToken: false });

  if (!success) return false;

  // Compute the storage key and delete it so the token cannot be reused
  const [id, vertoken] = capToken.split(':');
  const hash = crypto.createHash('sha256').update(vertoken).digest('hex');
  const key = `${id}:${hash}`;

  delete state.tokensList[key];
  await updateCapState(state);

  return true;
};
