import { getCapInstanceAndState, updateCapState } from '#/lib/index/cap.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = await request.json();
    const { token, solutions } = body;

    if (!token || !solutions) {
      return Response.json({ success: false }, { status: 400 });
    }

    const { cap, state } = await getCapInstanceAndState();
    const result = await cap.redeemChallenge({ token, solutions });

    if (result.success) {
      await updateCapState(state);
      console.info('[cap] Challenge redeemed');
    }

    return Response.json(result, { status: result.success ? 200 : 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ success: false }, { status: 400 });
  }
};
