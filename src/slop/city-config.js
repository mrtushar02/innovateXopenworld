// City spatial configuration, street grid, signal timing & colliders adapted from slop-newyork
// to match INNOVATEX 6.0's 10x10 city grid (keeping existing buildings, landmarks & ocean intact).

export const GRID = {
  cols: 10,
  rows: 10,
  pitch: 72,
  roadW: 16,
  sidewalk: 3.5,
  laneW: 3.6,
  half: 360,
  shoreX: 433.5,
  roads: [-360, -288, -216, -144, -72, 0, 72, 144, 216, 288, 360],
};

export const ISLAND_BOUNDS = {
  minX: -424,
  maxX: 432,
  westX: -424,
  eastX: 432,
  minZ: -424,
  maxZ: 424,
  sidewalkHeight: 0.16,
  parkHeight: 0.20,
  waterLevel: -2.2,
};

export function getIslandBoundsAtZ(/* z */) {
  return { westX: ISLAND_BOUNDS.minX, eastX: ISLAND_BOUNDS.maxX };
}

const AVE_NAMES = [
  'West Bay Ave',
  '1st Ave',
  '2nd Ave',
  '3rd Ave',
  'Lexington Ave',
  '5th Ave',
  '6th Ave',
  '7th Ave',
  'Broadway',
  'Ocean Pkwy',
  'Beachfront Blvd',
];

const ST_NAMES = [
  'North Ring St',
  '58th St',
  '53rd St',
  '48th St',
  '45th St',
  '42nd St',
  '38th St',
  '34th St',
  '28th St',
  '23rd St',
  'South Pier St',
];

export const ALL_AVENUES = GRID.roads.map((x, idx) => ({
  id: String(idx),
  x,
  name: AVE_NAMES[idx] || `Ave ${idx + 1}`,
  short: AVE_NAMES[idx] || `Ave ${idx + 1}`,
  dir: 0, // two-way 4-lane avenue on our 16m roadways
  width: GRID.roadW,
  sidewalk: GRID.sidewalk,
  minZ: -368,
  maxZ: 368,
  segs: [{ z0: -368, z1: 368, dir: 0 }],
  hasMedian: false,
  isHighway: false,
}));

export const ALL_STREETS = GRID.roads.map((z, idx) => ({
  id: String(idx),
  z,
  name: ST_NAMES[idx] || `St ${idx + 1}`,
  short: ST_NAMES[idx] || `St ${idx + 1}`,
  dir: 0, // two-way 4-lane cross street
  width: GRID.roadW,
  sidewalk: GRID.sidewalk,
  minX: -368,
  maxX: 368,
  segs: [{ x0: -368, x1: 368, dir: 0 }],
}));

export const AVENUES = ALL_AVENUES;
export const STREETS = ALL_STREETS;
export const ROADS = { avenues: ALL_AVENUES, streets: ALL_STREETS };

let _cachedCityData = null;

/**
 * Extracts live blocks, parks, buildings & colliders from window.__IX_CITY (oC) when available,
 * falling back to deterministic grid blocks when running outside the browser bundle (e.g. unit tests).
 */
export function getCityLayout(oC = null) {
  const src = oC || globalThis.__IX_CITY || null;
  if (_cachedCityData && (!src || _cachedCityData.source === src)) {
    return _cachedCityData;
  }

  const roadH = GRID.roadW / 2;
  const blocks = [];
  const parks = src?.parks ? [...src.parks] : [];
  const buildings = src?.buildings ? [...src.buildings] : [];

  const isParkBlock = (x0, x1, z0, z1) =>
    parks.some((p) => Math.abs(p.x0 - x0) < 2 && Math.abs(p.z0 - z0) < 2);

  const makePoly = (minX, maxX, minZ, maxZ) => [
    { x: minX, z: minZ },
    { x: maxX, z: minZ },
    { x: maxX, z: maxZ },
    { x: minX, z: maxZ },
  ];

  if (src?.blocks?.length) {
    for (const b of src.blocks) {
      const park = b.kind === 'park' || isParkBlock(b.x0, b.x1, b.z0, b.z1);
      blocks.push({
        minX: b.x0,
        maxX: b.x1,
        minZ: b.z0,
        maxZ: b.z1,
        cx: (b.x0 + b.x1) * 0.5,
        cz: (b.z0 + b.z1) * 0.5,
        kind: b.kind || (park ? 'park' : 'city'),
        isPark: park,
        park: park ? 1 : 0,
        median: false,
        poly: makePoly(b.x0, b.x1, b.z0, b.z1),
      });
    }
  } else {
    for (let c = 0; c < GRID.cols; c++) {
      for (let r = 0; r < GRID.rows; r++) {
        const x0 = GRID.roads[c] + roadH;
        const x1 = GRID.roads[c + 1] - roadH;
        const z0 = GRID.roads[r] + roadH;
        const z1 = GRID.roads[r + 1] - roadH;
        const park = isParkBlock(x0, x1, z0, z1);
        blocks.push({
          minX: x0,
          maxX: x1,
          minZ: z0,
          maxZ: z1,
          cx: (x0 + x1) * 0.5,
          cz: (z0 + z1) * 0.5,
          kind: c === GRID.cols - 1 ? 'beachfront' : park ? 'park' : 'city',
          isPark: park,
          park: park ? 1 : 0,
          median: false,
          poly: makePoly(x0, x1, z0, z1),
        });
      }
    }
  }

  const sidewalks = blocks
    .filter((b) => b.kind !== 'ring')
    .map((b) => ({
      minX: b.minX,
      maxX: b.maxX,
      minZ: b.minZ,
      maxZ: b.maxZ,
      park: b.park,
      kind: b.kind,
    }));

  const colliders = [];
  for (const b of buildings) {
    if (b.collide === false) continue;
    colliders.push({
      minX: b.x - b.w * 0.5,
      maxX: b.x + b.w * 0.5,
      minZ: b.z - b.d * 0.5,
      maxZ: b.z + b.d * 0.5,
      minY: b.y0 || 0,
      maxY: (b.y0 || 0) + b.h,
      type: 'building',
    });
  }

  // Park landmark center colliders (generous keep-clear area for the 5 GLB monuments)
  for (const pk of parks) {
    const cx = (pk.x0 + pk.x1) * 0.5;
    const cz = (pk.z0 + pk.z1) * 0.5;
    colliders.push({
      minX: cx - 10,
      maxX: cx + 10,
      minZ: cz - 10,
      maxZ: cz + 10,
      minY: 0,
      maxY: 28,
      type: 'landmark',
    });
  }

  // Signalized intersections across the inner 9x9 crossings + perimeter
  const signalIntersections = [];
  for (const ax of GRID.roads) {
    for (const sz of GRID.roads) {
      signalIntersections.push({ x: ax, z: sz });
    }
  }

  _cachedCityData = {
    source: src,
    blocks,
    parks,
    buildings,
    sidewalks,
    colliders,
    signalIntersections,
  };
  return _cachedCityData;
}

export function blockAt(x, z) {
  const { blocks } = getCityLayout();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return b;
  }
  return null;
}

export function getLandmarks() {
  const base = [
    { id: 'beachfront', name: 'Beachfront Blvd', short: 'Beachfront', district: 'Vice Coast', x: 368, z: 196, parkIndex: -1 },
    { id: 'lingaraj', name: 'Lingaraj Mandir', short: 'Lingaraj', district: 'Heritage Park', x: -180, z: -180, parkIndex: 0 },
    { id: 'giet', name: 'GIET Campus', short: 'GIET Campus', district: 'Innovation Hub', x: 180, z: -180, parkIndex: 1 },
    { id: 'bindu', name: 'Bindu Sagar', short: 'Bindu Sagar', district: 'Lake Plaza', x: 0, z: 0, parkIndex: 2 },
    { id: 'khandagiri', name: 'Khandagiri & Udayagiri', short: 'Khandagiri', district: 'West Ridge', x: -180, z: 180, parkIndex: 3 },
    { id: 'rammandir', name: 'Ram Mandir', short: 'Ram Mandir', district: 'South Quarter', x: 180, z: 180, parkIndex: 4 },
    { id: 'downtown', name: 'Downtown Core', short: 'Downtown', district: 'Financial Grid', x: 0, z: -72, parkIndex: -1 },
    { id: 'oceanpier', name: 'Oceanfront Boardwalk', short: 'Boardwalk', district: 'Surf Strip', x: 392, z: 24, parkIndex: -1 },
  ];
  const { parks } = getCityLayout();
  return base.map((lm) => {
    if (lm.parkIndex >= 0 && parks[lm.parkIndex]) {
      const pk = parks[lm.parkIndex];
      return { ...lm, x: Math.round((pk.x0 + pk.x1) * 0.5), z: Math.round(pk.z1 + 8) };
    }
    return lm;
  });
}

export function getLocationLabel(x, z) {
  const lms = getLandmarks();
  for (const lm of lms) {
    if (Math.hypot(x - lm.x, z - lm.z) < 42) {
      return `${lm.name} · ${lm.district}`;
    }
  }
  if (x > 372) return 'Oceanfront Boardwalk · Vice Coast';
  let bestAve = ALL_AVENUES[0];
  let bestAveD = Infinity;
  for (const a of ALL_AVENUES) {
    const d = Math.abs(x - a.x);
    if (d < bestAveD) {
      bestAveD = d;
      bestAve = a;
    }
  }
  let bestSt = ALL_STREETS[0];
  let bestStD = Infinity;
  for (const s of ALL_STREETS) {
    const d = Math.abs(z - s.z);
    if (d < bestStD) {
      bestStD = d;
      bestSt = s;
    }
  }
  return `${bestAve.name} & ${bestSt.name}`;
}

export function isTypingInField(e) {
  return e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA');
}

// Traffic signal cycle shared by signal heads (street-details.js) and traffic (traffic.js)
export const SIGNAL_TIMING = { cycle: 40, avenueAmber: 17, avenueRed: 20, streetAmber: 37, walk: 6 };

export function signalPhase(time, isAvenue) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = SIGNAL_TIMING;
  const t = ((time % cycle) + cycle) % cycle;
  if (isAvenue) return t < avenueAmber ? 'green' : t < avenueRed ? 'amber' : 'red';
  return t < avenueRed ? 'red' : t < streetAmber ? 'green' : 'amber';
}

export function walkSignal(time, isAvenue) {
  const { cycle, avenueRed, walk } = SIGNAL_TIMING;
  const t = (((time - (isAvenue ? 0 : avenueRed)) % cycle) + cycle) % cycle;
  return t < walk;
}
