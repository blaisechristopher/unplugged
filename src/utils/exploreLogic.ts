import type {
  ExploreRadiusMiles,
  GymCategory,
  GymPublicRecord,
  OutpostGym,
  VibeCategory,
  WhereLocation,
} from '../types/offscreen';

export interface ExploreRadiusOption {
  miles: ExploreRadiusMiles;
  label: string;
  shortLabel: string;
  meters: number;
}

export const METERS_PER_MILE = 1609.344;

export const EXPLORE_RADIUS_OPTIONS: ExploreRadiusOption[] = [
  { miles: 3, label: 'Local · 3 mi', shortLabel: '3 mi', meters: Math.round(3 * METERS_PER_MILE) },
  { miles: 10, label: '~10 mi', shortLabel: '10 mi', meters: Math.round(10 * METERS_PER_MILE) },
  { miles: 30, label: '~30 mi', shortLabel: '30 mi', meters: Math.round(30 * METERS_PER_MILE) },
  { miles: 50, label: '~50 mi', shortLabel: '50 mi', meters: Math.round(50 * METERS_PER_MILE) },
];

export const DEFAULT_EXPLORE_CENTER = {
  lat: 45.5152,
  lng: -122.6784,
  label: 'Portland, OR',
};

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function haversineMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.7613; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatMilesDistance(miles: number): string {
  if (miles < 0.2) return '0.1 mi';
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mapGymCategoryToWhereAndVibe(category: GymCategory): {
  where: WhereLocation;
  vibe: VibeCategory;
} {
  switch (category) {
    case 'Library':
      return { where: 'At Home', vibe: 'Cozy Solo' };
    case 'Museum':
      return { where: 'Outside', vibe: 'Creative' };
    case 'Trail':
    case 'Nature Reserve':
      return { where: 'Outside', vibe: 'Active' };
    default:
      return { where: 'Outside', vibe: 'Outdoors' };
  }
}

export function buildGymQuestMeta(
  osmId: string,
  name: string,
  category: GymCategory,
  distanceMiles: number,
): {
  questPrompt: string;
  suggestedMinutes: number;
  xpReward: number;
  difficultyLabel: 'Easy Stroll' | 'Standard Quest' | 'Expedition';
} {
  const seed = hashSeed(`${osmId}-${name}`);

  const promptsByCategory: Record<GymCategory, string[]> = {
    Library: [
      `Library Outpost at ${name}: Find a book published in the year you were born and read the first chapter.`,
      `Library Outpost at ${name}: Browse a shelf you never visit and jot down 2 surprising facts or sketches.`,
      `Library Outpost at ${name}: Spend 25 quiet minutes reading a magazine, graphic novel, or local history book.`,
    ],
    Park: [
      `Park Outpost at ${name}: Walk a full loop and sketch or notice 3 distinct tree leaf shapes.`,
      `Park Outpost at ${name}: Find a sunny bench, leave your phone zipped away, and watch clouds or birds for 15 minutes.`,
      `Park Outpost at ${name}: Do a 5-sense check-in on the grass and spot 4 different bird or insect sounds.`,
    ],
    Museum: [
      `Museum Outpost at ${name}: Pick one piece or exhibit and study it for 5 uninterrupted minutes before moving on.`,
      `Museum Outpost at ${name}: Find the oldest object in the building and sketch its silhouette from memory.`,
      `Museum Outpost at ${name}: Tour a gallery with zero photos and write down one story an exhibit sparks.`,
    ],
    Viewpoint: [
      `Overlook Outpost at ${name}: Watch the horizon for 10 quiet minutes with zero headphones or notifications.`,
      `Overlook Outpost at ${name}: Trace the farthest ridge, river bend, or skyline landmarks you can spot by eye.`,
      `Overlook Outpost at ${name}: Pause at golden light or breeze and take 10 slow breaths before heading back.`,
    ],
    Garden: [
      `Garden Outpost at ${name}: Spot 5 shades of green and 3 blooming scents without pulling out your camera.`,
      `Garden Outpost at ${name}: Walk slowly along every winding path and count how many pollinators you notice.`,
      `Garden Outpost at ${name}: Sit by a shaded bed or greenhouse and sketch one flower petal pattern.`,
    ],
    Waterfront: [
      `Waterfront Outpost at ${name}: Follow the shoreline on foot and listen to the water rhythm for 15 minutes.`,
      `Waterfront Outpost at ${name}: Count ripples, boats, or reflections while skipping stones or sitting shore-side.`,
      `Waterfront Outpost at ${name}: Walk the water edge and collect a mental snapshot of 3 textures: sand, reed, or stone.`,
    ],
    Trail: [
      `Trail Outpost at ${name}: Hike out and back without checking step counts and let daylight set your pace.`,
      `Trail Outpost at ${name}: Spot 3 animal tracks, moss patches, or trailside markers along the route.`,
      `Trail Outpost at ${name}: Pause halfway at a bend in the path for 5 minutes of total trail silence.`,
    ],
    'Nature Reserve': [
      `Reserve Outpost at ${name}: Explore the sanctuary loop and identify 4 wild plants or birds you hear.`,
      `Reserve Outpost at ${name}: Spend 30 screen-free minutes on the reserve paths, stopping at any wildlife overlook.`,
      `Reserve Outpost at ${name}: Leave only footprints, walk slowly through the habitat, and log what season looks like today.`,
    ],
  };

  const options = promptsByCategory[category];
  const questPrompt = options[seed % options.length];

  const baseXpByCategory: Record<GymCategory, number> = {
    Park: 120,
    Library: 130,
    Garden: 145,
    Waterfront: 155,
    Museum: 165,
    Viewpoint: 175,
    Trail: 185,
    'Nature Reserve': 205,
  };

  const baseMinutesByCategory: Record<GymCategory, number> = {
    Viewpoint: 15,
    Park: 20,
    Garden: 25,
    Library: 30,
    Waterfront: 30,
    Museum: 45,
    Trail: 45,
    'Nature Reserve': 60,
  };

  const distanceBonus =
    distanceMiles >= 25 ? 45 : distanceMiles >= 10 ? 30 : distanceMiles >= 3 ? 15 : 0;

  const rawXp = baseXpByCategory[category] + distanceBonus + (seed % 3) * 5;
  const xpReward = Math.min(250, Math.max(120, Math.round(rawXp / 5) * 5));

  const difficultyLabel: 'Easy Stroll' | 'Standard Quest' | 'Expedition' =
    xpReward >= 200 || distanceMiles >= 12
      ? 'Expedition'
      : xpReward >= 150 || distanceMiles >= 4
        ? 'Standard Quest'
        : 'Easy Stroll';

  return {
    questPrompt,
    suggestedMinutes: baseMinutesByCategory[category],
    xpReward,
    difficultyLabel,
  };
}

export function classifyOsmTags(tags: Record<string, string>): GymCategory | null {
  if (tags.amenity === 'library') return 'Library';
  if (tags.tourism === 'museum') return 'Museum';
  if (tags.tourism === 'viewpoint') return 'Viewpoint';
  if (tags.leisure === 'garden') return 'Garden';
  if (tags.leisure === 'nature_reserve' || tags.boundary === 'protected_area') {
    return 'Nature Reserve';
  }
  if (tags.natural === 'beach' || tags.natural === 'water' || tags.water === 'lake') {
    return 'Waterfront';
  }
  if (tags.route === 'hiking' || tags.highway === 'path' || tags.highway === 'footway') {
    return 'Trail';
  }
  if (tags.leisure === 'park') return 'Park';
  return null;
}

export function buildOverpassQuery(lat: number, lng: number, radiusMeters: number): string {
  const safeLat = Number(lat.toFixed(5));
  const safeLng = Number(lng.toFixed(5));
  const safeRadius = Math.max(1000, Math.min(85000, Math.round(radiusMeters)));
  // Cap raw elements when wide radius is chosen so Overpass responds quickly
  return `[out:json][timeout:12];
(
  nwr["leisure"="park"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["leisure"="nature_reserve"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["leisure"="garden"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["amenity"="library"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["tourism"="museum"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["tourism"="viewpoint"]["name"](around:${safeRadius},${safeLat},${safeLng});
  nwr["natural"="beach"]["name"](around:${safeRadius},${safeLat},${safeLng});
  way["highway"="path"]["name"](around:${safeRadius},${safeLat},${safeLng});
);
out center 80;`;
}

interface OverpassElement {
  type?: string;
  id?: number | string;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

export function parseOverpassElements(
  elements: unknown,
  centerLat: number,
  centerLng: number,
  maxMiles: ExploreRadiusMiles,
  limitCount = 28,
): OutpostGym[] {
  if (!Array.isArray(elements)) return [];

  const gyms: OutpostGym[] = [];
  const seenNames = new Set<string>();

  for (const rawEl of elements) {
    if (!rawEl || typeof rawEl !== 'object') continue;
    const el = rawEl as OverpassElement;
    const tags = el.tags;
    if (!tags || typeof tags.name !== 'string') continue;
    const name = tags.name.trim();
    if (name.length < 3 || name.length > 90) continue;

    const category = classifyOsmTags(tags);
    if (!category) continue;

    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng)
    ) {
      continue;
    }

    const distanceMiles = haversineMiles(centerLat, centerLng, lat, lng);
    if (distanceMiles > maxMiles + 0.5) continue;

    const dedupeKey = `${category}-${name.toLowerCase()}`;
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    const osmId = `${el.type ?? 'node'}-${String(el.id ?? hashSeed(dedupeKey))}`;
    const meta = buildGymQuestMeta(osmId, name, category, distanceMiles);

    gyms.push({
      osmId,
      name,
      category,
      lat,
      lng,
      distanceMiles,
      ...meta,
    });
  }

  // Spread category variety slightly while favoring nearest spots
  gyms.sort((a, b) => a.distanceMiles - b.distanceMiles);
  return gyms.slice(0, limitCount);
}

interface FallbackTemplate {
  suffix: string;
  category: GymCategory;
  bearingDeg: number;
  distanceFactor: number;
}

const FALLBACK_TEMPLATES: FallbackTemplate[] = [
  { suffix: 'Central Library', category: 'Library', bearingDeg: 25, distanceFactor: 0.28 },
  { suffix: 'Oak Grove Commons Park', category: 'Park', bearingDeg: 115, distanceFactor: 0.36 },
  { suffix: 'Sunlit Botanical Garden', category: 'Garden', bearingDeg: 205, distanceFactor: 0.45 },
  { suffix: 'Neighborhood History Museum', category: 'Museum', bearingDeg: 300, distanceFactor: 0.52 },
  { suffix: 'Creekside Footpath Trail', category: 'Trail', bearingDeg: 65, distanceFactor: 0.62 },
  { suffix: 'Willow Pond Waterfront', category: 'Waterfront', bearingDeg: 165, distanceFactor: 0.7 },
  { suffix: 'Crestline Scenic Overlook', category: 'Viewpoint', bearingDeg: 250, distanceFactor: 0.8 },
  { suffix: 'Meadowbrook Nature Reserve', category: 'Nature Reserve', bearingDeg: 335, distanceFactor: 0.88 },
];

export function generateFallbackOutpostGyms(
  centerLat: number,
  centerLng: number,
  radiusMiles: ExploreRadiusMiles,
  areaLabel = 'Local',
): OutpostGym[] {
  const cleanArea =
    areaLabel
      .split(',')[0]
      .trim()
      .slice(0, 28) || 'Neighborhood';
  const slug = cleanArea.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const cosLat = Math.max(0.25, Math.cos((centerLat * Math.PI) / 180));

  return FALLBACK_TEMPLATES.map((tpl, idx) => {
    const milesOut = Math.max(0.35, Number((radiusMiles * tpl.distanceFactor).toFixed(2)));
    const rad = (tpl.bearingDeg * Math.PI) / 180;
    const dLat = (milesOut / 69.0) * Math.cos(rad);
    const dLng = (milesOut / (69.0 * cosLat)) * Math.sin(rad);

    const lat = centerLat + dLat;
    const lng = centerLng + dLng;
    const osmId = `outpost-${slug}-${idx + 1}`;
    const name = `${cleanArea} ${tpl.suffix}`;
    const distanceMiles = haversineMiles(centerLat, centerLng, lat, lng);
    const meta = buildGymQuestMeta(osmId, name, tpl.category, distanceMiles);

    return {
      osmId,
      name,
      category: tpl.category,
      lat,
      lng,
      distanceMiles,
      ...meta,
      isFallback: true,
    };
  }).sort((a, b) => a.distanceMiles - b.distanceMiles);
}

export function normalizeGymPublicRecord(
  osmId: string,
  raw: unknown,
): GymPublicRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) return null;

  const validCats: GymCategory[] = [
    'Park',
    'Library',
    'Museum',
    'Viewpoint',
    'Garden',
    'Waterfront',
    'Trail',
    'Nature Reserve',
  ];
  const category = validCats.includes(obj.category as GymCategory)
    ? (obj.category as GymCategory)
    : 'Park';

  return {
    osmId,
    name,
    category,
    totalCheckIns:
      typeof obj.totalCheckIns === 'number' && Number.isFinite(obj.totalCheckIns)
        ? Math.max(0, Math.floor(obj.totalCheckIns))
        : 0,
    topExplorerName:
      typeof obj.topExplorerName === 'string' && obj.topExplorerName.trim()
        ? obj.topExplorerName.trim()
        : null,
    topExplorerUid:
      typeof obj.topExplorerUid === 'string' && obj.topExplorerUid.trim()
        ? obj.topExplorerUid.trim()
        : null,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
  };
}
