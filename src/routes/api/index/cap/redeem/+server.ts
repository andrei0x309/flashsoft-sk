import { redeemAndStoreChallenge } from '#/lib/index/cap.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  try {
    const { token, solutions } = await request.json();

    if (!token || !solutions) {
      return Response.json({ success: false }, { status: 400 });
    }

    const result = await redeemAndStoreChallenge(token, solutions);
    return Response.json(result, { status: result.success ? 200 : 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ success: false }, { status: 400 });
  }
};
