/**
 * Runs an asynchronous task in the background without blocking the HTTP response.
 *
 * Uses `platform?.context?.waitUntil` when available (standard Edge runtime primitive),
 * alongside `setTimeout` because Netlify Edge isolates have historically kept timer
 * callbacks alive when unawaited promises or alternative background approaches get killed.
 */
export const runInBackground = (
  task: () => Promise<unknown>,
  platform?: App.Platform,
  delayMs = 50
) => {
  const promise = new Promise<void>((resolve) => {
    // setTimeout is intentionally used here: on Netlify Edge, scheduling the work
    // via a timer prevents the runtime from prematurely terminating the background task.
    setTimeout(async () => {
      try {
        await task();
      } catch (err) {
        console.error('[background] Task failed:', err);
      } finally {
        resolve();
      }
    }, delayMs);
  });

  if (platform?.context?.waitUntil) {
    platform.context.waitUntil(promise);
  }
};