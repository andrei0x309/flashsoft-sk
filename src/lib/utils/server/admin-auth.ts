import { SECRET_ADMIN_SESSION } from '$app/env/private';
import { supabase } from '#/lib/db-client/supaClientFS.ts';

export const adminCookie = 'fsk-admin-session';
export const sessionSeconds = 60 * 60 * 24 * 2;
const encoder = new TextEncoder();

export function adminConfigured() {
  return Boolean(SECRET_ADMIN_SESSION && SECRET_ADMIN_SESSION.length >= 32);
}

async function key() {
  if (!adminConfigured() || !SECRET_ADMIN_SESSION) throw new Error('Admin session secret is not configured.');
  return crypto.subtle.importKey('raw', encoder.encode(SECRET_ADMIN_SESSION), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(value: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error('Invalid encoding');
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64 + '='.repeat((4 - base64.length % 4) % 4)), (char) => char.charCodeAt(0));
}

export async function passwordHash(password: string) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(password)));
  return btoa(String.fromCharCode(...hash));
}

export async function createSession(id: number) {
  const payload = encode(encoder.encode(JSON.stringify({ id, exp: Date.now() + sessionSeconds * 1000 })));
  const signature = await crypto.subtle.sign('HMAC', await key(), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}

export async function isAdmin(token: string | undefined) {
  if (!adminConfigured() || !token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  let payload: { id?: number; exp?: number };
  try {
    const valid = await crypto.subtle.verify('HMAC', await key(), decode(parts[1]), encoder.encode(parts[0]));
    if (!valid) return false;
    payload = JSON.parse(new TextDecoder().decode(decode(parts[0])));
  } catch {
    return false;
  }
  if (!Number.isSafeInteger(payload.id) || !payload.exp || payload.exp <= Date.now()) return false;
  const { data, error } = await supabase.from('fsk_blog_author').select('id').eq('id', payload.id).eq('role', 'admin').maybeSingle();
  if (error) {
    console.error('Admin session lookup failed:', error);
    throw new Error('Unable to verify admin session.');
  }
  return Boolean(data);
}
