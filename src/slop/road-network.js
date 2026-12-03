import {
  ALL_AVENUES,
  ALL_STREETS,
  GRID,
  ISLAND_BOUNDS,
  getCityLayout,
} from './city-config.js';
import { polygonBoxOverlaps } from './building-collision.js';

// Drivable road graph built for INNOVATEX 6.0's 10x10 city street grid using slop-newyork's exact
// edge, lane, intersection arm, crosswalk, and cubic Bezier connector conventions.
//
// Conventions: north = -z, east = +x. Every directed edge has unit direction (dx, dz) and
// right normal (rx, rz) = (-dz, dx). Lanes are lateral offsets to the right of the centreline.

const CELL = 32;
const CROSSWALK = 2.5;
const CARD = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function buildCityRects(layout) {
  const sidewalks = [];
  const obstacles = [];
  const blocks = layout?.blocks || [];
  const buildings = layout?.buildings || [];

  for (const b of blocks) {
    // Each city block spans pitch - roadW (56m x 56m) centered at (b.cx, b.cz)
    const half = (GRID.pitch - GRID.roadW) / 2;
    sidewalks.push({
      minX: b.cx - half,
      maxX: b.cx + half,
      minZ: b.cz - half,
      maxZ: b.cz + half,
      park: !!b.isPark,
    });
  }

  for (const b of buildings) {
    const hw = (b.w || 8) / 2 + 0.35;
    const hd = (b.d || 8) / 2 + 0.35;
    obstacles.push({
      minX: b.x - hw,
      maxX: b.x + hw,
      minZ: b.z - hd,
      maxZ: b.z + hd,
      building: true,
    });
  }

  return { sidewalks, obstacles };
}

function buildRoadNetwork(cityOrSidewalks, obstaclesArg = [], signalIntersections = []) {
  let sidewalks = [];
  let obstacles = [];

  if (Array.isArray(cityOrSidewalks)) {
    sidewalks = cityOrSidewalks;
    obstacles = obstaclesArg || [];
  } else {
    const layout = getCityLayout(cityOrSidewalks);
    const rects = buildCityRects(layout);
    sidewalks = rects.sidewalks;
    obstacles = [...rects.obstacles, ...(obstaclesArg || [])];
  }

  const hash = new Map();
  const cellKey = (ix, iz) => (ix + 512) * 1024 + iz + 512;

  function insert(r) {
    for (let ix = Math.floor(r.minX / CELL); ix <= Math.floor(r.maxX / CELL); ix++) {
      for (let iz = Math.floor(r.minZ / CELL); iz <= Math.floor(r.maxZ / CELL); iz++) {
        const k = cellKey(ix, iz);
        if (!hash.has(k)) hash.set(k, []);
        hash.get(k).push(r);
      }
    }
  }
  for (const r of sidewalks) {
    insert({ minX: r.minX, maxX: r.maxX, minZ: r.minZ, maxZ: r.maxZ, curb: true, park: !!r.park });
  }
  for (const o of obstacles) insert(o);

  function query(minX, maxX, minZ, maxZ, fn) {
    for (let ix = Math.floor(minX / CELL); ix <= Math.floor(maxX / CELL); ix++) {
      for (let iz = Math.floor(minZ / CELL); iz <= Math.floor(maxZ / CELL); iz++) {
        const list = hash.get(cellKey(ix, iz));
        if (!list) continue;
        for (const r of list) {
          if (
            r.minX < maxX &&
            r.maxX > minX &&
            r.minZ < maxZ &&
            r.maxZ > minZ &&
            fn(r) &&
            (!r.polygon ||
              polygonBoxOverlaps(
                r.polygon,
                (minX + maxX) / 2,
                (minZ + maxZ) / 2,
                (maxX - minX) / 2,
                (maxZ - minZ) / 2
              ))
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function onLand(minX, maxX, minZ, maxZ) {
    return (
      minX >= ISLAND_BOUNDS.westX &&
      maxX <= ISLAND_BOUNDS.eastX &&
      minZ >= ISLAND_BOUNDS.minZ &&
      maxZ <= ISLAND_BOUNDS.maxZ
    );
  }

  const walkable = (minX, maxX, minZ, maxZ) =>
    onLand(minX, maxX, minZ, maxZ) && !query(minX, maxX, minZ, maxZ, (r) => !r.curb);
  const onSidewalk = (x, z) => query(x, x, z, z, (r) => r.curb);
  const isRoadClear = (x, z, clear = 0.25) =>
    x >= -GRID.half - halfRoad + clear &&
    x <= GRID.half + halfRoad - clear &&
    z >= -GRID.half - halfRoad + clear &&
    z <= GRID.half + halfRoad - clear &&
    onLand(x - clear, x + clear, z - clear, z + clear) &&
    !query(x - clear, x + clear, z - clear, z + clear, () => true);

  // Build the 11x11 intersection grid at every (ALL_AVENUES[i].x, ALL_STREETS[j].z)
  const nodes = [];
  const gridNodes = [];
  const halfRoad = GRID.roadW / 2;

  for (let ai = 0; ai < ALL_AVENUES.length; ai++) {
    gridNodes[ai] = [];
    for (let si = 0; si < ALL_STREETS.length; si++) {
      const ave = ALL_AVENUES[ai];
      const st = ALL_STREETS[si];
      // Every interior intersection has synchronized 4-way traffic signals (plus perimeter signalized junctions)
      const isSignal = signalIntersections.length
        ? signalIntersections.some((s) => Math.abs(s.x - ave.x) < 6 && Math.abs(s.z - st.z) < 6)
        : ai > 0 && ai < ALL_AVENUES.length - 1 && si > 0 && si < ALL_STREETS.length - 1;
      const n = {
        id: nodes.length,
        x: ave.x,
        z: st.z,
        hx: halfRoad,
        hz: halfRoad,
        signal: isSignal,
        general: false,
        shape: false,
        arms: [],
        in: [],
        out: [],
      };
      gridNodes[ai][si] = n;
      nodes.push(n);
    }
  }

  let edges = [];
  const twoWayLanes = [1.8, 5.4];

  function addGridEdge(from, to, axis, lanes) {
    const ux = to.x - from.x;
    const uz = to.z - from.z;
    const span = Math.hypot(ux, uz);
    const dx = ux / span;
    const dz = uz / span;
    const rx = -dz;
    const rz = dx;
    const back0 = (axis === 'ave' ? from.hz : from.hx) + CROSSWALK;
    const back1 = (axis === 'ave' ? to.hz : to.hx) + CROSSWALK;
    const sx = from.x + dx * back0;
    const sz = from.z + dz * back0;
    const len = span - back0 - back1;
    const edge = {
      id: edges.length,
      from,
      to,
      axis,
      x0: from.x,
      z0: from.z,
      sx,
      sz,
      dx,
      dz,
      rx,
      rz,
      span,
      len,
      half: halfRoad,
      lanes: lanes.slice(),
      moves: [],
      general: false,
      live: true,
    };
    edges.push(edge);
    from.out.push(edge);
    to.in.push(edge);
    return edge;
  }

  // Avenue segments (north-south): both southbound (+z) and northbound (-z)
  for (let ai = 0; ai < ALL_AVENUES.length; ai++) {
    for (let si = 0; si < ALL_STREETS.length - 1; si++) {
      const a = gridNodes[ai][si];
      const b = gridNodes[ai][si + 1];
      addGridEdge(a, b, 'ave', twoWayLanes);
      addGridEdge(b, a, 'ave', twoWayLanes);
    }
  }

  // Cross-street segments (east-west): both eastbound (+x) and westbound (-x)
  for (let si = 0; si < ALL_STREETS.length; si++) {
    for (let ai = 0; ai < ALL_AVENUES.length - 1; ai++) {
      const a = gridNodes[ai][si];
      const b = gridNodes[ai + 1][si];
      addGridEdge(a, b, 'st', twoWayLanes);
      addGridEdge(b, a, 'st', twoWayLanes);
    }
  }

  const paintNodes = new Map(nodes.map((n, id) => [n, { id, x: n.x, z: n.z, shape: false }]));
  const paintEdges = edges.map(({ from, to, axis, x0, z0, sx, sz, dx, dz, rx, rz, span, len, half, lanes }) => ({
    from: paintNodes.get(from),
    to: paintNodes.get(to),
    axis,
    x0,
    z0,
    sx,
    sz,
    dx,
    dz,
    rx,
    rz,
    span,
    len,
    half,
    lanes,
  }));

  // Compute movement connections (no U-turns) from every lane into valid outgoing lanes
  const lateral = (e, i) => e.x0 * e.rx + e.z0 * e.rz + e.lanes[i];
  const ORDER = { L: 0, S: 1, R: 2 };

  function inOrder(e, m, i, j) {
    for (const o of e.moves) {
      for (let k = 0; k < e.lanes.length; k++) {
        if (k === i || o.out[k] < 0) continue;
        const right = ORDER[o.turn] - ORDER[m.turn] || (o === m ? o.out[k] - j : Math.sign(o.cross - m.cross));
        if (k < i ? right > 0 : right < 0) return false;
      }
    }
    return true;
  }

  function link(e, m, i, j) {
    j = Math.max(0, Math.min(m.to.lanes.length - 1, j));
    if (m.out[i] < 0 && inOrder(e, m, i, j)) m.out[i] = j;
    return m.out[i] >= 0;
  }

  function nearestLane(e, i, f) {
    let j = 0;
    for (let k = 1; k < f.lanes.length; k++) {
      if (Math.abs(lateral(f, k) - lateral(e, i)) < Math.abs(lateral(f, j) - lateral(e, i))) j = k;
    }
    return j;
  }

  for (const e of edges) {
    const n = e.lanes.length;
    for (const f of e.to.out) {
      if (f.to === e.from || e.dx * f.dx + e.dz * f.dz < -0.5) continue;
      const cross = e.dx * f.dz - e.dz * f.dx;
      e.moves.push({
        to: f,
        turn: cross > 0.5 ? 'R' : cross < -0.5 ? 'L' : 'S',
        cross,
        out: new Array(n).fill(-1),
      });
    }
    for (const m of e.moves) {
      const f = m.to;
      if (m.turn === 'L') link(e, m, 0, 0);
      else if (m.turn === 'R') link(e, m, n - 1, f.lanes.length - 1);
      else {
        for (let i = 0; i < n; i++) link(e, m, i, i);
      }
    }
    for (let i = 0; i < n; i++) {
      if (e.moves.some((m) => m.out[i] >= 0)) continue;
      const straight = e.moves.find((m) => m.turn === 'S');
      if (straight) link(e, straight, i, nearestLane(e, i, straight.to));
      else if (e.moves[0]) {
        const m = e.moves[0];
        link(e, m, i, m.turn === 'L' ? 0 : m.to.lanes.length - 1);
      }
    }
    e.moves = e.moves.filter((m) => m.out.some((j) => j >= 0));
  }

  // Compute node arms, sides (0:+x, 1:-x, 2:+z, 3:-z), and right-of-way groups (0: N-S avenues, 1: E-W streets)
  for (const n of nodes) {
    n.arms = [];
    const ends = [];
    for (const e of n.out) ends.push({ e, role: 'out', ux: e.dx, uz: e.dz });
    for (const e of n.in) ends.push({ e, role: 'in', ux: -e.dx, uz: -e.dz });

    for (const q of ends) {
      if (q.role !== 'out') continue;
      const r = ends.find((p) => p.role === 'in' && p.e.from === q.e.to);
      if (!r) continue;
      const a = {
        ux: q.ux,
        uz: q.uz,
        half: Math.max(q.e.half, r.e.half),
        ave: q.e.axis === 'ave' || r.e.axis === 'ave',
        in: r.e,
        out: q.e,
        side: -1,
        group: 0,
      };
      q.e.outArm = a;
      r.e.inArm = a;
      n.arms.push(a);
    }

    for (const a of n.arms) {
      CARD.forEach(([cx, cz], c) => {
        if (a.ux * cx + a.uz * cz > 0.966) a.side = c;
      });
      a.group = a.side === 2 || a.side === 3 ? 0 : 1;
    }
    n.sideCount = 4;
    n.groupCount = 2;
  }

  for (const e of edges) {
    e.inSide = e.inArm.side;
    e.outSide = e.outArm.side;
    e.axisIndex = e.inArm.group;
    const flip = e.rx < -1e-6 || (Math.abs(e.rx) <= 1e-6 && e.rz < 0);
    e.clx = flip ? -e.rx : e.rx;
    e.clz = flip ? -e.rz : e.rz;
  }
  for (const e of edges) {
    e.opposite =
      e.to.in.find(
        (o) => o !== e && o.axisIndex === e.axisIndex && o.dx * e.dx + o.dz * e.dz < -0.7
      ) || null;
  }

  const curves = new Map();
  function connector(e, i, f, j) {
    const k = ((e.id * 8 + i) * 16384 + f.id) * 8 + j;
    let c = curves.get(k);
    if (!c) curves.set(k, (c = makeCurve(e, i, f, j)));
    return c;
  }

  return { nodes, edges, paintEdges, connector, curvePoint, walkable, onSidewalk, isRoadClear };
}

function makeCurve(e, i, f, j) {
  const x0 = e.sx + e.dx * e.len + e.rx * e.lanes[i];
  const z0 = e.sz + e.dz * e.len + e.rz * e.lanes[i];
  const x3 = f.sx + f.rx * f.lanes[j];
  const z3 = f.sz + f.rz * f.lanes[j];
  const cross = e.dx * f.dz - e.dz * f.dx;
  let k0;
  let k3;
  if (Math.abs(cross) < 0.5) {
    k0 = k3 = Math.hypot(x3 - x0, z3 - z0) / 3;
  } else {
    const t = ((x3 - x0) * f.dz - (z3 - z0) * f.dx) / cross;
    k0 = 0.552 * Math.abs(t);
    k3 = 0.552 * Math.hypot(x3 - (x0 + e.dx * t), z3 - (z0 + e.dz * t));
  }
  const c = {
    x0,
    z0,
    x3,
    z3,
    x1: x0 + e.dx * k0,
    z1: z0 + e.dz * k0,
    x2: x3 - f.dx * k3,
    z2: z3 - f.dz * k3,
    lut: new Float32Array(17),
    len: 0,
    curv: 0,
  };
  let px = x0;
  let pz = z0;
  for (let k = 0; k <= 16; k++) {
    const t = k / 16;
    const u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * x3;
    const z = u * u * u * z0 + 3 * u * u * t * c.z1 + 3 * u * t * t * c.z2 + t * t * t * z3;
    c.len += Math.hypot(x - px, z - pz);
    c.lut[k] = c.len;
    px = x;
    pz = z;
    const dx = 3 * u * u * (c.x1 - x0) + 6 * u * t * (c.x2 - c.x1) + 3 * t * t * (x3 - c.x2);
    const dz = 3 * u * u * (c.z1 - z0) + 6 * u * t * (c.z2 - c.z1) + 3 * t * t * (z3 - c.z2);
    const ddx = 6 * u * (c.x2 - 2 * c.x1 + x0) + 6 * t * (x3 - 2 * c.x2 + c.x1);
    const ddz = 6 * u * (c.z2 - 2 * c.z1 + z0) + 6 * t * (z3 - 2 * c.z2 + c.z1);
    c.curv = Math.max(
      c.curv,
      Math.abs(dx * ddz - dz * ddx) / Math.max(1e-6, Math.hypot(dx, dz) ** 3)
    );
  }
  return c;
}

function curvePoint(c, s, out) {
  let k = 1;
  while (k < 16 && c.lut[k] < s) k++;
  const s0 = c.lut[k - 1];
  const s1 = c.lut[k];
  const t = (k - 1 + Math.min(1, Math.max(0, (s - s0) / (s1 - s0 || 1)))) / 16;
  const u = 1 - t;
  out.x = u * u * u * c.x0 + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x3;
  out.z = u * u * u * c.z0 + 3 * u * u * t * c.z1 + 3 * u * t * t * c.z2 + t * t * t * c.z3;
  const dx = 3 * u * u * (c.x1 - c.x0) + 6 * u * t * (c.x2 - c.x1) + 3 * t * t * (c.x3 - c.x2);
  const dz = 3 * u * u * (c.z1 - c.z0) + 6 * u * t * (c.z2 - c.z1) + 3 * t * t * (c.z3 - c.z2);
  const l = Math.hypot(dx, dz) || 1;
  out.dx = dx / l;
  out.dz = dz / l;
  return out;
}

export { buildRoadNetwork, CROSSWALK, makeCurve, curvePoint };

