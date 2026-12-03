import * as THREE from './three-bridge.js';
import { getCityLayout, getLocationLabel, ISLAND_BOUNDS } from './city-config.js';
import { cityUniforms } from './materials.js';
import { buildStreetDetails } from './street-details.js';
import { createTrafficSystem } from './traffic.js';
import {
  PLAYER_CAR_MODELS,
  PLAYER_CHARACTER_STYLES,
  ThirdPersonControllerManager,
} from './controllers.js';
import { CameraSystem } from './cameras.js';
import { CityAudioSystem } from './audio-system.js';
import { NYCMapSystem } from './nyc-map.js';
import { setupSceneCulling, updateSceneCulling } from './scene-culling.js';

// Master coordinator connecting slop-newyork's full real systems (traffic, 200 vehicles, buses,
// 15-bone pedestrians + PBD ragdolls, 9 lofted car types + Hero GLB, 6 character outfits + Protagonist GLB,
// NYPD patrol/pursuit/lightbars, Web Audio spatial sound, animated signals/trees/props,
// interactive Street Atlas + radar minimap, and culling) into INNOVATEX 6.0.

const MODE_TO_SLOP = {
  foot: 'person',
  car: 'car',
  bike: 'cyclist',
  heli: 'helicopter',
};

const DENSITY_SCALE = {
  off: 0,
  low: 0.35,
  med: 0.72,
  high: 1.0,
};

let activeManager = null;

export function getSlopManager() {
  return activeManager;
}

export function initSlopWorld({
  scene,
  camera,
  renderer,
  cityRaw,
  initialMode = 'car',
  onTeleport,
  onAtlasToggle,
} = {}) {
  if (activeManager) return activeManager;

  const layout = getCityLayout(cityRaw);
  const blockHalf = 28; // (GRID.pitch - GRID.roadW) / 2
  const sidewalks = layout.blocks.map((b) => ({
    minX: b.cx - blockHalf,
    maxX: b.cx + blockHalf,
    minZ: b.cz - blockHalf,
    maxZ: b.cz + blockHalf,
  }));

  const colliders = layout.colliders && layout.colliders.length
    ? layout.colliders
    : (layout.buildings || []).map((b) => ({
        minX: b.x - (b.w || 8) * 0.5,
        maxX: b.x + (b.w || 8) * 0.5,
        minY: b.y0 || 0,
        maxY: (b.y0 || 0) + (b.h || 24),
        minZ: b.z - (b.d || 8) * 0.5,
        maxZ: b.z + (b.d || 8) * 0.5,
      }));

  // 1. Living sidewalks & street grid (traffic signals, walk boxes, food carts, hydrants, mailboxes, trees)
  const streetDetails = buildStreetDetails(scene, cityRaw);
  const allStaticColliders = [...colliders, ...streetDetails.footprints];

  // 2. Real road network + 200 lofted vehicles (taxis, Boro cabs, NYPD cruisers, sedans, SUVs, vans, 12 buses) + animated crowd + ragdolls
  const trafficSystem = createTrafficSystem(
    scene,
    sidewalks,
    allStaticColliders,
    streetDetails.signalIntersections
  );

  // 3. Multi-mode player controller (On Foot, Drive Any Car, Bicycle, Sightseeing Helicopter)
  const controllerManager = new ThirdPersonControllerManager(scene, allStaticColliders);
  controllerManager.setMode(MODE_TO_SLOP[initialMode] || 'car');

  // 4. Camera system (orbital + speed-FOV + scroll zoom support)
  const cameraSystem = new CameraSystem(
    renderer?.domElement || document.querySelector('canvas'),
    controllerManager,
    camera
  );

  // 5. Spatial Web Audio engine with HRTF panning, acoustic building occlusion, engines, sirens, horns & voices
  const simulationRef = {
    controllerManager,
    trafficSystem,
    highwayTraffic: { cars: [] },
    streetDetails,
    colliders,
  };
  const audioSystem = new CityAudioSystem(simulationRef);

  const onAnyCollision = (impact) => {
    audioSystem.handleCollision(impact);
  };
  controllerManager.setCollisionListener(onAnyCollision);
  trafficSystem.setCollisionListener(onAnyCollision);

  // 6. Interactive Radar Minimap + Street Atlas UI
  const mapSystem = new NYCMapSystem({
    controllerManager,
    cameraSystem,
    trafficSystem,
    cityRaw,
    onTeleport: (x, z) => {
      const mode = controllerManager.activeMode;
      const y = mode === 'helicopter' ? 68 : controllerManager.getGroundHeight(x, z, mode);
      controllerManager.teleportActive(x, y, z, 0);
      cameraSystem.resetForTeleport();
      if (onTeleport) onTeleport(x, z, y);
    },
    onToggle: onAtlasToggle,
  });

  // 7. Scene spatial chunking / distance culling
  setupSceneCulling(scene, [streetDetails.group], null);
  const sceneCulling = { update: (cam) => cam && updateSceneCulling(cam.position) };

  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;
  let lastCarKey = '';
  let lastCharKey = '';
  let lastMode = '';
  let lastPoliceMode = '';
  let lastSiren = null;
  let lastNpc = '';
  let lastTraffic = '';

  const state = {
    fps: 60,
    activeVehicles: 0,
    activePeds: 0,
    policeUnits: [],
    location: 'Ocean Drive · Beachfront',
  };

  function syncPlayerConfig(cfg = {}) {
    const carKey = `${cfg.carModel || 'hero_glb'}|${cfg.carPaint ?? ''}|${cfg.trim ?? ''}|${cfg.wheelStyle ?? ''}|${cfg.underglow || 'none'}|${cfg.siren !== false}`;
    if (carKey !== lastCarKey) {
      lastCarKey = carKey;
      controllerManager.setCarConfig({
        modelId: cfg.carModel || 'hero_glb',
        paintHex: cfg.carPaint ?? null,
        trim: cfg.trim ?? null,
        wheelStyle: cfg.wheelStyle ?? null,
        underglow: cfg.underglow || 'none',
        siren: cfg.siren !== false,
      });
    }

    const charKey = `${cfg.charModel || 'protagonist_glb'}|${!!cfg.charFemale}|${cfg.charSeed ?? 4.2}`;
    if (charKey !== lastCharKey) {
      lastCharKey = charKey;
      controllerManager.setCharacterConfig({
        modelId: cfg.charModel || 'protagonist_glb',
        female: !!cfg.charFemale,
        seed: cfg.charSeed ?? 4.2,
      });
    }

    const wantedSlopMode = MODE_TO_SLOP[cfg.mode] || 'person';
    if (wantedSlopMode !== lastMode) {
      lastMode = wantedSlopMode;
      controllerManager.setMode(wantedSlopMode);
    }

    if (cfg.policeMode && cfg.policeMode !== lastPoliceMode) {
      lastPoliceMode = cfg.policeMode;
      trafficSystem.setPoliceMode(cfg.policeMode === 'chase' ? 'pursuit' : cfg.policeMode);
    }

    if (typeof cfg.siren === 'boolean' && cfg.siren !== lastSiren) {
      lastSiren = cfg.siren;
      trafficSystem.setPoliceSiren(cfg.siren);
    }

    if (cfg.npcDensity && cfg.npcDensity !== lastNpc) {
      lastNpc = cfg.npcDensity;
      trafficSystem.setPedestrianDensityScale(DENSITY_SCALE[cfg.npcDensity] ?? 0.72);
    }

    if (cfg.trafficDensity && cfg.trafficDensity !== lastTraffic) {
      lastTraffic = cfg.trafficDensity;
      trafficSystem.setTrafficDensityScale(DENSITY_SCALE[cfg.trafficDensity] ?? 0.72);
    }
  }

  function updateAtmosphere(todPreset, elapsed) {
    cityUniforms.uTime.value = elapsed;
    if (!todPreset) return;
    const [sx, sy, sz] = todPreset.sunDir || [-0.36, 0.148, -0.921];
    if (cityUniforms.uSkySunDir) cityUniforms.uSkySunDir.value.set(sx, sy, sz).normalize();
    if (todPreset.sunColor && cityUniforms.uSunColor) cityUniforms.uSunColor.value.set(todPreset.sunColor);
    const night = todPreset.nightAmt ?? 0;
    const day = todPreset.dayAmt ?? 0;
    // Glow reaches peak at night (1.2), warm dusk at golden hour (0.55), low at midday (0.12)
    cityUniforms.uInteriorGlow.value = night > 0.5 ? 1.25 : day > 0.5 ? 0.12 : todPreset.id === 'bluehour' ? 0.92 : 0.48;
    if (cityUniforms.uExposure) cityUniforms.uExposure.value = todPreset.exposure ?? 1.02;
  }

  function update(dt, elapsed, opts = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    fpsFrames++;
    fpsAccum += safeDt;
    if (fpsAccum >= 0.45) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      state.fps = currentFps;
      fpsFrames = 0;
      fpsAccum = 0;
    }

    updateAtmosphere(opts.todPreset, elapsed);
    syncPlayerConfig(opts);

    if (opts.playing) {
      controllerManager.update(safeDt, elapsed);
    } else {
      controllerManager.poseCharacters(safeDt);
    }

    const activeEnt = controllerManager.getActiveEntity();
    const parkedCar = controllerManager.activeMode !== 'car' ? controllerManager.entities.car : null;
    streetDetails.update(camera, elapsed);
    trafficSystem.update(safeDt, elapsed, activeEnt?.position, activeEnt, controllerManager.activeMode, camera, parkedCar);

    if (opts.useSlopCamera && opts.playing) {
      cameraSystem.update(safeDt, elapsed);
    } else if (camera) {
      cameraSystem.currentPos.copy(camera.position);
      const fwd = new THREE.Vector3(0, 0, -20).applyQuaternion(camera.quaternion);
      cameraSystem.currentLookAt.copy(camera.position).add(fwd);
    }

    if (opts.soundEnabled !== undefined && audioSystem.enabled !== opts.soundEnabled) {
      audioSystem.setEnabled(!!opts.soundEnabled);
    }
    audioSystem.update(safeDt, elapsed, camera, (opts.todPreset?.nightAmt || 0) > 0.4);
    mapSystem.setHudVisible(!!opts.playing);
    mapSystem.update();
    if (sceneCulling && sceneCulling.update) sceneCulling.update(camera);

    // Live telemetry for Studio HUD / Street Atlas
    let vCount = 0;
    state.policeUnits.length = 0;
    for (let i = 0; i < trafficSystem.cars.length; i++) {
      const c = trafficSystem.cars[i];
      if (!c.edge) continue;
      vCount++;
      if (c.isPolice) state.policeUnits.push({ id: 'pd_' + i, x: c.x, z: c.z });
    }
    for (let i = 0; i < trafficSystem.buses.length; i++) {
      if (trafficSystem.buses[i].edge) vCount++;
    }
    state.activeVehicles = vCount;
    let pCount = 0;
    for (let i = 0; i < trafficSystem.peds.length; i++) {
      if (trafficSystem.peds[i].placed) pCount++;
    }
    state.activePeds = pCount;
    if (activeEnt) {
      state.location = getLocationLabel(activeEnt.position.x, activeEnt.position.z);
    }
  }

  activeManager = {
    streetDetails,
    trafficSystem,
    controllerManager,
    cameraSystem,
    audioSystem,
    mapSystem,
    sceneCulling,
    PLAYER_CAR_MODELS,
    PLAYER_CHARACTER_STYLES,
    state,
    update,
    unlockAudio: () => audioSystem.unlock(),
    honk: () => {
      const ent = controllerManager.getActiveEntity();
      audioSystem.honk(ent);
    },
    spawnBackup: () => {
      const ent = controllerManager.getActiveEntity();
      return trafficSystem.spawnPoliceBackup(ent?.position?.x || 0, ent?.position?.z || 0);
    },
    setStreetDetailsVisible: (flags) => streetDetails.setVisible(flags),
    toggleAtlas: (force) => mapSystem.toggleFullMap(force),
    getActiveEntity: () => controllerManager.getActiveEntity(),
    setTouchInput: (input) => controllerManager.setTouchInput(input),
    ISLAND_BOUNDS,
  };

  window.__SLOP_MGR = activeManager;
  window.__SLOP_ACTIVE = true;
  return activeManager;
}

