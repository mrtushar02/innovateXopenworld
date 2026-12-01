import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GTA6_CONFIG, GTA6_SUN_DIR } from './config.js';
import { GTA6_SKY_COMMON_GLSL, GTA6_SKY_BODY_GLSL, buildSkySectionSource } from './sky.js';
import { buildOceanSectionSource } from './ocean.js';
import { buildSurfacesSectionSource, buildBuildingShaderSource } from './surfaces.js';
import {
  buildLightingSectionSource,
  buildPostProcessingSectionSource,
  buildBootSectionSource,
} from './lightingAndPost.js';
import {
  isAndroidOrMobile,
  computeJoystickOutput,
  shouldShowRotateOverlay,
  buildTouchInputBridgeSource,
  buildFootTouchInputPatch,
  buildMobileHudComponentSource,
} from './mobileControls.js';
import {
  CAMERA_MODES,
  CAR_PRESETS,
  CHARACTER_PRESETS,
  LANDMARKS,
  TIME_OF_DAY_PRESETS,
  TRAVERSAL_MODES,
  computeDopplerSirenParams,
  filterLandmarks,
  stepBicycleKinematics,
  stepHelicopterKinematics,
  stepPedestrianAgent,
  stepPoliceAgent,
  worldToAtlasPercent,
} from './worldPresets.js';
import {
  buildExtendedCameraSource,
  buildExtendedPositionHelpersPatch,
  buildExtendedStorePatch,
  buildWorldSimulationSource,
} from './worldSimulation.js';
import { buildStudioUISource } from './studioUI.js';
import { applyGraphicsPatches } from '../../scripts/apply-graphics.js';

function assertBalancedDelimiters(code, label) {
  const stripped = code
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  let braces = 0;
  let parens = 0;
  for (const ch of stripped) {
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '(') parens++;
    else if (ch === ')') parens--;
    assert.ok(braces >= 0, `${label}: negative brace depth`);
    assert.ok(parens >= 0, `${label}: negative paren depth`);
  }
  assert.equal(braces, 0, `${label}: unbalanced curly braces (${braces})`);
  assert.equal(parens, 0, `${label}: unbalanced parentheses (${parens})`);
}

test('GTA 6 sun direction is normalized and at realistic golden-hour elevation', () => {
  const [x, y, z] = GTA6_SUN_DIR;
  const len = Math.hypot(x, y, z);
  assert.ok(Math.abs(len - 1) < 1e-4, `Expected unit sun vector, got length ${len}`);
  const elevDeg = (Math.asin(y) * 180) / Math.PI;
  assert.ok(elevDeg >= 5 && elevDeg <= 15, `Expected 5-15 deg sunset sun, got ${elevDeg.toFixed(2)}`);
});

test('all custom GLSL and JS graphics + World Studio sections have balanced delimiters', () => {
  assertBalancedDelimiters(GTA6_SKY_COMMON_GLSL, 'GTA6_SKY_COMMON_GLSL');
  assertBalancedDelimiters(GTA6_SKY_BODY_GLSL, 'GTA6_SKY_BODY_GLSL');
  assertBalancedDelimiters(
    buildSkySectionSource().replaceAll('void main() {', 'void main() '),
    'sky section',
  );
  assertBalancedDelimiters(buildOceanSectionSource(), 'ocean section');
  assertBalancedDelimiters(buildSurfacesSectionSource(), 'surfaces section');
  assertBalancedDelimiters(buildBuildingShaderSource(), 'buildings section');
  assertBalancedDelimiters(buildLightingSectionSource(), 'lighting section');
  assertBalancedDelimiters(buildPostProcessingSectionSource(), 'post section');
  assertBalancedDelimiters(buildBootSectionSource(), 'boot section');
  assertBalancedDelimiters(buildTouchInputBridgeSource(), 'touch input bridge');
  assertBalancedDelimiters(buildFootTouchInputPatch(), 'foot touch input');
  assertBalancedDelimiters(buildMobileHudComponentSource(), 'mobile liquid glass HUD');
  assertBalancedDelimiters(buildExtendedStorePatch(), 'extended store patch');
  assertBalancedDelimiters(buildExtendedPositionHelpersPatch(), 'position helpers patch');
  assertBalancedDelimiters(buildExtendedCameraSource(), 'extended 11-camera UV');
  assertBalancedDelimiters(buildWorldSimulationSource(), 'world simulation');
  assertBalancedDelimiters(buildStudioUISource(), 'world studio UI');
});

test('custom ShaderMaterial ocean implements Gerstner waves, Fresnel, SSS, sun glitter, foam, and Time-of-Day uniforms', () => {
  const ocean = buildOceanSectionSource();
  assert.match(ocean, /new Ig\(/, 'Ocean must use custom THREE.ShaderMaterial (Ig)');
  assert.match(ocean, /gerstnerWave/);
  assert.match(ocean, /gerstnerMicroSample/);
  assert.match(ocean, /oceanSkyReflect/);
  assert.match(ocean, /uNightAmt/);
  assert.match(ocean, /uDayAmt/);
  assert.match(ocean, /fresnel/);
  assert.match(ocean, /sssCol/);
  assert.match(ocean, /sunGlitter/);
  assert.match(ocean, /foamCol/);
  assert.match(ocean, /#include <tonemapping_fragment>/);
  assert.match(ocean, /#include <colorspace_fragment>/);
});

test('EffectComposer post-processing includes Bloom, GTA VI color grading, and animated film grain', () => {
  const post = buildPostProcessingSectionSource();
  assert.match(post, /class GTA6GradeEffect extends PB/);
  assert.match(post, /uSaturation/);
  assert.match(post, /uVibrance/);
  assert.match(post, /uContrast/);
  assert.match(post, /uGrainIntensity/);
  assert.match(post, /gta6GrainHash/);
  assert.match(post, /b\.jsxs\(fz,/);
  assert.match(post, /b\.jsx\(Fz,/);
  assert.match(post, /b\.jsx\(GTA6GradePass,/);
});

test('lighting uses hosted Venice Sunset HDRI and publishes live Time-of-Day light refs', () => {
  const hdriPath = path.resolve(process.cwd(), GTA6_CONFIG.hdriPath.slice(1));
  assert.ok(fs.existsSync(hdriPath), `Expected HDRI file to exist at ${hdriPath}`);
  const lightSrc = buildLightingSectionSource();
  assert.match(lightSrc, /venice_sunset_1k\.hdr/);
  assert.match(lightSrc, /__LIGHT_REFS/);
  assert.match(lightSrc, /hemisphereLight/);
  assert.match(lightSrc, /directionalLight/);
});

test('World Studio presets cover 4 times of day, 4 modes, 6 cars, 5 characters, 11 cameras, and 8 landmarks', () => {
  assert.equal(TIME_OF_DAY_PRESETS.length, 4);
  assert.equal(TRAVERSAL_MODES.length, 4);
  assert.equal(CAR_PRESETS.length, 6);
  assert.equal(CHARACTER_PRESETS.length, 5);
  assert.equal(CAMERA_MODES.length, 11);
  assert.equal(LANDMARKS.length, 8);
  assert.ok(CAR_PRESETS.some((c) => c.attachment === 'police'));
  assert.ok(CAR_PRESETS.some((c) => c.attachment === 'taxi'));
});

test('Street Atlas search filter and coordinate projection work accurately', () => {
  const giet = filterLandmarks(LANDMARKS, 'giet');
  assert.equal(giet.length, 1);
  assert.equal(giet[0].id, 'giet');
  assert.equal(filterLandmarks(LANDMARKS, '').length, LANDMARKS.length);

  const center = worldToAtlasPercent(0, 0, 440);
  assert.equal(center.x, 50);
  assert.equal(center.y, 50);
  const east = worldToAtlasPercent(440, -440, 440);
  assert.equal(east.x, 100);
  assert.equal(east.y, 0);
});

test('Bicycle kinematics accelerate, steer with lean, pedal forward, and clamp to world bounds', () => {
  let state = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, lean: 0, pedalPhase: 0 };
  for (let i = 0; i < 40; i++) {
    state = stepBicycleKinematics(state, { throttle: 1, steer: 0.6, sprint: true, brake: false }, 0.05);
  }
  assert.ok(state.speed > 10, `Expected bicycle to accelerate, got ${state.speed}`);
  assert.ok(state.pedalPhase > 10, 'Expected pedal phase to advance');
  assert.ok(state.lean < -0.1, `Expected lean into right turn, got ${state.lean}`);
});

test('Helicopter kinematics ascend, fly forward when airborne, pitch/roll, and spin rotors', () => {
  let state = { x: 0, y: 0.25, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, rotorAngle: 0, speed: 0 };
  for (let i = 0; i < 30; i++) {
    state = stepHelicopterKinematics(
      state,
      { throttle: 1, yaw: 0.3, strafe: 0, ascend: 1, descend: 0 },
      0.05,
    );
  }
  assert.ok(state.y > 15, `Expected helicopter to climb, got y=${state.y}`);
  assert.ok(state.speed > 12, `Expected helicopter forward airspeed, got ${state.speed}`);
  assert.ok(state.pitch > 0.05, 'Expected forward nose-down pitch');
  assert.ok(state.rotorAngle > 20, 'Expected main rotor rotation');
});

test('Pedestrian AI walks sidewalks and flees when a fast vehicle approaches', () => {
  const calm = stepPedestrianAgent(
    { x: 0, z: 0, dirX: 0, dirZ: 1, yaw: 0, speed: 1.5, phase: 0, state: 'walk', stateTimer: 5 },
    0.05,
    { x: 100, z: 100 },
    20,
  );
  assert.equal(calm.state, 'walk');
  assert.ok(calm.z > 0);

  const panicked = stepPedestrianAgent(
    { x: 4, z: 0, dirX: 0, dirZ: 1, yaw: 0, speed: 1.5, phase: 0, state: 'walk', stateTimer: 5 },
    0.05,
    { x: 0, z: 0 },
    18,
  );
  assert.equal(panicked.state, 'flee');
  assert.equal(panicked.flee, true);
  assert.ok(panicked.x > 4, 'Expected pedestrian to flee away from hazard');
});

test('Police Cruiser AI switches from Patrol to Pursuit and Doppler Siren shifts pitch on approach', () => {
  const patrol = stepPoliceAgent(
    { id: 0, x: 0, z: 0, yaw: 0, speed: 10, strobePhase: 0, mode: 'patrol' },
    0.05,
    { x: 120, z: 0 },
    false,
  );
  assert.equal(patrol.mode, 'patrol');

  let pursuit = { id: 0, x: 0, z: 0, yaw: 0, speed: 10, strobePhase: 0, mode: 'patrol' };
  for (let i = 0; i < 25; i++) {
    pursuit = stepPoliceAgent(pursuit, 0.05, { x: 120, z: 0 }, true);
  }
  assert.equal(pursuit.mode, 'pursuit');
  assert.ok(pursuit.speed > 20, `Expected high pursuit speed, got ${pursuit.speed}`);
  assert.ok(pursuit.x > 5, 'Expected cruiser to steer toward player');

  const approaching = computeDopplerSirenParams(
    { x: 0, y: 0, z: 0 },
    { x: 0, z: 0 },
    { x: 30, y: 0, z: 0 },
    { x: -25, z: 0 },
  );
  const receding = computeDopplerSirenParams(
    { x: 0, y: 0, z: 0 },
    { x: 0, z: 0 },
    { x: 30, y: 0, z: 0 },
    { x: 25, z: 0 },
  );
  assert.ok(approaching.pitchRatio > 1.0, 'Approaching police siren must pitch up');
  assert.ok(receding.pitchRatio < 1.0, 'Receding police siren must pitch down');
  assert.ok(approaching.gain > 0.3 && approaching.gain <= 1.0);
});

test('Android/mobile detection identifies Android UA, touch devices, and ?mobile override accurately', () => {
  assert.equal(
    isAndroidOrMobile({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
      innerWidth: 412,
      innerHeight: 915,
    }),
    true,
  );
  assert.equal(
    isAndroidOrMobile({
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/126.0 Safari/537.36',
      maxTouchPoints: 0,
      innerWidth: 1440,
      innerHeight: 900,
    }),
    false,
  );
  assert.equal(
    isAndroidOrMobile({
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      search: '?mobile=1',
      innerWidth: 1280,
      innerHeight: 720,
    }),
    true,
  );
  assert.equal(
    isAndroidOrMobile({
      userAgent: 'Mozilla/5.0 (Linux; Android 14)',
      search: '?mobile=0',
    }),
    false,
  );
});

test('analog joystick math applies deadzone, clamps radius, and maps screen up to positive throttle', () => {
  const dead = computeJoystickOutput(2, -2, 50, 0.12);
  assert.equal(dead.x, 0);
  assert.equal(dead.y, 0);
  assert.equal(dead.steer, 0);
  assert.equal(dead.throttle, 0);

  const fullUp = computeJoystickOutput(0, -80, 50, 0.12);
  assert.equal(fullUp.knobY, -50);
  assert.equal(fullUp.throttle, 1);
  assert.equal(fullUp.steer, 0);

  const rightDiag = computeJoystickOutput(50, -50, 50, 0.12);
  assert.ok(rightDiag.steer > 0.65 && rightDiag.steer <= 0.72);
  assert.ok(rightDiag.throttle > 0.65 && rightDiag.throttle <= 0.72);
  assert.ok(Math.hypot(rightDiag.knobX, rightDiag.knobY) <= 50.001);
});

test('portrait rotate overlay triggers only on mobile portrait when CSS landscape is inactive', () => {
  assert.equal(shouldShowRotateOverlay({ isMobile: true, innerWidth: 390, innerHeight: 844 }), true);
  assert.equal(shouldShowRotateOverlay({ isMobile: true, innerWidth: 844, innerHeight: 390 }), false);
  assert.equal(shouldShowRotateOverlay({ isMobile: true, innerWidth: 390, innerHeight: 844, cssLandscapeActive: true }), false);
  assert.equal(shouldShowRotateOverlay({ isMobile: false, innerWidth: 390, innerHeight: 844 }), false);
});

test('applyGraphicsPatches transforms original bundle cleanly with all GTA 6 + World Studio upgrades', () => {
  const orig = fs.readFileSync(path.resolve(process.cwd(), 'build-source/index-BVGkoiR5.orig.js'), 'utf8');
  const patched = applyGraphicsPatches(orig);
  assert.notEqual(patched, orig);
  assert.match(patched, /gta6SkyGradient/);
  assert.match(patched, /starField/);
  assert.match(patched, /GTA6OceanShader/);
  assert.match(patched, /GTA6GradeEffect/);
  assert.match(patched, /MobileLiquidGlassHUD/);
  assert.match(patched, /WorldSimulation/);
  assert.match(patched, /WorldStudioUI/);
  assert.match(patched, /LivingPedestrians/);
  assert.match(patched, /PoliceUnits/);
  assert.match(patched, /CityTransitTraffic/);
  assert.match(patched, /BicycleVehicle/);
  assert.match(patched, /HelicopterVehicle/);
  assert.match(patched, /HeroCarExtras/);
  assert.match(patched, /helinews/);
  assert.match(patched, /venice_sunset_1k\.hdr/);
  assert.match(patched, /__IS_SW_GL/);
});

test('all GLSL #include replacements are immediately followed by a newline', () => {
  const sources = [
    buildOceanSectionSource(),
    buildSurfacesSectionSource(),
    buildBuildingShaderSource(),
  ];
  for (const src of sources) {
    const bad = src.match(/`#include <[a-z_]+>[^\n`]/g);
    assert.equal(bad, null, `Found #include without trailing newline: ${bad}`);
  }
});
