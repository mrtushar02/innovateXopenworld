import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GTA6_CONFIG } from '../src/graphics/config.js';
import { buildSkySectionSource } from '../src/graphics/sky.js';
import { buildOceanSectionSource } from '../src/graphics/ocean.js';
import {
  buildBuildingShaderSource,
  buildSurfacesSectionSource,
} from '../src/graphics/surfaces.js';
import {
  buildBootSectionSource,
  buildLightingSectionSource,
  buildPostProcessingSectionSource,
} from '../src/graphics/lightingAndPost.js';
import {
  buildFootTouchInputPatch,
  buildMobileHudComponentSource,
  buildTouchInputBridgeSource,
} from '../src/graphics/mobileControls.js';
import {
  buildExtendedCameraSource,
  buildExtendedPositionHelpersPatch,
  buildExtendedStorePatch,
  buildWorldSimulationSource,
} from '../src/graphics/worldSimulation.js';
import { buildStudioUISource } from '../src/graphics/studioUI.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

export function replaceBetween(source, label, startMarker, endMarker, replacement) {
  const s = source.indexOf(startMarker);
  if (s === -1) {
    throw new Error(`[apply-graphics] Missing start marker for ${label}: ${startMarker}`);
  }
  const e = source.indexOf(endMarker, s);
  if (e === -1) {
    throw new Error(`[apply-graphics] Missing end marker for ${label}: ${endMarker}`);
  }
  return source.slice(0, s) + replacement + source.slice(e);
}

export function replaceExact(source, label, target, replacement) {
  const idx = source.indexOf(target);
  if (idx === -1) {
    throw new Error(`[apply-graphics] Missing exact target for ${label}`);
  }
  return source.slice(0, idx) + replacement + source.slice(idx + target.length);
}

export function applyGraphicsPatches(origJs) {
  let js = origJs;

  const [sx, sy, sz] = GTA6_CONFIG.sunRaw;
  const [ar, ag, ab] = GTA6_CONFIG.fogAwayRgb;
  const [sr, sg, sb] = GTA6_CONFIG.fogSunRgb;

  // 1. GTA 6 low golden-hour sun direction (dynamically modulated by TimeOfDayController)
  js = replaceExact(
    js,
    'SUN_DIRECTION',
    'bE=new q(-.52,.22,-.82).normalize()',
    `bE=new q(${sx},${sy},${sz}).normalize()`,
  );

  // 2. Clean GTA 6 atmospheric fog colors & density
  js = replaceExact(
    js,
    'FOG_CONSTANTS',
    'nP=new HA().setRGB(.24,.27,.4),sP=new HA().setRGB(.95,.42,.16),aP=.00042,rP=.0065',
    `nP=new HA().setRGB(${ar},${ag},${ab}),sP=new HA().setRGB(${sr},${sg},${sb}),aP=${GTA6_CONFIG.fogDensity},rP=${GTA6_CONFIG.fogFalloff}`,
  );

  // 3. Analog touch input bridge for driving, bike, heli & mobile virtual keys
  js = replaceExact(
    js,
    'TOUCH_INPUT_BRIDGE',
    'function h5(){const g=tB("KeyW","ArrowUp")?1:0,A=tB("KeyS","ArrowDown")?1:0,I=tB("KeyA","ArrowLeft")?1:0,C=tB("KeyD","ArrowRight")?1:0;return{throttle:g-A,steer:C-I,handbrake:tB("Space"),boost:tB("ShiftLeft","ShiftRight")}}',
    buildTouchInputBridgeSource(),
  );

  // 4. Expand camera modes (py/D5) to all 11 cinematic cameras
  js = replaceBetween(
    js,
    'CAMERA_LIST_PY_D5',
    'const py=[',
    'fI=mW(',
    buildExtendedStorePatch(),
  );

  // 5. Extend dq/M5 position & heading helpers to support Foot, Car, Bicycle & Helicopter
  js = replaceExact(
    js,
    'POSITION_HELPERS_DQ_M5',
    'function dq(g){return g?XI.pos:xA.pos}function M5(g){return g?XI.yaw:xA.yaw}',
    buildExtendedPositionHelpersPatch(),
  );

  // 6. Hero Car DV: apply Car Preset paint, handling multipliers, and attach HeroCarExtras
  js = replaceExact(
    js,
    'HERO_CAR_PAINT_PRESET',
    'i=fI(Q=>DF[Q.paint%DF.length]),',
    '__carId=__WORLD_STORE(Q=>Q.carPreset),__carP=__WORLD_DATA.cars.find(Q=>Q.id===__carId)||__WORLD_DATA.cars[0],i=fI(Q=>Q.paint>0?DF[Q.paint%DF.length]:__carP.paint),',
  );

  js = replaceExact(
    js,
    'HERO_CAR_HANDLING',
    'const y=w?GC.boostSpeed:GC.maxSpeed;if(xA.braking=!1,l.throttle>0){if(D<-.5)D+=GC.brake*n,xA.braking=!0;else if(D<y){const v=w?GC.boostAccel:GC.accel;D=Math.min(y,D+v*(1-.55*(D/y))*n)}}',
    'const __hm=__WORLD_RUNTIME.carHandling||{speedMul:1,accelMul:1,gripMul:1},y=(w?GC.boostSpeed:GC.maxSpeed)*__hm.speedMul;if(xA.braking=!1,l.throttle>0){if(D<-.5)D+=GC.brake*n,xA.braking=!0;else if(D<y){const v=(w?GC.boostAccel:GC.accel)*__hm.accelMul;D=Math.min(y,D+v*(1-.55*(D/y))*n)}}',
  );

  js = replaceExact(
    js,
    'HERO_CAR_EXTRAS',
    'b.jsx(q5,{parts:B,rig:A,paintColor:i,underglow:e}),',
    'b.jsx(q5,{parts:B,rig:A,paintColor:i,underglow:e}),b.jsx(HeroCarExtras,{size:B.size}),',
  );

  js = replaceExact(
    js,
    'SPEEDOMETER_ALL_MODES',
    'const E=Math.abs(xA.speed)*SF;',
    'const __ms=fI.getState().mode,__rt=window.__WORLD_RUNTIME,__rawS=__ms==="bike"&&__rt?Math.abs(__rt.bikeSpeed):__ms==="heli"&&__rt?__rt.heliSpeed:Math.abs(xA.speed),E=__rawS*SF;',
  );

  // 7. Protagonist yV: register mesh & group refs for Character Selector & mode switching
  js = replaceExact(
    js,
    'PROTAGONIST_HOOK',
    'return O.useEffect(()=>(XI.body=g.current,XI.pos.copy(st.pos),XI.yaw=st.yaw,E("Idle",0),',
    'return O.useEffect(()=>{__WORLD_RUNTIME.protagonistScene=i;__WORLD_RUNTIME.protagonistGroupRef=A.current;const cp=__WORLD_DATA.chars.find(c=>c.id===__WORLD_STORE.getState().charPreset);cp&&__applyCharacterStyle(cp)},[i]),O.useEffect(()=>(XI.body=g.current,XI.pos.copy(st.pos),XI.yaw=st.yaw,E("Idle",0),',
  );

  // 8. Analog 360-deg walking input bridge for protagonist on mobile
  js = replaceExact(
    js,
    'FOOT_TOUCH_INPUT',
    'const D=(tB("KeyW","ArrowUp")?1:0)-(tB("KeyS","ArrowDown")?1:0),c=(tB("KeyD","ArrowRight")?1:0)-(tB("KeyA","ArrowLeft")?1:0);if(D||c){const w=Jq.value;aa.set(Math.sin(w),0,Math.cos(w));const y=-aa.z,p=aa.x;let R=aa.x*D+y*c,J=aa.z*D+p*c;const U=Math.hypot(R,J);R/=U,J/=U;const F=tB("ShiftLeft","ShiftRight")?HK:SV;r=R*F,l=J*F}',
    buildFootTouchInputPatch(),
  );

  // 9. Extended 11-camera controller UV supporting Foot, Car, Bicycle & Helicopter
  js = replaceBetween(
    js,
    'CAMERA_UV',
    'function UV(){',
    'function NV(){',
    buildExtendedCameraSource(),
  );

  // 10. Dynamic GTA 6 + Time-of-Day sky, sun/moon, starfield, and clouds
  js = replaceBetween(
    js,
    'SKY_S5_AND_W5',
    'const ip=wq.SkyShader,S5=',
    'const Wk=',
    buildSkySectionSource(),
  );

  // 11. Crisp high-contrast ground, road, sidewalk, grass, and beach sand shaders
  js = replaceBetween(
    js,
    'SURFACE_SHADERS',
    'function y5(){',
    'function k5(){',
    buildSurfacesSectionSource(),
  );

  // 12. GTA 6 + Time-of-Day lighting rig & Venice Sunset HDRI IBL
  js = replaceBetween(
    js,
    'LIGHTING_F5',
    'const f5=(.056',
    'function Le(',
    buildLightingSectionSource(),
  );

  // 13. High-contrast building facades & sunset glass reflections (existing buildings preserved!)
  js = replaceBetween(
    js,
    'BUILDING_NV',
    'function NV(){',
    'function FV(){',
    buildBuildingShaderSource(),
  );

  // 14. Three.js EffectComposer: Bloom + GTA VI color grading & animated film grain + ACES Filmic
  js = replaceBetween(
    js,
    'POST_OX',
    'function oX(){',
    'const $k=120',
    buildPostProcessingSectionSource(),
  );

  // 15. Custom ShaderMaterial Gerstner wave & Fresnel tropical ocean (Time-of-Day responsive)
  js = replaceBetween(
    js,
    'OCEAN_LX',
    'function LX(){',
    'function YX(){',
    buildOceanSectionSource(),
  );

  // 16. WorldSimulation, WorldStudioUI, MobileLiquidGlassHUD & Root Boot
  js = replaceBetween(
    js,
    'BOOT_VX_BX',
    'function vX(){',
    'lP();sm(',
    `${buildWorldSimulationSource()}\n${buildStudioUISource()}\n${buildMobileHudComponentSource()}\n${buildBootSectionSource()}`,
  );

  return js;
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const srcPath = path.join(ROOT, 'build-source', 'index-BVGkoiR5.orig.js');
  const outPath = path.join(ROOT, 'assets', 'index-BVGkoiR5.js');
  const orig = fs.readFileSync(srcPath, 'utf8');
  const patched = applyGraphicsPatches(orig);
  fs.writeFileSync(outPath, patched, 'utf8');
  console.log(
    `Applied GTA 6 + World Studio patches (${(orig.length / 1024).toFixed(1)} KB -> ${(patched.length / 1024).toFixed(1)} KB)`,
  );
}
