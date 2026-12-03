// Pure presets and deterministic simulation logic for World Studio:
// Time-of-Day presets, 4 traversal modes, 6 selectable cars, 5 selectable characters,
// 11 cinematic cameras, Street Atlas landmarks, and AI/vehicle kinematics.

export const WORLD_GRID = {
  cols: 10,
  rows: 10,
  pitch: 72,
  roadW: 16,
  sidewalk: 3.5,
  half: 360,
  shoreX: 433.5,
  roads: [-360, -288, -216, -144, -72, 0, 72, 144, 216, 288, 360],
};

export const TIME_OF_DAY_PRESETS = [
  {
    id: 'golden',
    label: 'Golden Hour',
    subtitle: 'GTA VI Sunset',
    swatch: 'linear-gradient(135deg, #1b2a7a 0%, #c83b6e 55%, #ff8c38 100%)',
    sunDir: [-0.36, 0.148, -0.921],
    skyZenith: [0.012, 0.048, 0.21],
    skyUpper: [0.045, 0.075, 0.29],
    skyMid: [0.22, 0.072, 0.28],
    skyCoral: [0.68, 0.145, 0.29],
    skyHorizHot: [0.96, 0.34, 0.11],
    skyHorizCool: [0.24, 0.11, 0.29],
    fogHex: '#b87a92',
    fogAway: [0.16, 0.20, 0.44],
    fogSun: [0.92, 0.38, 0.22],
    fogDensity: 0.00022,
    sunColor: '#ff9d52',
    sunIntensity: 2.65,
    hemiSky: '#5084dc',
    hemiGround: '#2b1829',
    hemiIntensity: 0.58,
    rimColor: '#4e82e8',
    rimIntensity: 0.22,
    envIntensity: 0.85,
    exposure: 1.02,
    nightAmt: 0.0,
    dayAmt: 0.0,
    cloudBright: [1.15, 0.48, 0.22],
    cloudMid: [0.58, 0.16, 0.34],
    cloudShadow: [0.09, 0.055, 0.19],
  },
  {
    id: 'midday',
    label: 'Midday Sun',
    subtitle: 'Tropical Noon',
    swatch: 'linear-gradient(135deg, #0d58c8 0%, #3aa6f2 60%, #a8e4ff 100%)',
    sunDir: [0.28, 0.88, -0.38],
    skyZenith: [0.032, 0.18, 0.62],
    skyUpper: [0.075, 0.30, 0.78],
    skyMid: [0.16, 0.46, 0.88],
    skyCoral: [0.36, 0.64, 0.94],
    skyHorizHot: [0.76, 0.86, 0.96],
    skyHorizCool: [0.46, 0.70, 0.92],
    fogHex: '#9ac6ea',
    fogAway: [0.34, 0.56, 0.82],
    fogSun: [0.78, 0.84, 0.92],
    fogDensity: 0.00016,
    sunColor: '#fff4df',
    sunIntensity: 3.1,
    hemiSky: '#8cc7ff',
    hemiGround: '#545b5e',
    hemiIntensity: 0.86,
    rimColor: '#98d2ff',
    rimIntensity: 0.28,
    envIntensity: 1.08,
    exposure: 1.05,
    nightAmt: 0.0,
    dayAmt: 1.0,
    cloudBright: [1.35, 1.32, 1.28],
    cloudMid: [0.82, 0.86, 0.94],
    cloudShadow: [0.36, 0.44, 0.58],
  },
  {
    id: 'bluehour',
    label: 'Blue Hour',
    subtitle: 'Neon Dusk',
    swatch: 'linear-gradient(135deg, #091334 0%, #262266 55%, #b23874 100%)',
    sunDir: [-0.56, 0.048, -0.827],
    skyZenith: [0.005, 0.014, 0.075],
    skyUpper: [0.014, 0.028, 0.13],
    skyMid: [0.068, 0.036, 0.19],
    skyCoral: [0.34, 0.082, 0.26],
    skyHorizHot: [0.58, 0.18, 0.28],
    skyHorizCool: [0.06, 0.07, 0.20],
    fogHex: '#352c58',
    fogAway: [0.055, 0.075, 0.21],
    fogSun: [0.44, 0.15, 0.26],
    fogDensity: 0.00028,
    sunColor: '#e26a92',
    sunIntensity: 1.25,
    hemiSky: '#2f4ea0',
    hemiGround: '#191026',
    hemiIntensity: 0.44,
    rimColor: '#3ec6ff',
    rimIntensity: 0.36,
    envIntensity: 0.58,
    exposure: 0.98,
    nightAmt: 0.52,
    dayAmt: 0.0,
    cloudBright: [0.64, 0.24, 0.38],
    cloudMid: [0.22, 0.11, 0.28],
    cloudShadow: [0.035, 0.03, 0.10],
  },
  {
    id: 'night',
    label: 'Midnight Vice',
    subtitle: 'Starlit Neon',
    swatch: 'linear-gradient(135deg, #030614 0%, #0b1436 60%, #1c2c5e 100%)',
    sunDir: [0.34, 0.54, -0.77],
    skyZenith: [0.002, 0.005, 0.022],
    skyUpper: [0.005, 0.012, 0.042],
    skyMid: [0.010, 0.022, 0.068],
    skyCoral: [0.022, 0.038, 0.105],
    skyHorizHot: [0.045, 0.075, 0.15],
    skyHorizCool: [0.014, 0.024, 0.062],
    fogHex: '#0d1630',
    fogAway: [0.014, 0.024, 0.062],
    fogSun: [0.042, 0.065, 0.13],
    fogDensity: 0.00032,
    sunColor: '#90b8ff',
    sunIntensity: 0.68,
    hemiSky: '#1b3068',
    hemiGround: '#0d0919',
    hemiIntensity: 0.34,
    rimColor: '#ff3d8b',
    rimIntensity: 0.28,
    envIntensity: 0.36,
    exposure: 0.94,
    nightAmt: 1.0,
    dayAmt: 0.0,
    cloudBright: [0.12, 0.16, 0.28],
    cloudMid: [0.05, 0.07, 0.15],
    cloudShadow: [0.012, 0.016, 0.042],
  },
];

export const TRAVERSAL_MODES = [
  { id: 'foot', label: 'On Foot', key: '1', desc: 'Explore sidewalks & landmarks' },
  { id: 'car', label: 'Drive Car', key: '2', desc: 'High-speed drift & nitro' },
  { id: 'bike', label: 'Bicycle', key: '3', desc: 'Coastal cruiser w/ bell' },
  { id: 'heli', label: 'Helicopter', key: '4', desc: '3D flight & searchlight' },
];

export const CAR_PRESETS = [
  {
    id: 'hero_glb',
    label: 'Origin Coupe (Previous GLB)',
    tag: 'ORIGINAL GLB',
    paint: '#ff3d8b',
    paintHex: 0xff3d8b,
    underglow: '#2ee6ff',
    attachment: 'spoiler',
    trim: 1,
    wheel: 1,
    speedMul: 1.18,
    accelMul: 1.16,
    gripMul: 1.1,
    statSpeed: 98,
    statHandling: 94,
  },
  {
    id: 'taxi',
    label: 'NYC Yellow Taxi (Latest)',
    tag: 'MEDALLION',
    paint: '#ffbe14',
    paintHex: 0xffbe14,
    underglow: '#ffd646',
    attachment: 'taxi',
    trim: 0,
    wheel: 0,
    speedMul: 1.0,
    accelMul: 1.0,
    gripMul: 1.05,
    statSpeed: 84,
    statHandling: 88,
  },
  {
    id: 'police_sedan',
    label: 'NYPD Patrol Sedan',
    tag: 'POLICE',
    paint: '#f6f9fc',
    paintHex: 0xf6f9fc,
    underglow: '#2b7cff',
    attachment: 'police',
    trim: 2,
    wheel: 3,
    speedMul: 1.12,
    accelMul: 1.14,
    gripMul: 1.12,
    statSpeed: 94,
    statHandling: 92,
  },
  {
    id: 'police_suv',
    label: 'NYPD Interceptor SUV',
    tag: 'POLICE',
    paint: '#f6f9fc',
    paintHex: 0xf6f9fc,
    underglow: '#ff2b55',
    attachment: 'police',
    trim: 2,
    wheel: 3,
    speedMul: 1.1,
    accelMul: 1.12,
    gripMul: 1.14,
    statSpeed: 92,
    statHandling: 94,
  },
  {
    id: 'boro_taxi',
    label: 'NYC Boro Green Taxi',
    tag: 'BORO',
    paint: '#5cae3e',
    paintHex: 0x5cae3e,
    underglow: '#38ff7a',
    attachment: 'taxi',
    trim: 0,
    wheel: 0,
    speedMul: 0.98,
    accelMul: 0.98,
    gripMul: 1.04,
    statSpeed: 82,
    statHandling: 86,
  },
  {
    id: 'sedan',
    label: 'Manhattan Sedan',
    tag: 'EXEC',
    paint: '#1d3b6c',
    paintHex: 0x1d3b6c,
    underglow: '#2ee6ff',
    attachment: 'none',
    trim: 1,
    wheel: 1,
    speedMul: 1.06,
    accelMul: 1.04,
    gripMul: 1.06,
    statSpeed: 88,
    statHandling: 90,
  },
  {
    id: 'suv',
    label: 'Metropolitan SUV',
    tag: 'SUV',
    paint: '#16191e',
    paintHex: 0x16191e,
    underglow: '#ffae00',
    attachment: 'none',
    trim: 2,
    wheel: 3,
    speedMul: 1.02,
    accelMul: 1.06,
    gripMul: 1.1,
    statSpeed: 86,
    statHandling: 89,
  },
  {
    id: 'minivan',
    label: 'Midtown Minivan',
    tag: 'VAN',
    paint: '#26354f',
    paintHex: 0x26354f,
    underglow: '#2ee6ff',
    attachment: 'none',
    trim: 1,
    wheel: 0,
    speedMul: 0.92,
    accelMul: 0.94,
    gripMul: 1.02,
    statSpeed: 76,
    statHandling: 82,
  },
  {
    id: 'pickup',
    label: 'Borough Pickup',
    tag: 'TRUCK',
    paint: '#8f1a1d',
    paintHex: 0x8f1a1d,
    underglow: '#ff7b1c',
    attachment: 'none',
    trim: 2,
    wheel: 3,
    speedMul: 0.96,
    accelMul: 1.02,
    gripMul: 1.06,
    statSpeed: 82,
    statHandling: 84,
  },
  {
    id: 'van',
    label: 'Express Fleet Van',
    tag: 'CARGO',
    paint: '#f4f5f6',
    paintHex: 0xf4f5f6,
    underglow: '#2ee6ff',
    attachment: 'none',
    trim: 2,
    wheel: 0,
    speedMul: 0.88,
    accelMul: 0.9,
    gripMul: 0.98,
    statSpeed: 72,
    statHandling: 78,
  },
];

export const CHARACTER_PRESETS = [
  {
    id: 'protagonist_glb',
    label: 'Origin Hero (Original GLB)',
    role: 'Original Skinned Protagonist Model',
    swatch: '#ff5d8f',
    tint: '#ffffff',
    accent: '#ff3d8b',
    emissive: '#000000',
    speedMul: 1.0,
  },
  {
    id: 'nyc_classic',
    label: 'NYC Citizen (Latest 15-Bone)',
    role: '15-Bone Rig · Procedural Street Style',
    swatch: '#3b82f6',
    tint: '#ffffff',
    accent: '#2ee6ff',
    emissive: '#000000',
    speedMul: 1.0,
  },
  {
    id: 'business_suit',
    label: 'Executive Suit',
    role: '15-Bone Rig · Tailored Charcoal Coat',
    swatch: '#1e293b',
    tint: '#e2e8f0',
    accent: '#94a3b8',
    emissive: '#000000',
    speedMul: 1.0,
  },
  {
    id: 'street_hoodie',
    label: 'Downtown Streetwear',
    role: '15-Bone Rig · Crimson Jacket & Sneakers',
    swatch: '#dc2626',
    tint: '#ffd2c8',
    accent: '#f87171',
    emissive: '#000000',
    speedMul: 1.05,
  },
  {
    id: 'metro_runner',
    label: 'Park Runner',
    role: '15-Bone Rig · Athletic Emerald Kit',
    swatch: '#10b981',
    tint: '#a7f3d0',
    accent: '#34d399',
    emissive: '#000000',
    speedMul: 1.1,
  },
  {
    id: 'nypd_officer',
    label: 'NYPD Officer',
    role: '15-Bone Rig · Navy Patrol Uniform',
    swatch: '#1d4ed8',
    tint: '#93c5fd',
    accent: '#60a5fa',
    emissive: '#000000',
    speedMul: 1.04,
  },
  {
    id: 'taxi_driver',
    label: 'Taxi Operator',
    role: '15-Bone Rig · High-Vis Yellow Jacket',
    swatch: '#f59e0b',
    tint: '#fde68a',
    accent: '#fbbf24',
    emissive: '#000000',
    speedMul: 1.0,
  },
];

export const CAMERA_MODES = [
  { id: 'chase', label: 'CHASE CAM', short: 'Chase' },
  { id: 'closechase', label: 'CLOSE ACTION', short: 'Close' },
  { id: 'hood', label: 'COCKPIT / HOOD', short: 'Hood' },
  { id: 'orbit', label: 'CINEMATIC ORBIT', short: 'Orbit' },
  { id: 'lowtrack', label: 'LOW WHEEL TRACK', short: 'Low Track' },
  { id: 'roadside', label: 'ROADSIDE FLYBY', short: 'Flyby' },
  { id: 'helinews', label: 'HELI NEWS CAM', short: 'Heli News' },
  { id: 'skyline', label: 'SKYLINE WIDE', short: 'Skyline' },
  { id: 'coastal', label: 'COASTAL PAN', short: 'Coastal' },
  { id: 'topdown', label: 'CLASSIC TOP-DOWN', short: 'Top-Down' },
  { id: 'drone', label: 'HIGH DRONE', short: 'Drone' },
];

export const LANDMARKS = [
  { id: 'beachfront', name: 'Beachfront Blvd', district: 'Vice Coast', x: 368, z: 196, parkIndex: -1 },
  { id: 'lingaraj', name: 'Lingaraj Mandir', district: 'Heritage Park', x: -180, z: -180, parkIndex: 0 },
  { id: 'giet', name: 'GIET Campus', district: 'Innovation Hub', x: 180, z: -180, parkIndex: 1 },
  { id: 'bindu', name: 'Bindu Sagar', district: 'Lake Plaza', x: 0, z: 0, parkIndex: 2 },
  { id: 'khandagiri', name: 'Khandagiri & Udayagiri', district: 'West Ridge', x: -180, z: 180, parkIndex: 3 },
  { id: 'rammandir', name: 'Ram Mandir', district: 'South Quarter', x: 180, z: 180, parkIndex: 4 },
  { id: 'downtown', name: 'Downtown Vice Core', district: 'Financial Grid', x: 0, z: -72, parkIndex: -1 },
  { id: 'oceanpier', name: 'Oceanfront Boardwalk', district: 'Surf Strip', x: 392, z: 24, parkIndex: -1 },
];

export const DENSITY_LEVELS = {
  off: 0,
  low: 0.4,
  med: 0.72,
  high: 1.0,
};

export function getPresetById(list, id) {
  return list.find((item) => item.id === id) || list[0];
}

export function filterLandmarks(landmarks, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return landmarks;
  return landmarks.filter(
    (lm) =>
      lm.name.toLowerCase().includes(q) ||
      lm.district.toLowerCase().includes(q) ||
      lm.id.toLowerCase().includes(q),
  );
}

/**
 * Projects world (x, z) coordinates into normalized 0..100% map coordinates for Street Atlas UI.
 */
export function worldToAtlasPercent(x, z, worldHalf = 440) {
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const px = clamp01((x + worldHalf) / (worldHalf * 2)) * 100;
  const py = clamp01((z + worldHalf) / (worldHalf * 2)) * 100;
  return { x: +px.toFixed(2), y: +py.toFixed(2) };
}

/**
 * Pure bicycle kinematics with realistic pedaling, coasting drag, lean-into-turns, and world bounds.
 */
export function stepBicycleKinematics(state, input, dt, worldLimit = 415) {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  const maxSpeed = input.sprint ? 19.5 : 13.5;
  const accel = input.sprint ? 11.5 : 7.8;
  let speed = state.speed;

  if (input.throttle > 0.05) {
    speed = Math.min(maxSpeed, speed + accel * input.throttle * safeDt);
  } else if (input.throttle < -0.05) {
    if (speed > 0.3) {
      speed = Math.max(0, speed - 18.0 * Math.abs(input.throttle) * safeDt);
    } else {
      speed = Math.max(-4.5, speed + 5.0 * input.throttle * safeDt);
    }
  } else {
    speed *= Math.exp(-1.15 * safeDt);
    if (Math.abs(speed) < 0.04) speed = 0;
  }

  if (input.brake) {
    speed *= Math.exp(-8.0 * safeDt);
  }

  const speedFactor = Math.min(1, Math.abs(speed) / 3.5);
  const steerRate = 2.35 * (0.45 + 0.55 * speedFactor) * (speed < -0.1 ? -1 : 1);
  const yaw = state.yaw - input.steer * steerRate * safeDt;
  const targetLean = Math.max(-0.42, Math.min(0.42, -input.steer * speedFactor * 0.36));
  const lean = state.lean + (targetLean - state.lean) * Math.min(1, 9 * safeDt);
  const pedalPhase = state.pedalPhase + Math.abs(speed) * safeDt * 1.95;

  const nx = Math.max(-worldLimit, Math.min(worldLimit, state.x + Math.sin(yaw) * speed * safeDt));
  const nz = Math.max(-worldLimit, Math.min(worldLimit, state.z + Math.cos(yaw) * speed * safeDt));

  return {
    x: nx,
    y: state.y ?? 0,
    z: nz,
    yaw,
    speed,
    lean,
    pedalPhase,
  };
}

/**
 * Pure 3D helicopter flight kinematics: collective lift/descent, yaw, pitch/roll tilt, and rotor spin.
 */
export function stepHelicopterKinematics(state, input, dt, worldLimit = 540) {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  const minAlt = 0.25;
  const maxAlt = 165;
  const yawRate = 1.65;
  const yaw = state.yaw - (input.yaw || 0) * yawRate * safeDt;

  const forwardX = Math.sin(yaw);
  const forwardZ = Math.cos(yaw);
  const rightX = -forwardZ;
  const rightZ = forwardX;

  const airborne = state.y > 0.7 || (input.ascend || 0) > 0.05;
  const targetFwd = airborne ? (input.throttle || 0) * 44 : 0;
  const targetStrafe = airborne ? (input.strafe || 0) * 20 : 0;
  const targetVy = ((input.ascend || 0) - (input.descend || 0)) * 22;

  const targetVx = forwardX * targetFwd + rightX * targetStrafe;
  const targetVz = forwardZ * targetFwd + rightZ * targetStrafe;

  const dampH = 1 - Math.exp(-2.4 * safeDt);
  const dampV = 1 - Math.exp(-3.2 * safeDt);

  const vx = state.vx + (targetVx - state.vx) * dampH;
  const vz = state.vz + (targetVz - state.vz) * dampH;
  let vy = state.vy + (targetVy - state.vy) * dampV;

  let y = state.y + vy * safeDt;
  if (y <= minAlt) {
    y = minAlt;
    vy = Math.max(0, vy);
  } else if (y > maxAlt) {
    y = maxAlt;
    vy = Math.min(0, vy);
  }

  const x = Math.max(-worldLimit, Math.min(worldLimit, state.x + vx * safeDt));
  const z = Math.max(-worldLimit, Math.min(worldLimit, state.z + vz * safeDt));

  const targetPitch = airborne ? Math.max(-0.28, Math.min(0.28, (input.throttle || 0) * 0.22)) : 0;
  const targetRoll = airborne
    ? Math.max(-0.34, Math.min(0.34, -(input.yaw || 0) * 0.22 - (input.strafe || 0) * 0.2))
    : 0;

  const pitch = state.pitch + (targetPitch - state.pitch) * Math.min(1, 5.5 * safeDt);
  const roll = state.roll + (targetRoll - state.roll) * Math.min(1, 5.5 * safeDt);
  const rotorRpm = airborne || Math.abs(vy) > 0.2 ? 1.0 : 0.45;
  const rotorAngle = state.rotorAngle + safeDt * (24 * rotorRpm);

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    yaw,
    pitch,
    roll,
    rotorAngle,
    speed: Math.hypot(vx, vz),
  };
}

/**
 * Pure sidewalk pedestrian AI step: walks grid sidewalks, pauses occasionally, turns at corners,
 * and flees perpendicular when a fast vehicle approaches within 11m.
 */
export function stepPedestrianAgent(agent, dt, hazardPos = null, hazardSpeed = 0, bounds = 374) {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  let { x, z, dirX, dirZ, speed, phase, state, stateTimer } = agent;
  let flee = false;

  if (hazardPos && hazardSpeed > 4.5) {
    const dx = x - hazardPos.x;
    const dz = z - hazardPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 11.5 && dist > 0.05) {
      flee = true;
      dirX = dx / dist;
      dirZ = dz / dist;
      state = 'flee';
      stateTimer = 1.4;
    }
  }

  if (state === 'flee') {
    stateTimer -= safeDt;
    const moveSpd = speed * 2.15;
    x += dirX * moveSpd * safeDt;
    z += dirZ * moveSpd * safeDt;
    phase += moveSpd * safeDt * 2.9;
    if (stateTimer <= 0) {
      state = 'walk';
      // Snap direction back to nearest cardinal axis
      if (Math.abs(dirX) >= Math.abs(dirZ)) {
        dirX = dirX >= 0 ? 1 : -1;
        dirZ = 0;
      } else {
        dirX = 0;
        dirZ = dirZ >= 0 ? 1 : -1;
      }
    }
  } else if (state === 'idle') {
    stateTimer -= safeDt;
    if (stateTimer <= 0) {
      state = 'walk';
      stateTimer = 4 + ((Math.abs(x * 13 + z * 7) % 10) * 0.6);
    }
  } else {
    x += dirX * speed * safeDt;
    z += dirZ * speed * safeDt;
    phase += speed * safeDt * 2.4;
    stateTimer -= safeDt;
    if (stateTimer <= 0) {
      state = 'idle';
      stateTimer = 1.2;
    }
  }

  // Turn around cleanly at city borders
  if (x > bounds) {
    x = bounds;
    dirX = -Math.abs(dirX || 1);
  } else if (x < -bounds) {
    x = -bounds;
    dirX = Math.abs(dirX || 1);
  }
  if (z > bounds) {
    z = bounds;
    dirZ = -Math.abs(dirZ || 1);
  } else if (z < -bounds) {
    z = -bounds;
    dirZ = Math.abs(dirZ || 1);
  }

  const yaw = Math.atan2(dirX, dirZ);
  return {
    ...agent,
    x,
    z,
    dirX,
    dirZ,
    yaw,
    phase,
    state,
    stateTimer,
    flee,
  };
}

/**
 * Pure police cruiser AI step: patrols avenues in grid lanes when calm, switches to high-speed
 * active pursuit with standoff braking when wantedActive is true.
 */
export function stepPoliceAgent(unit, dt, playerPos, wantedActive = false, bounds = 368) {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  let { x, z, yaw, speed, strobePhase, mode } = unit;

  mode = wantedActive ? 'pursuit' : 'patrol';
  strobePhase += safeDt * (wantedActive ? 14.0 : 5.0);

  if (wantedActive && playerPos) {
    const dx = playerPos.x - x;
    const dz = playerPos.z - z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const yawDiff = Math.atan2(Math.sin(desiredYaw - yaw), Math.cos(desiredYaw - yaw));
    const maxTurn = 2.65 * safeDt;
    yaw += Math.max(-maxTurn, Math.min(maxTurn, yawDiff));

    // Brake gently when right next to the player so cruisers surround rather than clip
    const targetSpeed = dist > 16 ? 27.5 : dist > 8.5 ? 16.0 : 4.0;
    speed += (targetSpeed - speed) * Math.min(1, 3.8 * safeDt);
  } else {
    const targetSpeed = 12.5;
    speed += (targetSpeed - speed) * Math.min(1, 2.5 * safeDt);

    // Smooth boundary U-turn when approaching edge of street grid
    const nearEdge = Math.abs(x) > bounds - 14 || Math.abs(z) > bounds - 14;
    if (nearEdge) {
      const toCenterYaw = Math.atan2(-x, -z);
      const diff = Math.atan2(Math.sin(toCenterYaw - yaw), Math.cos(toCenterYaw - yaw));
      yaw += Math.max(-2.2 * safeDt, Math.min(2.2 * safeDt, diff));
    }
  }

  x = Math.max(-bounds, Math.min(bounds, x + Math.sin(yaw) * speed * safeDt));
  z = Math.max(-bounds, Math.min(bounds, z + Math.cos(yaw) * speed * safeDt));

  const vx = Math.sin(yaw) * speed;
  const vz = Math.cos(yaw) * speed;

  return {
    ...unit,
    x,
    z,
    vx,
    vz,
    yaw,
    speed,
    strobePhase,
    mode,
  };
}

/**
 * Pure Doppler pitch & distance attenuation model for police siren Web Audio synthesis.
 */
export function computeDopplerSirenParams(listenerPos, listenerVel, sourcePos, sourceVel) {
  const dx = sourcePos.x - listenerPos.x;
  const dy = (sourcePos.y || 0) - (listenerPos.y || 0);
  const dz = sourcePos.z - listenerPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.5) {
    return { distance: dist, gain: 1.0, pitchRatio: 1.0 };
  }
  const nx = dx / dist;
  const nz = dz / dist;
  // Relative closing velocity along line of sight (positive = moving closer -> higher pitch)
  const relVel =
    ((listenerVel.x || 0) - (sourceVel.x || 0)) * nx +
    ((listenerVel.z || 0) - (sourceVel.z || 0)) * nz;
  const speedOfSound = 343;
  const clampedRel = Math.max(-65, Math.min(65, relVel));
  const pitchRatio = +(speedOfSound / (speedOfSound - clampedRel)).toFixed(4);
  const gain = +Math.max(0, Math.min(1, 1 / (1 + Math.pow(dist / 34, 1.55)))).toFixed(4);
  return { distance: +dist.toFixed(2), gain, pitchRatio };
}
