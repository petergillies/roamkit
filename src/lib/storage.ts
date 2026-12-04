import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { PublicTrip, Trip } from './types';
import { DEMO_TRIPS } from './seedDemo';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const AUTH_SECRET = process.env.TRIP_AUTH_SECRET || 'pocket-trip-local-dev-secret-change-in-prod';

const LOCAL_DATA_DIR = path.join(process.cwd(), '.data');
const LOCAL_FILE = path.join(LOCAL_DATA_DIR, 'trips.json');
const TMP_FILE = '/tmp/pocket-trip-trips.json';

function useSupabase(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}

export function toPublicTrip(trip: Trip): PublicTrip {
  const { passcodeHash, ...rest } = trip;
  return {
    ...rest,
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

export function verifyUnlockToken(slug: string, passcodeHash: string | undefined, token?: string): boolean {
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
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'trip'}-${suffix}`;
}

/* ---------------- Local JSON File Store (Zero-Config Dev / Fallback) ---------------- */

async function readLocalStore(): Promise<Record<string, Trip>> {
  for (const filePath of [LOCAL_FILE, TMP_FILE]) {
    try {
      const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Record<string, Trip>;
      // Ensure demo trips are always present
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
    // Serverless read-only FS fallback
    await fs.writeFile(TMP_FILE, json, 'utf-8');
  }
}

/* ---------------- Supabase REST Adapter (Production Vercel Multi-Device) ---------------- */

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

export async function listShowcaseTrips(): Promise<PublicTrip[]> {
  if (useSupabase()) {
    try {
      const res = await supabaseRequest('trips?select=payload&order=updated_at.desc&limit=6');
      if (res.ok) {
        const rows = (await res.json()) as { payload: Trip }[];
        if (rows.length > 0) {
          return rows.map((r) => toPublicTrip(r.payload));
        }
      }
    } catch {
      // fall through to demo trips
    }
    return DEMO_TRIPS.map(toPublicTrip);
  }

  const store = await readLocalStore();
  return Object.values(store)
    .filter((t) => !t.passcodeHash)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6)
    .map(toPublicTrip);
}

export async function getTripBySlug(slug: string): Promise<Trip | null> {
  const cleanSlug = slug.trim().toLowerCase();

  if (useSupabase()) {
    try {
      const res = await supabaseRequest(`trips?slug=eq.${encodeURIComponent(cleanSlug)}&select=payload&limit=1`);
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

export async function saveTrip(trip: Trip): Promise<Trip> {
  const updated: Trip = {
    ...trip,
    updatedAt: new Date().toISOString(),
  };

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
