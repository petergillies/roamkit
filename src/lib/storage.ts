import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { PublicTrip, Trip } from './types';
import { DEMO_TRIPS } from './seedDemo';

// Priority 1: Upstash Redis / Vercel KV (native Vercel Storage integration, never pauses)
const REDIS_REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// Priority 2: Supabase Postgres (optional)
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const AUTH_SECRET =
  process.env.TRIP_AUTH_SECRET || 'roamkit-local-dev-secret-change-in-prod';

const LOCAL_DATA_DIR = path.join(process.cwd(), '.data');
const LOCAL_FILE = path.join(LOCAL_DATA_DIR, 'trips.json');
const TMP_FILE = '/tmp/roamkit-trips.json';

function useUpstashRedis(): boolean {
  return Boolean(REDIS_REST_URL && REDIS_REST_TOKEN);
}

function useSupabase(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

export function toPublicTrip(trip: Trip): PublicTrip {
  const { passcodeHash, ...rest } = trip;
  return {
    ...rest,
    shortCode: trip.shortCode || deriveLegacyShortCode(trip.slug),
    hasPasscode: Boolean(passcodeHash),
  };
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode.trim().toLowerCase(), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash?: string): boolean {
  if (!storedHash) return true;
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(passcode.trim().toLowerCase(), salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

export function signUnlockToken(slug: string, passcodeHash: string): string {
  return crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${slug}:${passcodeHash}`)
    .digest('hex');
}

export function verifyUnlockToken(
  slug: string,
  passcodeHash: string | undefined,
  token?: string
): boolean {
  if (!passcodeHash) return true;
  if (!token) return false;
  const expected = signUnlockToken(slug, passcodeHash);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(token, 'hex'));
  } catch {
    return false;
  }
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'trip'}-${suffix}`;
}

/**
 * Generates an unambiguous 6-character uppercase short code (omits 0/O/1/I/L).
 */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateShortCode(): string {
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function deriveLegacyShortCode(slug: string): string {
  const hash = crypto.createHash('sha256').update(slug).digest();
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[hash[i] % CODE_ALPHABET.length];
  }
  return out;
}

/* ---------------- Upstash Redis / Vercel KV REST Adapter ---------------- */

async function redisCommand<T = unknown>(command: (string | number)[]): Promise<T | null> {
  const res = await fetch(REDIS_REST_URL!, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_REST_TOKEN!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstash Redis error (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { result?: T };
  return data.result ?? null;
}

async function redisPipeline(commands: (string | number)[][]): Promise<void> {
  const baseUrl = REDIS_REST_URL!.replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${REDIS_REST_TOKEN!}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstash Redis pipeline error (${res.status}): ${text}`);
  }
}

const tripKey = (slug: string) => `roamkit:trip:${slug}`;
const codeKey = (code: string) => `roamkit:code:${code.toUpperCase()}`;

/* ---------------- Local JSON File Store (Zero-Config Dev / Fallback) ---------------- */

async function readLocalStore(): Promise<Record<string, Trip>> {
  for (const filePath of [LOCAL_FILE, TMP_FILE]) {
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, Trip>;
      for (const demo of DEMO_TRIPS) {
        if (!parsed[demo.slug]) parsed[demo.slug] = demo;
      }
      return parsed;
    } catch {
      // try next path
    }
  }

  const seeded: Record<string, Trip> = {};
  for (const demo of DEMO_TRIPS) {
    seeded[demo.slug] = demo;
  }
  await writeLocalStore(seeded);
  return seeded;
}

async function writeLocalStore(data: Record<string, Trip>): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  try {
    await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
    await fs.writeFile(LOCAL_FILE, json, 'utf-8');
  } catch {
    await fs.writeFile(TMP_FILE, json, 'utf-8');
  }
}

/* ---------------- Supabase REST Adapter (Optional Alternative) ---------------- */

async function supabaseRequest(pathSuffix: string, init?: RequestInit) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${pathSuffix}`, {
    ...init,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY!}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
  return res;
}

/* ---------------- Public Storage API ---------------- */

/**
 * PRIVACY GUARANTEE:
 * Only returns static, anonymized example demo trips for the landing page.
 * User-created trips are NEVER listed publicly—they are only accessible via their direct link or short code.
 */
export async function listShowcaseTrips(): Promise<PublicTrip[]> {
  return DEMO_TRIPS.map(toPublicTrip);
}

export async function getTripBySlug(slug: string): Promise<Trip | null> {
  const cleanSlug = slug.trim().toLowerCase();

  if (useUpstashRedis()) {
    try {
      const raw = await redisCommand<string>(['GET', tripKey(cleanSlug)]);
      if (raw) {
        return JSON.parse(raw) as Trip;
      }
    } catch (err) {
      console.error('Upstash getTripBySlug error:', err);
    }
    const demo = DEMO_TRIPS.find((d) => d.slug === cleanSlug);
    return demo || null;
  }

  if (useSupabase()) {
    try {
      const res = await supabaseRequest(
        `trips?slug=eq.${encodeURIComponent(cleanSlug)}&select=payload&limit=1`
      );
      if (res.ok) {
        const rows = (await res.json()) as { payload: Trip }[];
        if (rows[0]?.payload) return rows[0].payload;
      }
    } catch (err) {
      console.error('Supabase getTripBySlug error:', err);
    }
    const demo = DEMO_TRIPS.find((d) => d.slug === cleanSlug);
    return demo || null;
  }

  const store = await readLocalStore();
  return store[cleanSlug] || null;
}

/**
 * Resolves a 6-character short code (case-insensitive) OR direct slug to a trip slug,
 * without leaking any trip details.
 */
export async function resolveTripSlugByCode(codeOrSlug: string): Promise<string | null> {
  const raw = codeOrSlug.trim();
  if (!raw) return null;

  const upperCode = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const lowerSlug = raw.toLowerCase();

  // Check built-in demo trips first
  const demoMatch = DEMO_TRIPS.find(
    (d) => d.shortCode.toUpperCase() === upperCode || d.slug === lowerSlug
  );
  if (demoMatch) return demoMatch.slug;

  if (useUpstashRedis()) {
    try {
      const mappedSlug = await redisCommand<string>(['GET', codeKey(upperCode)]);
      if (mappedSlug) return mappedSlug;
      // Also check if user pasted a slug directly
      const direct = await redisCommand<string>(['GET', tripKey(lowerSlug)]);
      if (direct) return lowerSlug;
    } catch (err) {
      console.error('Upstash resolveTripSlugByCode error:', err);
    }
    return null;
  }

  if (useSupabase()) {
    try {
      const byCode = await supabaseRequest(
        `trips?payload->>shortCode=eq.${encodeURIComponent(upperCode)}&select=slug&limit=1`
      );
      if (byCode.ok) {
        const rows = (await byCode.json()) as { slug: string }[];
        if (rows[0]?.slug) return rows[0].slug;
      }
      const bySlug = await supabaseRequest(
        `trips?slug=eq.${encodeURIComponent(lowerSlug)}&select=slug&limit=1`
      );
      if (bySlug.ok) {
        const rows = (await bySlug.json()) as { slug: string }[];
        if (rows[0]?.slug) return rows[0].slug;
      }
    } catch (err) {
      console.error('Supabase resolveTripSlugByCode error:', err);
    }
    return null;
  }

  const store = await readLocalStore();
  const match = Object.values(store).find(
    (t) =>
      (t.shortCode && t.shortCode.toUpperCase() === upperCode) ||
      t.slug === lowerSlug
  );
  return match ? match.slug : null;
}

export async function saveTrip(trip: Trip): Promise<Trip> {
  const shortCode = (trip.shortCode || generateShortCode()).toUpperCase();
  const updated: Trip = {
    ...trip,
    shortCode,
    updatedAt: new Date().toISOString(),
  };

  if (useUpstashRedis()) {
    await redisPipeline([
      ['SET', tripKey(updated.slug), JSON.stringify(updated)],
      ['SET', codeKey(updated.shortCode), updated.slug],
    ]);
    return updated;
  }

  if (useSupabase()) {
    const res = await supabaseRequest('trips', {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        slug: updated.slug,
        payload: updated,
        updated_at: updated.updatedAt,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase saveTrip failed: ${res.status} ${text}`);
    }
    return updated;
  }

  const store = await readLocalStore();
  store[updated.slug] = updated;
  await writeLocalStore(store);
  return updated;
}
