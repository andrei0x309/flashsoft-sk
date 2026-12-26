import { getCapChallengeConfig, getCapInstanceAndState, updateCapState } from '#/lib/index/cap.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async () => {
  const { cap, state } = await getCapInstanceAndState();

  const newChallenge = cap.createChallenge(getCapChallengeConfig());
  await updateCapState(state);

  return Response.json(newChallenge);
};
