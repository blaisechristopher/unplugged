import {
  collection,
  doc,
  documentId,
  getDocs,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import type {
  ExploreRadiusMiles,
  GymCategory,
  GymPublicRecord,
  OutpostGym,
  PublicProfile,
} from '../types/offscreen';
import {
  DEFAULT_EXPLORE_CENTER,
  EXPLORE_RADIUS_OPTIONS,
  buildOverpassQuery,
  generateFallbackOutpostGyms,
  normalizeGymPublicRecord,
  parseOverpassElements,
} from '../utils/exploreLogic';
import { formatFirestoreError, getFirebaseServices } from './firebaseClient';

const DEMO_GYMS_STORAGE_KEY = 'offscreen_demo_gyms_v1';

const QUICK_OFFLINE_CITIES: Record<string, { lat: number; lng: number; label: string }> = {
  portland: { lat: 45.5152, lng: -122.6784, label: 'Portland, OR' },
  seattle: { lat: 47.6062, lng: -122.3321, label: 'Seattle, WA' },
  austin: { lat: 30.2672, lng: -97.7431, label: 'Austin, TX' },
  denver: { lat: 39.7392, lng: -104.9903, label: 'Denver, CO' },
  chicago: { lat: 41.8781, lng: -87.6298, label: 'Chicago, IL' },
  'new york': { lat: 40.7128, lng: -74.006, label: 'New York, NY' },
  nyc: { lat: 40.7128, lng: -74.006, label: 'New York, NY' },
  boston: { lat: 42.3601, lng: -71.0589, label: 'Boston, MA' },
  'san francisco': { lat: 37.7749, lng: -122.4194, label: 'San Francisco, CA' },
  london: { lat: 51.5072, lng: -0.1276, label: 'London, UK' },
};

function readDemoGymsMap(): Record<string, GymPublicRecord> {
  try {
    const raw = window.localStorage.getItem(DEMO_GYMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, GymPublicRecord> = {};
    for (const [osmId, val] of Object.entries(parsed as Record<string, unknown>)) {
      const rec = normalizeGymPublicRecord(osmId, val);
      if (rec) out[osmId] = rec;
    }
    return out;
  } catch {
    return {};
  }
}

function writeDemoGymsMap(map: Record<string, GymPublicRecord>): void {
  try {
    window.localStorage.setItem(DEMO_GYMS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadDemoGymRecords(gyms: OutpostGym[]): Record<string, GymPublicRecord> {
  const existing = readDemoGymsMap();
  let changed = false;

  for (let i = 0; i < gyms.length; i += 1) {
    const gym = gyms[i];
    if (!existing[gym.osmId]) {
      const sampleCount = (i % 5) + 2;
      const sampleLeader =
        i % 3 === 0 ? 'Maya Lin' : i % 3 === 1 ? 'Leo Vance' : 'Samira Patel';
      const sampleLeaderUid =
        i % 3 === 0 ? 'demo-maya' : i % 3 === 1 ? 'demo-leo' : 'demo-samira';
      existing[gym.osmId] = {
        osmId: gym.osmId,
        name: gym.name,
        category: gym.category,
        totalCheckIns: sampleCount,
        topExplorerName: sampleLeader,
        topExplorerUid: sampleLeaderUid,
        updatedAt: Date.now() - i * 3_600_000,
      };
      changed = true;
    }
  }

  if (changed) {
    writeDemoGymsMap(existing);
  }
  return existing;
}

export function recordDemoGymCheckIn(
  ownProfile: PublicProfile,
  gym: { osmId: string; name: string; category: GymCategory },
): Record<string, GymPublicRecord> {
  const map = readDemoGymsMap();
  const prev = map[gym.osmId];
  const nextCount = (prev?.totalCheckIns ?? 0) + 1;

  map[gym.osmId] = {
    osmId: gym.osmId,
    name: gym.name,
    category: gym.category,
    totalCheckIns: nextCount,
    topExplorerName: prev?.topExplorerName ?? ownProfile.displayName,
    topExplorerUid: prev?.topExplorerUid ?? ownProfile.uid,
    updatedAt: Date.now(),
  };

  // Crown the active user as Top Explorer when they revisit or claim a new outpost
  if (!prev || prev.totalCheckIns <= 2) {
    map[gym.osmId].topExplorerName = ownProfile.displayName;
    map[gym.osmId].topExplorerUid = ownProfile.uid;
  }

  writeDemoGymsMap(map);
  return map;
}

export async function geocodeCityOrTown(
  cityQuery: string,
): Promise<{ lat: number; lng: number; label: string }> {
  const clean = cityQuery.trim();
  if (clean.length < 2) {
    throw new Error('Enter a city or town name to explore.');
  }

  const lower = clean.toLowerCase();
  for (const [key, match] of Object.entries(QUICK_OFFLINE_CITIES)) {
    if (lower === key || lower.startsWith(`${key},`)) {
      return match;
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5500);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error('Could not look up that town right now.');
    }
    const items = (await res.json()) as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
    }>;
    const first = items[0];
    if (!first?.lat || !first?.lon) {
      throw new Error(`No city or town found matching "${clean}".`);
    }
    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error('Invalid location coordinates returned.');
    }
    const parts = (first.display_name ?? clean)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const shortLabel = parts.slice(0, 2).join(', ') || clean;
    return { lat, lng, label: shortLabel };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Location lookup timed out. Try a nearby city name.');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

const landmarkSessionCache = new Map<
  string,
  { gyms: OutpostGym[]; usedFallback: boolean; expiresAt: number }
>();
let overpassCooldownUntil = 0;

export async function fetchPublicLandmarksInRadius(
  centerLat: number,
  centerLng: number,
  radiusMiles: ExploreRadiusMiles,
  areaLabel = DEFAULT_EXPLORE_CENTER.label,
): Promise<{ gyms: OutpostGym[]; usedFallback: boolean }> {
  const cacheKey = `${centerLat.toFixed(2)}:${centerLng.toFixed(2)}:${radiusMiles}`;
  const cached = landmarkSessionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { gyms: cached.gyms, usedFallback: cached.usedFallback };
  }

  if (Date.now() < overpassCooldownUntil) {
    const fallbackResult = {
      gyms: generateFallbackOutpostGyms(centerLat, centerLng, radiusMiles, areaLabel),
      usedFallback: true,
    };
    landmarkSessionCache.set(cacheKey, {
      ...fallbackResult,
      expiresAt: Date.now() + 60_000,
    });
    return fallbackResult;
  }

  const radiusCfg =
    EXPLORE_RADIUS_OPTIONS.find((r) => r.miles === radiusMiles) ?? EXPLORE_RADIUS_OPTIONS[1];
  const queryText = buildOverpassQuery(centerLat, centerLng, radiusCfg.meters);

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: queryText,
      signal: controller.signal,
      headers: {
        'Content-Type': 'text/plain;charset=UTF-8',
      },
    });
    if (!res.ok) {
      if (res.status === 429 || res.status >= 500) {
        overpassCooldownUntil = Date.now() + 45_000;
      }
      throw new Error(`Overpass status ${res.status}`);
    }
    const data = (await res.json()) as { elements?: unknown };
    const parsed = parseOverpassElements(
      data.elements,
      centerLat,
      centerLng,
      radiusMiles,
    );
    const result =
      parsed.length === 0
        ? {
            gyms: generateFallbackOutpostGyms(centerLat, centerLng, radiusMiles, areaLabel),
            usedFallback: true,
          }
        : { gyms: parsed, usedFallback: false };
    landmarkSessionCache.set(cacheKey, {
      ...result,
      expiresAt: Date.now() + 5 * 60_000,
    });
    return result;
  } catch {
    const fallbackResult = {
      gyms: generateFallbackOutpostGyms(centerLat, centerLng, radiusMiles, areaLabel),
      usedFallback: true,
    };
    landmarkSessionCache.set(cacheKey, {
      ...fallbackResult,
      expiresAt: Date.now() + 60_000,
    });
    return fallbackResult;
  } finally {
    window.clearTimeout(timeout);
  }
}

// ============================================================================
// FIRESTORE PUBLIC GYMS SERVICE (ANONYMOUS COUNTS + TOP EXPLORER ONLY; NO GPS)
// ============================================================================

export async function fetchFirebaseGymRecords(
  osmIds: string[],
): Promise<Record<string, GymPublicRecord>> {
  if (osmIds.length === 0) return {};
  const { db } = getFirebaseServices();
  const uniqueIds = Array.from(new Set(osmIds)).slice(0, 30);
  const out: Record<string, GymPublicRecord> = {};

  for (let i = 0; i < uniqueIds.length; i += 10) {
    const chunk = uniqueIds.slice(i, i + 10);
    const snap = await getDocs(
      query(collection(db, 'gyms'), where(documentId(), 'in', chunk)),
    );
    for (const d of snap.docs) {
      const rec = normalizeGymPublicRecord(d.id, d.data());
      if (rec) out[d.id] = rec;
    }
  }
  return out;
}

export async function recordFirebaseGymCheckIn(
  ownProfile: PublicProfile,
  gym: { osmId: string; name: string; category: GymCategory },
): Promise<GymPublicRecord> {
  const { db } = getFirebaseServices();
  const gymRef = doc(db, 'gyms', gym.osmId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(gymRef);
      const prev = snap.exists() ? normalizeGymPublicRecord(gym.osmId, snap.data()) : null;
      const nextCount = (prev?.totalCheckIns ?? 0) + 1;
      const topExplorerName = prev?.topExplorerName ?? ownProfile.displayName;
      const topExplorerUid = prev?.topExplorerUid ?? ownProfile.uid;

      // Privacy safeguard: only store landmark ID, name, category, aggregate count, and public top explorer display name
      const payload: GymPublicRecord = {
        osmId: gym.osmId,
        name: gym.name,
        category: gym.category,
        totalCheckIns: nextCount,
        topExplorerName,
        topExplorerUid,
        updatedAt: Date.now(),
      };

      tx.set(gymRef, payload);
      return payload;
    });
  } catch (err) {
    throw new Error(formatFirestoreError(err));
  }
}
