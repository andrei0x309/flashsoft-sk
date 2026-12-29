import { supabase } from '#/lib/db-client/supaClientFS.ts';
import { consumeCapToken } from '#/lib/index/cap.ts';
import { runInBackground } from '#/lib/utils/server/background.ts';
import { validateEmail } from '#/lib/utils/server/email.ts';
import { SECRET_EMAIL_ID as EMAIL_ID, SECRET_EMAIL_KEY as EMAIL_SECRET } from '$app/env/private';
import type { RequestHandler } from './$types';

const EMAIL_API_AUTH = 'https://api.sendpulse.com/oauth/access_token';
const EMAIL_API_ENDPOINT = 'https://api.sendpulse.com/smtp/emails';

export const POST: RequestHandler = async ({ request, platform }) => {
  let name, email, message, capToken;
  try {
    ({ name, email, message, capToken } = await request.json());
  } catch (_error) {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!email || !message) {
    return Response.json({ error: 'Missing required fields, email or message' }, { status: 400 });
  }
  if (!capToken) {
    return Response.json({ error: 'Missing required fields, capToken' }, { status: 400 });
  }
  if (message.length > 2000) {
    return Response.json({ error: 'Message too long' }, { status: 400 });
  }
  if (message.length < 10) {
    return Response.json({ error: 'Message too short' }, { status: 400 });
  }
  if ((name?.length ?? 0) > 150) {
    return Response.json({ error: 'Name too long' }, { status: 400 });
  }
  if (!validateEmail(email)) {
    return Response.json({ error: 'Invalid email' }, { status: 400 });
  }

  // Validate AND immediately invalidate the CAPTCHA token
  try {
    const isValidCaptcha = await consumeCapToken(capToken);
    if (!isValidCaptcha) {
      return Response.json({ error: 'Invalid or expired captcha' }, { status: 400 });
    }
  } catch (_error) {
    return Response.json({ error: 'Error validating captcha' }, { status: 500 });
  }

  try {
    const { data, error } = await supabase.from('fsk_email_token').select('*').eq('id', 1).limit(1);

    if (error) {
      return Response.json({ error: 'Error accessing auth token email DB' }, { status: 500 });
    }

    if (!data || !data[0]) {
      return Response.json({ error: 'Access token not found in DB' }, { status: 500 });
    }

    let token = typeof data[0].token === 'string' ? JSON.parse(data[0].token) : data[0].token;
    const now = Date.now();
    const oldExpiration = new Date(data[0]?.expiration ?? 0).getTime();

    // Refresh only if expired (with a 60s buffer) or missing access_token
    if (oldExpiration - 60_000 <= now || !token?.access_token) {
      const response = await fetch(EMAIL_API_AUTH, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'client_credentials',
          client_id: EMAIL_ID,
          client_secret: EMAIL_SECRET
        })
      });

      if (response.status !== 200) {
        console.error('Error getting auth token', await response.text());
        return Response.json({ error: 'Error Getting Auth Token' }, { status: 500 });
      }

      token = await response.json();
      const newExpiration = new Date(now + (token.expires_in ?? 3600) * 1000).toISOString();

      const { error: upsertError } = await supabase.from('fsk_email_token').upsert({ id: 1, token: JSON.stringify(token), expiration: newExpiration });

      if (upsertError) {
        console.error('Error updating token in DB', JSON.stringify(upsertError));
      }
    }

    const emailMessage = {
      email: {
        text: message,
        subject: `New message from ${name || 'anonymous'} (${email})`,
        from: {
          name: 'Flashsoft Website',
          email: 'website@flashsoft.eu'
        },
        to: [
          {
            name: 'Andrei O.',
            email: 'andrei@flashsoft.eu'
          }
        ]
      }
    };

    const response = await fetch(EMAIL_API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token?.access_token}`
      },
      body: JSON.stringify(emailMessage)
    });

    if (response.status !== 200) {
      return Response.json({ error: 'Error Sending email to API' }, { status: 500 });
    }

    runInBackground(
      async () => {
        await supabase.from('fsk_email_copy').insert({ json: JSON.stringify(emailMessage) });
      },
      platform,
    );

    return Response.json({ data: 'ok' }, { status: 200 });
  } catch (e) {
    return Response.json({ error: `Internal Server Error: ${String(e)}` }, { status: 500 });
  }
};
