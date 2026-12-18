import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGymQuestMeta,
  buildOverpassQuery,
  classifyOsmTags,
  escapeHtml,
  generateFallbackOutpostGyms,
  haversineMiles,
  normalizeGymPublicRecord,
  parseOverpassElements,
} from './exploreLogic';

test('haversineMiles computes accurate geographic distances', () => {
  const same = haversineMiles(45.5152, -122.6784, 45.5152, -122.6784);
  assert.equal(same, 0);

  // Portland to Beaverton (~7 miles)
  const dist = haversineMiles(45.5152, -122.6784, 45.4871, -122.8037);
  assert.ok(dist > 5 && dist < 9, `expected ~6.4mi, got ${dist}`);
});

test('classifyOsmTags allows only safe public community landmarks', () => {
  assert.equal(classifyOsmTags({ amenity: 'library', name: 'Central Library' }), 'Library');
  assert.equal(classifyOsmTags({ leisure: 'park', name: 'Laurelhurst Park' }), 'Park');
  assert.equal(classifyOsmTags({ tourism: 'museum', name: 'Art Museum' }), 'Museum');
  assert.equal(classifyOsmTags({ tourism: 'viewpoint', name: 'Council Crest' }), 'Viewpoint');
  assert.equal(classifyOsmTags({ leisure: 'garden', name: 'Rose Garden' }), 'Garden');
  assert.equal(classifyOsmTags({ natural: 'beach', name: 'Kelly Point Beach' }), 'Waterfront');
  assert.equal(classifyOsmTags({ highway: 'path', name: 'Wildwood Trail' }), 'Trail');
  assert.equal(classifyOsmTags({ leisure: 'nature_reserve', name: 'Oaks Bottom' }), 'Nature Reserve');
  assert.equal(classifyOsmTags({ amenity: 'bar', name: 'Corner Bar' }), null);
});

test('buildOverpassQuery targets expected public tags and clamps bounds', () => {
  const q = buildOverpassQuery(45.5152, -122.6784, 16093);
  assert.ok(q.includes('"leisure"="park"'));
  assert.ok(q.includes('"amenity"="library"'));
  assert.ok(q.includes('"tourism"="museum"'));
  assert.ok(q.includes('"tourism"="viewpoint"'));
  assert.ok(q.includes('around:16093,45.5152,-122.6784'));
});

test('parseOverpassElements deduplicates, filters by radius, and scores XP between 120 and 250', () => {
  const elements = [
    {
      type: 'node',
      id: 101,
      lat: 45.52,
      lon: -122.68,
      tags: { name: 'Mt. Tabor Park', leisure: 'park' },
    },
    {
      type: 'way',
      id: 102,
      center: { lat: 45.52, lon: -122.68 },
      tags: { name: 'Mt. Tabor Park', leisure: 'park' }, // duplicate name
    },
    {
      type: 'node',
      id: 103,
      lat: 45.519,
      lon: -122.683,
      tags: { name: 'Central Library', amenity: 'library' },
    },
    {
      type: 'node',
      id: 104,
      lat: 46.8,
      lon: -122.68, // too far (> 50mi)
      tags: { name: 'Far Ridge Viewpoint', tourism: 'viewpoint' },
    },
    {
      type: 'node',
      id: 105,
      lat: 45.52,
      lon: -122.68,
      tags: { name: 'Ignored Bar', amenity: 'pub' },
    },
  ];

  const gyms = parseOverpassElements(elements, 45.5152, -122.6784, 10);
  assert.equal(gyms.length, 2);
  assert.ok(gyms.every((g) => g.xpReward >= 120 && g.xpReward <= 250));
  assert.ok(gyms.every((g) => g.distanceMiles <= 10.5));
});

test('generateFallbackOutpostGyms generates realistic spots inside chosen radius with XP 120..250', () => {
  const gyms = generateFallbackOutpostGyms(45.5152, -122.6784, 30, 'Portland, OR');
  assert.equal(gyms.length, 8);
  assert.ok(gyms.every((g) => g.distanceMiles <= 30.5));
  assert.ok(gyms.every((g) => g.xpReward >= 120 && g.xpReward <= 250));
  assert.ok(gyms.every((g) => g.name.startsWith('Portland ')));
});

test('escapeHtml neutralizes untrusted landmark strings and buildGymQuestMeta scales XP', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  const near = buildGymQuestMeta('node-1', 'Local Park', 'Park', 0.8);
  const far = buildGymQuestMeta('node-2', 'Alpine Reserve', 'Nature Reserve', 32);
  assert.ok(near.xpReward >= 120 && near.xpReward <= 250);
  assert.ok(far.xpReward >= 120 && far.xpReward <= 250);
  assert.ok(far.xpReward > near.xpReward);
});

test('normalizeGymPublicRecord enforces non-coordinate public aggregate schema', () => {
  const rec = normalizeGymPublicRecord('node-55', {
    name: 'Rose Garden',
    category: 'Garden',
    totalCheckIns: 12,
    topExplorerName: 'Maya Lin',
    topExplorerUid: 'demo-maya',
    updatedAt: 1700000,
    lat: 45.5, // ignored
  });
  assert.ok(rec);
  assert.equal(rec.osmId, 'node-55');
  assert.equal(rec.totalCheckIns, 12);
  assert.equal('lat' in rec, false);
});
