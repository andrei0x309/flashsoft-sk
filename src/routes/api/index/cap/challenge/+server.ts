import { createAndStoreChallenge } from '#/lib/index/cap.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ platform }) => {
  const newChallenge = await createAndStoreChallenge(platform);
  return Response.json(newChallenge);
};
