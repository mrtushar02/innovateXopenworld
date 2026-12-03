// WebGL2 / Three.js r169 GLSL shader materials faithfully ported from slop-newyork's TSL shaders
// (cars.js, bus.js, helicopter.js, tsl-materials.js).
import * as THREE from './three-bridge.js';

export const cityUniforms = {
  uSunColor: { value: new THREE.Color(0xffca92) },
  uSkyTopColor: { value: new THREE.Color(0x2c568c) },
  uSkyHorizonColor: { value: new THREE.Color(0xebd1b5) },
  uSkySunDir: { value: new THREE.Vector3(-0.36, 0.148, -0.921).normalize() },
  uInteriorGlow: { value: 0.48 },
  uRoadWetness: { value: 0.28 },
  uCanyonBounce: { value: 0.52 },
  uExposure: { value: 1.02 },
  uTime: { value: 0 },
};

const _carPaintCache = new Map();

export function createContactShadowMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    uniforms: {},
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #endif
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec2 p = abs((vUv - vec2(0.5)) * 2.0);
        vec2 q = p - vec2(0.64, 0.70);
        float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
        float chassisAO = smoothstep(0.30, -0.14, d);
        float coreAO = smoothstep(0.76, 0.12, p.x) * smoothstep(0.82, 0.16, p.y);
        float wheelPatch = smoothstep(0.22, 0.0, length((p - vec2(0.68, 0.56)) * vec2(1.4, 1.0)));
        float alpha = clamp(chassisAO * 0.72 + coreAO * 0.18 + wheelPatch * 0.18, 0.0, 0.85);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(0.02, 0.02, 0.03, alpha);
      }
    `,
  });
}

export function createCarPaintMaterial(baseHex = 0x0078e8) {
  if (_carPaintCache.has(baseHex)) return _carPaintCache.get(baseHex);
  const mat = new THREE.MeshStandardMaterial({
    color: baseHex,
    metalness: 0.56,
    roughness: 0.16,
    envMapIntensity: 1.35,
  });
  _carPaintCache.set(baseHex, mat);
  return mat;
}

export function createCarFlareMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uInteriorGlow: cityUniforms.uInteriorGlow,
    },
    vertexShader: `
      attribute vec4 flareCol;
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        vUv = uv;
        vCol = flareCol.rgb;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uInteriorGlow;
      varying vec2 vUv;
      varying vec3 vCol;
      void main() {
        float night = smoothstep(0.35, 1.3, uInteriorGlow);
        float r = length(vUv - 0.5) * 2.0;
        float halo = pow(smoothstep(1.0, 0.0, r), 1.5);
        float core = smoothstep(0.5, 0.0, r);
        vec3 col = vCol * (halo + core * 2.0) * night;
        gl_FragColor = vec4(col, clamp(halo, 0.0, 1.0) * night);
      }
    `,
  });
}

// ============================================================================
// Shared Car Textures (NY Plates, Chrome Badges, NYC Taxi Roof Topper)
// ============================================================================
let _carPlateTexture = null;
let _taxiTopperTexture = null;

export function getCarPlateTexture() {
  if (_carPlateTexture) return _carPlateTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const rows = [
    { bg: '#f0b416', bar: '#14233c', fg: '#14233c', label: '5J22', footer: 'NYC TAXI' },
    { bg: '#f0b416', bar: '#14233c', fg: '#14233c', label: 'T748219C' },
    { bg: '#f2b718', bar: '#14233c', fg: '#14233c', label: 'HXL-2506' },
    { bg: '#e8edf2', bar: '#162b4c', fg: '#162b4c', label: 'JTR-8319' },
    { bg: '#f2b718', bar: '#14233c', fg: '#14233c', label: 'KBM-4728' },
  ];
  rows.forEach(({ bg, bar, fg, label, footer }, row) => {
    const y0 = row * 64;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y0, 128, 64);
    ctx.fillStyle = bar;
    ctx.fillRect(0, y0, 128, 13);
    ctx.fillRect(0, y0 + 56, 128, 8);
    ctx.fillStyle = bg;
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEW YORK', 64, y0 + 7);
    ctx.fillStyle = fg;
    ctx.font = footer ? 'bold 26px monospace' : 'bold 21px monospace';
    ctx.fillText(label, 64, y0 + 34);
    if (footer) {
      ctx.fillStyle = bg;
      ctx.font = 'bold 7px sans-serif';
      ctx.fillText(footer, 64, y0 + 60);
    }
  });
  _carPlateTexture = new THREE.CanvasTexture(canvas);
  _carPlateTexture.colorSpace = THREE.SRGBColorSpace;
  _carPlateTexture.anisotropy = 8;
  return _carPlateTexture;
}

export function getTaxiTopperTexture() {
  if (_taxiTopperTexture) return _taxiTopperTexture;
  const TOPPER_ADS = 4;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128 * (1 + TOPPER_ADS);
  const ctx = canvas.getContext('2d');
  const text = (str, x, y, font, fill, maxWidth = 480) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y, maxWidth);
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['5J22', '7Y48'].forEach((number, i) => {
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(i * 256, 0, 256, 128);
    text(number, i * 256 + 128, 70, 'bold 92px sans-serif', '#15171a', 236);
  });
  const row = (i) => 128 * (1 + i);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, row(0), 512, 128);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, row(0) + 96, 512, 10);
  text('Gotham Cola', 256, row(0) + 52, 'italic bold 64px serif', '#ffffff');
  text('ICE COLD · TASTE THE SKYLINE', 256, row(0) + 114, 'bold 14px sans-serif', '#c8102e');

  ctx.fillStyle = '#0d0d0f';
  ctx.fillRect(0, row(1), 512, 128);
  ctx.fillStyle = '#b8954a';
  ctx.fillRect(10, row(1) + 10, 492, 3);
  ctx.fillRect(10, row(1) + 115, 492, 3);
  text('CHRONO GENÈVE', 256, row(1) + 58, '600 50px serif', '#d9b866');
  text('FIFTH AVENUE FLAGSHIP', 256, row(1) + 96, '500 17px sans-serif', '#b8954a');

  ctx.fillStyle = '#2a0f45';
  ctx.fillRect(0, row(2), 512, 128);
  ctx.fillStyle = '#4a1d72';
  ctx.fillRect(0, row(2) + 84, 512, 44);
  text('THE GILDED HOUR', 256, row(2) + 46, 'bold 54px serif', '#f2c75c');
  text('NOW ON BROADWAY', 256, row(2) + 106, 'bold 24px sans-serif', '#ffffff');

  ctx.fillStyle = '#1f8fd6';
  ctx.fillRect(0, row(3), 512, 128);
  ctx.fillStyle = '#0f5f9a';
  for (let x = 0, k = 0; x < 512; k++) {
    const w = 18 + ((k * 37) % 23);
    const h = 22 + ((k * 53) % 46);
    ctx.fillRect(x, row(3) + 128 - h, w - 3, h);
    x += w;
  }
  text('SKYLINE TOURS', 256, row(3) + 44, 'bold 56px sans-serif', '#ffffff');
  text('SEE THE CITY FROM THE TOP', 256, row(3) + 84, 'bold 20px sans-serif', '#ffe680');

  _taxiTopperTexture = new THREE.CanvasTexture(canvas);
  _taxiTopperTexture.colorSpace = THREE.SRGBColorSpace;
  _taxiTopperTexture.anisotropy = 8;
  return _taxiTopperTexture;
}

const SHARED_ALLOY_GLSL = `
float cov(float d, float w) { return smoothstep(w * 0.5, -w * 0.5, d); }
float band(float d, float h, float w) {
  return clamp((min(d + h, w * 0.5) - max(d - h, -w * 0.5)) / max(w, 1e-5), 0.0, 1.0);
}
float rrectDist(vec2 pt, vec2 hs, float rad) {
  vec2 q = abs(pt) - hs + rad;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - rad;
}
float rrectCov(vec2 pt, vec2 hs, float rad, vec2 fw2) {
  vec2 q = abs(pt) - hs + rad;
  float d = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - rad;
  float w = mix(fw2.y, fw2.x, step(q.y, q.x));
  return cov(d, w);
}
vec3 evalAlloyColor(vec2 wheelVec, float rNorm, float fwRing, float fwSpoke, float isPolice, float isBlackout, float wheelCode) {
  float fadeMed = smoothstep(0.042, 0.012, fwSpoke);
  float wAngle = atan(wheelVec.y, wheelVec.x);
  float inSpokeZone = smoothstep(0.14, 0.18, rNorm) * smoothstep(0.63, 0.59, rNorm);
  float spokeVal = 0.0;
  if (isPolice > 0.5) {
    float steelHoles = smoothstep(0.048, 0.028, abs(rNorm - 0.44)) * smoothstep(0.2, 0.5, cos(wAngle * 10.0));
    spokeVal = 1.0 - steelHoles;
  } else if (abs(wheelCode - 2.0) < 0.25) {
    float fork = mix(0.62, 0.22, smoothstep(0.34, 0.56, rNorm));
    spokeVal = smoothstep(0.26, 0.10, abs(cos(wAngle * 7.0) - fork));
  } else if (abs(wheelCode - 1.0) < 0.25) {
    spokeVal = smoothstep(0.32, 0.62, cos(wAngle * 10.0 + rNorm * 2.2));
  } else {
    float c5 = abs(cos(wAngle * 5.0));
    spokeVal = smoothstep(0.54, 0.68, c5) * (1.0 - smoothstep(0.86, 0.94, c5) * smoothstep(0.24, 0.34, rNorm));
  }
  float spokes = mix(0.55, spokeVal, fadeMed) * inSpokeZone;
  float rimRing = smoothstep(0.59, 0.62, rNorm) * smoothstep(0.695, 0.675, rNorm);
  float centerHub = smoothstep(0.20, 0.16, rNorm);
  float lugHoles = smoothstep(0.145, 0.115, rNorm) * smoothstep(0.08, 0.105, rNorm)
    * smoothstep(0.4, 0.7, cos(wAngle * 5.0)) * smoothstep(0.042, 0.012, max(fwRing, fwSpoke));
  float centerCap = smoothstep(0.075, 0.055, rNorm) * (1.0 - isPolice);
  float alloyMetal = clamp(max(spokes, max(rimRing, centerHub)) - max(lugHoles * 0.85, centerCap * 0.75), 0.0, 1.0);
  float brakeDisc = smoothstep(0.20, 0.24, rNorm) * smoothstep(0.50, 0.46, rNorm) * (1.0 - alloyMetal);
  float brakeCaliper = brakeDisc * smoothstep(0.15, 0.25, wheelVec.x) * smoothstep(0.05, 0.15, wheelVec.y);
  vec3 wheelFinish = mix(
    mix(vec3(0.847, 0.878, 0.910), vec3(0.290, 0.314, 0.345), max(isBlackout, step(abs(wheelCode - 3.0), 0.25))),
    vec3(0.094, 0.106, 0.122),
    isPolice * (1.0 - centerHub)
  );
  vec3 rotorCol = mix(mix(vec3(0.047, 0.059, 0.075), vec3(0.243, 0.267, 0.294), brakeDisc), vec3(0.541, 0.110, 0.125), brakeCaliper);
  return mix(rotorCol, wheelFinish, alloyMetal);
}
vec3 evalTyreColor(float rNorm, float fwRing) {
  float sidewallRib = smoothstep(0.018, 0.004, abs(rNorm - 0.80)) * 0.06 * smoothstep(0.018, 0.005, fwRing);
  float tyreShade = smoothstep(0.88, 0.96, rNorm) * -0.14 + 0.92 + sidewallRib;
  return vec3(0.090, 0.098, 0.110) * tyreShade;
}
`;

const _wheelMatCache = new Map();

export function createCarWheelMaterial({ instanced = false, style = 0, wheelRadius = 0.35 } = {}) {
  const key = `${instanced ? 'inst' : 'fix_' + style}_${wheelRadius}`;
  if (_wheelMatCache.has(key)) return _wheelMatCache.get(key);

  const s = style | 0;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    metalness: 0.2,
    envMapIntensity: 1.35,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInvR = { value: 1 / wheelRadius };
    shader.uniforms.uFixedPolice = { value: (s & 7) === 1 ? 1.0 : 0.0 };
    shader.uniforms.uFixedBlackout = { value: ((s >> 4) & 3) === 2 ? 1.0 : 0.0 };
    shader.uniforms.uFixedWheel = { value: (s >> 6) & 3 };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float partId;
        ${instanced ? 'attribute float wheelStyle;' : ''}
        varying vec3 vWPosLocal;
        varying float vPartId;
        varying vec3 vWheelFlags;
        uniform float uFixedPolice;
        uniform float uFixedBlackout;
        uniform float uFixedWheel;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWPosLocal = position;
        vPartId = partId;
        ${instanced ? `
          float wC = wheelStyle;
          vWheelFlags = vec3(
            step(abs(floor(fract(wC / 8.0) * 8.0 + 0.5) - 1.0), 0.25),
            step(abs(floor(fract(floor(wC / 16.0 + 0.01) * 0.25) * 4.0 + 0.5) - 2.0), 0.25),
            floor(fract(floor(wC / 64.0 + 0.01) * 0.25) * 4.0 + 0.5)
          );
        ` : `
          vWheelFlags = vec3(uFixedPolice, uFixedBlackout, uFixedWheel);
        `}
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uInvR;
        varying vec3 vWPosLocal;
        varying float vPartId;
        varying vec3 vWheelFlags;
        ${SHARED_ALLOY_GLSL}
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float isAlloy = step(abs(vPartId - 3.0), 0.25);
        float isTyre = step(abs(vPartId - 2.0), 0.25);
        vec2 wheelVec = vec2(vWPosLocal.z, vWPosLocal.y);
        float wheelDist = length(wheelVec);
        float rNorm = wheelDist * uInvR;
        vec2 fwZY = max(vec2(fwidth(vWPosLocal.z), fwidth(vWPosLocal.y)), vec2(0.0005));
        vec2 wheelDir = wheelVec / max(wheelDist, 0.0001);
        float fwRing = abs(wheelDir.x) * fwZY.x + abs(wheelDir.y) * fwZY.y;
        float fwSpoke = abs(wheelDir.y) * fwZY.x + abs(wheelDir.x) * fwZY.y;
        vec3 wCol = vec3(0.094, 0.106, 0.122);
        if (isAlloy > 0.5) wCol = evalAlloyColor(wheelVec, rNorm, fwRing, fwSpoke, vWheelFlags.x, vWheelFlags.y, vWheelFlags.z);
        else if (isTyre > 0.5) wCol = evalTyreColor(rNorm, fwRing);
        diffuseColor.rgb = wCol;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float isA_r = step(abs(vPartId - 3.0), 0.25);
        roughnessFactor = mix(0.78, mix(0.22, 0.52, vWheelFlags.x), isA_r);
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        float isA_m = step(abs(vPartId - 3.0), 0.25);
        metalnessFactor = mix(0.04, mix(0.84, 0.22, vWheelFlags.x), isA_m);
      `);
  };
  mat.customProgramCacheKey = () => `slop_wheel_${instanced ? 'i' : 'f'}_${wheelRadius}`;
  _wheelMatCache.set(key, mat);
  return mat;
}

const _lightbarCache = new Map();

export function createLightbarMaterial({ instanced = true } = {}) {
  const key = instanced ? 'inst' : 'player';
  if (_lightbarCache.has(key)) return _lightbarCache.get(key);

  const sirenActive = { value: 1.0 };
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.25,
    envMapIntensity: 1.2,
  });
  mat.userData.sirenActive = sirenActive;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = cityUniforms.uTime;
    shader.uniforms.uSirenActive = sirenActive;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float partId;
        varying vec3 vLbPos;
        varying float vLbPart;
        varying float vLbPhase;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLbPos = position;
        vLbPart = partId;
        #ifdef USE_INSTANCING
          vLbPhase = fract(float(gl_InstanceID) * 0.61803);
        #else
          vLbPhase = 0.15;
        #endif
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime;
        uniform float uSirenActive;
        varying vec3 vLbPos;
        varying float vLbPart;
        varying float vLbPhase;
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float isLens = step(abs(vLbPart - 6.0), 0.25);
        float isRed = smoothstep(-0.045, -0.065, vLbPos.x);
        float isBlue = smoothstep(0.045, 0.065, vLbPos.x);
        float pod = smoothstep(-0.05, 0.35, sin(vLbPos.x * 52.0)) * 0.35 + 0.65;
        vec3 lensCol = mix(mix(vec3(0.863, 0.886, 0.910), vec3(0.557, 0.051, 0.078), isRed), vec3(0.059, 0.235, 0.604), isBlue) * pod;
        diffuseColor.rgb = mix(vec3(0.078, 0.090, 0.102), lensCol, isLens);
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float isLensE = step(abs(vLbPart - 6.0), 0.25);
        float tE = fract(uTime * 1.75 + vLbPhase);
        float strobe = step(0.45, fract(tE * 6.0));
        float redOn = step(tE, 0.5) * strobe;
        float blueOn = step(0.5, tE) * strobe;
        float whiteOn = step(0.75, fract(tE * 3.0)) * strobe;
        float isRedE = smoothstep(-0.045, -0.065, vLbPos.x);
        float isBlueE = smoothstep(0.045, 0.065, vLbPos.x);
        float isWhiteE = 1.0 - max(isRedE, isBlueE);
        float podE = smoothstep(-0.05, 0.35, sin(vLbPos.x * 52.0)) * 0.35 + 0.65;
        float pulseScale = mix(0.28, 1.0, uSirenActive);
        vec3 lbEmit = (vec3(1.0, 0.094, 0.125) * isRedE * redOn * 4.5
          + vec3(0.157, 0.431, 1.0) * isBlueE * blueOn * 5.2
          + vec3(0.957, 0.973, 1.0) * isWhiteE * whiteOn * 2.8) * podE * isLensE * pulseScale;
        totalEmissiveRadiance += lbEmit;
      `);
  };
  mat.customProgramCacheKey = () => `slop_lightbar_${key}`;
  _lightbarCache.set(key, mat);
  return mat;
}

const _carMatCache = new Map();

export function createLoftedCarMaterial(spec, fixedColorHex = null, fixedStyle = 0) {
  const fixed = fixedColorHex !== null;
  const cacheKey = `${spec.name}_${fixed ? `f_${fixedColorHex}_${fixedStyle}` : 'inst'}`;
  if (_carMatCache.has(cacheKey)) return _carMatCache.get(cacheKey);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.3,
    envMapIntensity: 1.35,
  });

  const paintUniform = fixed ? { value: new THREE.Color(fixedColorHex) } : null;
  const stateUniform = fixed ? { value: new THREE.Vector4(0, 0, 0, 0) } : null;
  const styleUniform = fixed ? { value: fixedStyle } : null;
  if (fixed) {
    mat.userData.paintColor = paintUniform;
    mat.userData.carState = stateUniform;
    mat.userData.carStyle = styleUniform;
  }

  const plateTex = getCarPlateTexture();
  const topperTex = getTaxiTopperTexture();
  const cab = spec.cabin;
  const [plateF, plateR] = spec.plates;
  const frontZone = spec.zFront - 0.58;
  const rearZone = spec.zRear + 0.58;
  const sillY = spec.sill[1][1];
  const doorMid = (spec.doors[0] + spec.doors[1]) * 0.5;
  const archR = spec.wheelRadius + spec.archGap;
  const beltCowlY = spec.edge[2] ? spec.edge[2][1] : 0.85;
  const beltDeckY = spec.edge[spec.edge.length - 1][1];
  const isTaxiSpec = !!spec.sign;
  const isVanSpec = !!spec.cargo;
  const isPickupSpec = !!spec.bedCover;
  const hasPrivacy = !!spec.privacyGlass;
  const hasCladding = spec.cladding || 0;
  const hasChromeDefault = spec.chrome ? 1.0 : 0.0;
  const lampFront = spec.front.lamp;
  const lampRear = spec.rear.lamp;
  const topY = cab.roofY[1] ? cab.roofY[1][1] : cab.roofY[0][1];
  const topperY0 = (cab.roofY[Math.floor(cab.roofY.length / 2)][1]) + 0.05;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInteriorGlow = cityUniforms.uInteriorGlow;
    shader.uniforms.uSkyHorizonColor = cityUniforms.uSkyHorizonColor;
    shader.uniforms.uPlateTex = { value: plateTex };
    shader.uniforms.uTopperTex = { value: topperTex };
    if (fixed) {
      shader.uniforms.uPaintColor = paintUniform;
      shader.uniforms.uCarState = stateUniform;
      shader.uniforms.uCarStyle = styleUniform;
    }

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float partId;
        ${fixed ? `
          uniform vec3 uPaintColor;
          uniform vec4 uCarState;
          uniform float uCarStyle;
        ` : `
          attribute vec3 paintColor;
          attribute vec4 carState;
        `}
        varying vec3 vCPos;
        varying vec3 vCNorm;
        varying float vCPart;
        varying vec3 vCPaint;
        varying vec4 vCState;
        varying vec4 vCStyle;
        varying float vCDirt;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCPos = position;
        vCNorm = normal;
        vCPart = partId;
        ${fixed ? `
          vCPaint = uPaintColor;
          vCState = vec4(uCarState.xyz, 0.0);
          float wC = uCarStyle;
          vCDirt = 0.14;
        ` : `
          vCPaint = paintColor;
          vCState = carState;
          float wC = carState.w;
          vCDirt = fract(floor(wC / 256.0 + 0.01) * 0.371 + 0.13);
        `}
        vCStyle = vec4(
          floor(fract(wC / 8.0) * 8.0 + 0.5),
          step(0.5, fract(floor(wC / 8.0 + 0.01) * 0.5)),
          floor(fract(floor(wC / 16.0 + 0.01) * 0.25) * 4.0 + 0.5),
          floor(fract(floor(wC / 64.0 + 0.01) * 0.25) * 4.0 + 0.5)
        );
      `);

    const rearRevUniform = fixed ? 'uniform vec4 uCarState;' : '';
    const revFlag = fixed ? 'uCarState.w' : '0.0';

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uInteriorGlow;
        uniform vec3 uSkyHorizonColor;
        uniform sampler2D uPlateTex;
        uniform sampler2D uTopperTex;
        ${rearRevUniform}
        varying vec3 vCPos;
        varying vec3 vCNorm;
        varying float vCPart;
        varying vec3 vCPaint;
        varying vec4 vCState;
        varying vec4 vCStyle;
        varying float vCDirt;
        ${SHARED_ALLOY_GLSL}

        struct CarSurf {
          vec3 col;
          float rough;
          float metal;
          vec3 emit;
        };
      `)
      .replace('#include <color_fragment>', `
        CarSurf _cs;
        _cs.col = vec3(0.094, 0.106, 0.122);
        _cs.rough = 0.78;
        _cs.metal = 0.04;
        _cs.emit = vec3(0.0);
        {
          vec3 p = vCPos;
          vec3 n = normalize(vCNorm);
          float ax = abs(p.x);
          vec3 fwp = max(fwidth(p), vec3(0.0005));
          float fwX = fwp.x, fwY = fwp.y, fwZ = fwp.z;
          vec2 fwXY = vec2(fwX, fwY), fwXZ = vec2(fwX, fwZ), fwZY = vec2(fwZ, fwY);
          float fadeFineX = smoothstep(0.018, 0.005, max(fwX, fwY));
          float fadeFineZ = smoothstep(0.018, 0.005, fwZ);

          float livery = vCStyle.x;
          float isMetallic = vCStyle.y;
          float trimCode = vCStyle.z;
          float wheelCode = vCStyle.w;
          float isPolice = step(abs(livery - 1.0), 0.25);
          float isBoro = step(abs(livery - 2.0), 0.25);
          float isTLC = step(abs(livery - 3.0), 0.25);
          float isTwoTone = max(step(abs(livery - 4.0), 0.25), step(abs(trimCode - 3.0), 0.25));
          float isBlackout = step(abs(trimCode - 2.0), 0.25);
          float hasChrome = max(${hasChromeDefault.toFixed(1)}, step(abs(trimCode - 1.0), 0.25)) * (1.0 - isBlackout);

          float isBody = step(abs(vCPart - 0.0), 0.25);
          float isWindow = step(abs(vCPart - 1.0), 0.25);
          float isTyre = step(abs(vCPart - 2.0), 0.25);
          float isAlloy = step(abs(vCPart - 3.0), 0.25);
          float isMirror = step(abs(vCPart - 5.0), 0.25);
          float isSign = step(abs(vCPart - 6.0), 0.25);

          vec2 wheelVec = vec2(abs(p.z) - ${spec.wheelZ.toFixed(3)}, p.y - ${spec.wheelRadius.toFixed(3)});
          float wheelDist = length(wheelVec);
          float rNorm = wheelDist / ${spec.wheelRadius.toFixed(3)};
          vec2 wheelDir = wheelVec / max(wheelDist, 0.0001);
          float fwRing = abs(wheelDir.x) * fwZ + abs(wheelDir.y) * fwY;
          float fwSpoke = abs(wheelDir.y) * fwZ + abs(wheelDir.x) * fwY;
          float proxyAlloy = isTyre * cov((rNorm - 0.60) * ${spec.wheelRadius.toFixed(3)}, fwRing) * smoothstep(0.68, 0.82, abs(n.x));
          float isAlloyFace = max(isAlloy, proxyAlloy);
          float isTyreRubber = isTyre - proxyAlloy;

          float ndv = clamp(abs(n.z) * 0.4 + 0.5, 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 3.2);
          float paintLuma = dot(vCPaint, vec3(0.299, 0.587, 0.114));
          float whiteComp = mix(0.98, 0.84, smoothstep(0.60, 0.92, paintLuma));
          vec3 basePaint = vCPaint * whiteComp * mix(1.0, ndv * 0.22 + 0.82, isMetallic);
          float archLip = smoothstep(${(archR + 0.05).toFixed(3)}, ${(archR - 0.005).toFixed(3)}, wheelDist) * smoothstep(0.6, 0.9, ax);
          float ao = (smoothstep(0.22, 0.66, p.y) * 0.2 + 0.8) * (1.0 - archLip * 0.55);
          float isSide = smoothstep(0.45, 0.7, abs(n.x));
          float belt = mix(${beltDeckY.toFixed(3)}, ${beltCowlY.toFixed(3)}, clamp((p.z - ${cab.deck.toFixed(3)}) / ${(cab.cowl - cab.deck).toFixed(3)}, 0.0, 1.0));

          float nightGlow = smoothstep(0.60, 1.15, uInteriorGlow);
          float brake = vCState.x;
          float blink = max(vCState.y * step(0.0, p.x), vCState.z * step(p.x, 0.0));
          float revOn = ${revFlag};

          // NY plate atlas sample
          float plateVariant = ${isTaxiSpec ? '4.0' : 'mix(floor(fract(vCPaint.r * 7.0 + vCPaint.g * 13.0 + vCPaint.b * 17.0) * 3.0), 3.0, isTLC)'};
          float isFrontSide = smoothstep(-0.02, 0.02, n.z);
          float plateSignX = mix(-0.31, 0.31, isFrontSide);
          float plateCenterY = mix(${plateR.toFixed(3)}, ${plateF.toFixed(3)}, isFrontSide);
          vec2 plateUV = vec2(
            clamp(p.x / plateSignX + 0.5, 0.02, 0.98),
            (clamp((p.y - plateCenterY) / 0.115 + 0.5, 0.06, 0.94) + plateVariant) / 5.0
          );
          vec3 plateCol = texture2D(uPlateTex, plateUV).rgb;

          vec3 chromeCol = mix(vec3(0.184, 0.204, 0.227), vec3(0.914, 0.933, 0.953), smoothstep(-0.35, 0.45, n.y)) * 1.05;
          vec3 trimCol = mix(mix(vec3(0.165, 0.180, 0.200), chromeCol, hasChrome), vec3(0.067, 0.075, 0.086), isBlackout);

          if (isBody > 0.5) {
            vec3 bCol = basePaint * ao;
            if (${hasCladding.toFixed(2)} > 0.0) {
              float clad = max(smoothstep(${(hasCladding + 0.01).toFixed(3)}, ${(hasCladding - 0.01).toFixed(3)}, p.y),
                smoothstep(${(archR + 0.068).toFixed(3)}, ${(archR + 0.052).toFixed(3)}, wheelDist));
              bCol = mix(bCol, vec3(0.114, 0.125, 0.141), clad);
            }
            if (${isPickupSpec ? '1.0' : '0.0'} > 0.5) {
              float bedTop = cov(p.z - ${(cab.deck - 0.01).toFixed(3)}, fwZ) * cov(${(spec.zRear + 0.08).toFixed(3)} - p.z, fwZ)
                * smoothstep(0.68, 0.85, n.y) * cov(ax - 0.88, fwX);
              bCol = mix(bCol, vec3(0.086, 0.098, 0.114), bedTop);
            }
            float grime = smoothstep(${(sillY + 0.16).toFixed(3)}, ${(sillY - 0.01).toFixed(3)}, p.y) * 0.20;
            bCol = mix(bCol, vec3(0.176, 0.169, 0.157), grime);

            // Side doors, handles & NYPD / Taxi / Boro liveries
            if (isSide > 0.05) {
              float hasLivery = max(isPolice, max(isBoro, ${isTaxiSpec ? '1.0' : '0.0'}));
              if (hasLivery > 0.5) {
                float along = smoothstep(${(spec.zRear + 0.22).toFixed(3)}, ${(spec.zRear + 0.30).toFixed(3)}, p.z)
                  * smoothstep(${(spec.zFront - 0.28).toFixed(3)}, ${(spec.zFront - 0.36).toFixed(3)}, p.z);
                float stripe = band(p.y - 0.57, 0.072, fwY) * along;
                float pin = band(p.y - 0.675, 0.011, fwY) * along;
                float letterPat = mix(0.35, smoothstep(0.2, 0.55, sin(p.z * 72.0)), fadeFineZ);
                float lettering = letterPat * band(p.y - 0.765, 0.042, fwY) * band(p.z - ${doorMid.toFixed(3)}, 0.24, fwZ);
                float polMask = isPolice * isSide * ao;
                bCol = mix(mix(bCol, vec3(0.106, 0.239, 0.541), max(stripe, lettering) * polMask), vec3(0.420, 0.647, 0.863), pin * polMask);

                float hasTaxiBadge = max(${isTaxiSpec ? '1.0' : '0.0'}, isBoro) * isSide;
                float badge = rrectCov(vec2(p.z - ${doorMid.toFixed(3)}, p.y - 0.66), vec2(0.21, 0.052), 0.012, fwZY) * hasTaxiBadge;
                vec2 eUV = vec2(abs(p.z - ${doorMid.toFixed(3)}) - 0.15, p.y - 0.66);
                float eLen = length(eUV);
                float eW = (abs(eUV.x) * fwZ + abs(eUV.y) * fwY) / max(eLen, 0.0001);
                float emblem = cov(eLen - 0.039, eW);
                float letters = mix(0.4, smoothstep(0.15, 0.55, sin(p.z * 95.0)), fadeFineZ)
                  * band(p.z - ${doorMid.toFixed(3)}, 0.10, fwZ) * band(p.y - 0.66, 0.028, fwY);
                vec3 badgeFg = mix(vec3(1.0, 0.745, 0.078), vec3(0.918, 0.957, 0.902), isBoro) * ao;
                bCol = mix(mix(bCol, vec3(0.071, 0.078, 0.090), badge), badgeFg, max(emblem, letters) * badge);
              }
              float onDoors = isSide * smoothstep(${(sillY + 0.04).toFixed(3)}, ${(sillY + 0.07).toFixed(3)}, p.y) * smoothstep(0.0, -0.015, p.y - belt);
              float seams = 0.0;
              ${spec.doors.map((zd) => `seams = max(seams, band(p.z - ${zd.toFixed(3)}, 0.0035, fwZ));`).join('\n')}
              float hDistZ = 10.0;
              ${spec.handles.map((zh) => `hDistZ = min(hDistZ, abs(p.z - ${zh.toFixed(3)}));`).join('\n')}
              vec2 hUV = vec2(hDistZ, p.y - (belt - 0.092));
              float hBar = rrectCov(hUV, vec2(0.066, 0.0085), 0.005, fwZY) * onDoors;
              bCol *= (1.0 - seams * onDoors * 0.58);
              bCol = mix(bCol, mix(bCol * 1.12, vec3(0.847, 0.875, 0.902), hasChrome * 0.75), hBar);
            }

            // Front fascia: grille, lamps, DRLs, plate
            if (p.z > ${frontZone.toFixed(3)}) {
              float face = smoothstep(0.12, 0.38, n.z) * smoothstep(0.85, 0.6, n.y);
              bCol *= (1.0 - band(p.y - ${spec.front.hood.toFixed(3)}, 0.0035, fwY) * face * 0.5);
              float gHalfW = ${(spec.front.grille.outline[1][0]).toFixed(3)};
              float gBot = ${(spec.front.grille.outline[0][1]).toFixed(3)};
              float gTop = ${(spec.front.grille.outline[spec.front.grille.outline.length - 1][1]).toFixed(3)};
              float gCy = (gBot + gTop) * 0.5;
              float gHy = (gTop - gBot) * 0.5;
              float gMask = rrectCov(vec2(p.x, p.y - gCy), vec2(gHalfW, gHy), ${spec.front.grille.round.toFixed(3)}, fwXY) * face;
              float gFrame = rrectCov(vec2(p.x, p.y - gCy), vec2(gHalfW + 0.02, gHy + 0.02), ${(spec.front.grille.round + 0.01).toFixed(3)}, fwXY) * face;
              float slats = mix(0.68, smoothstep(0.3, 0.6, fract(p.y * 28.0)) * 0.4 + 0.5, fadeFineX);
              bCol = mix(bCol, trimCol, max(gFrame - gMask, 0.0));
              bCol = mix(bCol, vec3(0.055, 0.067, 0.078) * slats, gMask);
              float badge = rrectCov(vec2(p.x, p.y - gCy), vec2(0.042, 0.018), 0.01, fwXY) * gMask;
              bCol = mix(bCol, chromeCol, badge);

              // Headlamps
              float lu0 = ${lampFront.inner[0].toFixed(3)}, lu1 = ${lampFront.outer[0].toFixed(3)};
              float lb0 = ${lampFront.inner[1].toFixed(3)}, lt0 = ${lampFront.inner[2].toFixed(3)};
              float lb1 = ${lampFront.outer[1].toFixed(3)}, lt1 = ${lampFront.outer[2].toFixed(3)};
              float tipU = ax + max(${spec.zFront.toFixed(3)} - p.z, 0.0);
              float tL = clamp((tipU - lu0) / max(lu1 - lu0, 0.01), 0.0, 1.0);
              float lBot = mix(lb0, lb1, tL), lTop = mix(lt0, lt1, tL);
              float lCy = (lBot + lTop) * 0.5, lHy = (lTop - lBot) * 0.5;
              float lCx = (lu0 + lu1) * 0.5, lHx = (lu1 - lu0) * 0.5;
              float lDist = rrectDist(vec2(tipU - lCx, p.y - lCy), vec2(lHx, lHy), ${lampFront.round.toFixed(3)});
              float lHousing = cov(lDist, max(fwX + fwZ, fwY)) * face;
              float lLens = cov(lDist + 0.005, max(fwX + fwZ, fwY)) * lHousing;
              float proj = cov(length(vec2(tipU - mix(lu0, lu1, 0.42), p.y - lCy)) - min(lHy * 0.65, 0.036), fwX + fwY) * lLens;
              float drl = band(p.y - (lTop - 0.01), 0.006, fwY) * lLens;
              float turnF = smoothstep(0.84, 0.90, tL) * lLens;
              vec3 interiorL = mix(vec3(0.36, 0.40, 0.44), vec3(0.78, 0.82, 0.85), smoothstep(lBot, lTop, p.y));
              vec3 lCol = mix(mix(interiorL, vec3(0.93, 0.96, 1.0), proj), vec3(1.0), drl);
              bCol = mix(bCol, vec3(0.071, 0.082, 0.098), lHousing);
              bCol = mix(bCol, mix(lCol, vec3(0.769, 0.471, 0.165), turnF), lLens);

              // Front plate
              float pf = rrectCov(vec2(p.x, p.y - ${plateF.toFixed(3)}), vec2(0.155, 0.057), 0.008, fwXY) * face;
              bCol = mix(bCol, plateCol, pf);

              float beams = proj * (nightGlow * 1.45 + 1.1) + lLens * (nightGlow * 0.04 + 0.01);
              vec3 hEmit = vec3(1.0, 0.973, 0.925) * (beams + drl * 1.2) * (1.0 - drl * blink);
              hEmit += vec3(1.0, 0.596, 0.071) * max(turnF, drl * 0.75) * blink * 2.4;
              _cs.emit = hEmit;
            } else if (p.z < ${rearZone.toFixed(3)}) {
              float back = smoothstep(0.12, 0.38, -n.z) * smoothstep(0.85, 0.6, n.y);
              float ru0 = ${lampRear.inner[0].toFixed(3)}, ru1 = ${lampRear.outer[0].toFixed(3)};
              float rb0 = ${lampRear.inner[1].toFixed(3)}, rt0 = ${lampRear.inner[2].toFixed(3)};
              float rb1 = ${lampRear.outer[1].toFixed(3)}, rt1 = ${lampRear.outer[2].toFixed(3)};
              float tipU = ax + max(p.z - ${spec.zRear.toFixed(3)}, 0.0);
              float tR = clamp((tipU - ru0) / max(ru1 - ru0, 0.01), 0.0, 1.0);
              float rBot = mix(rb0, rb1, tR), rTop = mix(rt0, rt1, tR);
              float rCy = (rBot + rTop) * 0.5, rHy = (rTop - rBot) * 0.5;
              float rCx = (ru0 + ru1) * 0.5, rHx = (ru1 - ru0) * 0.5;
              float rDist = rrectDist(vec2(tipU - rCx, p.y - rCy), vec2(rHx, rHy), ${lampRear.round.toFixed(3)});
              float tHousing = cov(rDist, max(fwX + fwZ, fwY)) * back;
              float tLens = cov(rDist + 0.004, max(fwX + fwZ, fwY)) * tHousing;
              float revM = smoothstep(0.15, 0.12, tR) * tLens;
              float turnM = smoothstep(0.12, 0.15, tR) * smoothstep(0.38, 0.35, tR) * step(p.y, rCy) * tLens;
              vec3 ruby = vec3(0.690, 0.110, 0.153);
              vec3 tailCol = mix(mix(ruby, vec3(0.843, 0.439, 0.086), turnM), vec3(0.886, 0.914, 0.937), revM);
              bCol = mix(bCol, vec3(0.102, 0.039, 0.055), tHousing);
              bCol = mix(bCol, tailCol, tLens);

              float pr = rrectCov(vec2(p.x, p.y - ${plateR.toFixed(3)}), vec2(0.155, 0.057), 0.008, fwXY) * back;
              bCol = mix(bCol, plateCol, pr);

              float redArea = tLens * (1.0 - max(revM, turnM));
              vec3 tEmit = vec3(1.0, 0.047, 0.086) * redArea * (brake * 2.5 + nightGlow * 0.65 + 0.24);
              tEmit += vec3(1.0, 0.596, 0.071) * turnM * blink * 2.4;
              tEmit += vec3(0.941, 0.965, 1.0) * revM * revOn * 1.8;
              _cs.emit = tEmit;
            }

            float under = smoothstep(-0.25, -0.55, n.y);
            _cs.col = mix(bCol, vec3(0.047, 0.055, 0.067), under);
            float lowMatte = smoothstep(${(sillY + 0.10).toFixed(3)}, ${(sillY - 0.01).toFixed(3)}, p.y) * 0.16;
            _cs.rough = mix(0.11, 0.16, isMetallic) + lowMatte;
            _cs.metal = mix(0.32, 0.42, isMetallic) + fresnel * 0.14;
          } else if (isWindow > 0.5) {
            // Side & front/rear window glass + dark rubber seal + roof paint
            float sideZ = step(${(cab.glassEnd ?? cab.deck + 0.04).toFixed(3)}, p.z) * step(p.z, ${(cab.cowl - 0.04).toFixed(3)});
            float sideY = step(belt + 0.025, p.y) * step(p.y, ${(topY - 0.08).toFixed(3)});
            float sideG = sideZ * sideY * smoothstep(0.42, 0.65, abs(n.x));
            ${cab.pillars.map((zp) => `sideG *= step(0.038, abs(p.z - ${zp.toFixed(3)}));`).join('\n')}
            float frontG = step(${(cab.roofFront + 0.05).toFixed(3)}, p.z) * step(p.z, ${(cab.cowl - 0.05).toFixed(3)}) * step(ax, ${(cab.rail[0] - 0.05).toFixed(3)}) * smoothstep(0.15, 0.4, n.z);
            float rearG = ${isVanSpec ? '0.0' : `step(${(cab.deck + 0.05).toFixed(3)}, p.z) * step(p.z, ${(cab.roofRear - 0.05).toFixed(3)}) * step(ax, ${(cab.rail[1] - 0.05).toFixed(3)}) * smoothstep(0.15, 0.4, -n.z)`};
            float glass = max(max(sideG, frontG), rearG);
            float chmsl = rrectCov(vec2(p.x, p.z - ${(cab.roofRear - 0.075).toFixed(3)}), vec2(0.16, 0.011), 0.005, fwXZ) * rearG * smoothstep(-0.05, -0.2, n.z);
            vec3 roofPaint = mix(basePaint * ao, vec3(0.067, 0.078, 0.094), isTwoTone);
            vec3 tint = ${hasPrivacy ? `mix(vec3(0.14, 0.18, 0.20), vec3(0.05, 0.06, 0.07), step(p.z, ${cab.pillars[0].toFixed(3)}))` : 'vec3(0.10, 0.14, 0.16)'};
            vec3 glassCol = mix(tint, uSkyHorizonColor * 0.42, fresnel * 0.65);
            vec3 wCol = mix(roofPaint, glassCol, glass);
            wCol = mix(wCol, vec3(0.416, 0.039, 0.055), chmsl);
            _cs.col = wCol;
            _cs.rough = mix(mix(0.11, 0.16, isMetallic), 0.08, glass);
            _cs.metal = mix(mix(0.32, 0.42, isMetallic), 0.32 + fresnel * 0.18, glass);
            _cs.emit = vec3(1.0, 0.047, 0.086) * chmsl * brake * 2.3;
          } else if (isAlloyFace > 0.5) {
            _cs.col = evalAlloyColor(wheelVec, rNorm, fwRing, fwSpoke, isPolice, isBlackout, wheelCode);
            _cs.rough = mix(0.22, 0.52, isPolice);
            _cs.metal = mix(0.84, 0.22, isPolice);
          } else if (isTyreRubber > 0.5) {
            _cs.col = evalTyreColor(rNorm, fwRing);
            _cs.rough = 0.78;
            _cs.metal = 0.04;
          } else if (isMirror > 0.5) {
            float mGlass = smoothstep(0.45, 0.65, -n.z);
            vec3 mPaint = mix(basePaint, vec3(0.071, 0.082, 0.098), max(isTwoTone, isBlackout));
            _cs.col = mix(mPaint, vec3(0.533, 0.588, 0.635), mGlass);
            _cs.rough = 0.12;
            _cs.metal = mix(0.35, 0.65, mGlass);
          } else if (isSign > 0.5) {
            ${isTaxiSpec ? `
              float tz = ${(cab.roofFront * 0.55 + cab.roofRear * 0.45).toFixed(3)};
              float y0 = ${topperY0.toFixed(3)};
              float rel = p.z - tz;
              float sideM = smoothstep(0.6, 0.85, abs(n.x));
              float endM = smoothstep(0.6, 0.85, abs(n.z));
              float halfLen = 0.48, v0 = y0 + 0.04, v1 = y0 + 0.28;
              float su = 0.5 - (step(0.0, n.x) * 2.0 - 1.0) * rel / (2.0 * halfLen);
              float sv = (p.y - v0) / (v1 - v0);
              float ew = 0.15, eh = 0.075, ec = y0 + 0.198;
              float eu = 0.5 + (step(0.0, n.z) * 2.0 - 1.0) * p.x / ew;
              float ev = (p.y - ec) / eh + 0.5;
              float ad = ${fixed ? '2.0' : 'floor(fract(floor(vCState.w / 256.0 + 0.01) * 0.618034) * 4.0)'};
              vec2 sideUV = vec2(clamp(su, 0.01, 0.99), (3.0 - ad + clamp(sv, 0.02, 0.98)) / 5.0);
              vec2 endUV = vec2((clamp(eu, 0.02, 0.98) + ${fixed ? '1.0' : '0.0'}) * 0.5, (clamp(ev, 0.03, 0.97) + 4.0) / 5.0);
              float inSide = cov(abs(rel) - halfLen, fwZ) * cov(v0 - p.y, fwY) * cov(p.y - v1, fwY) * sideM;
              float inEnd = cov(abs(p.x) - ew * 0.5, fwX) * cov(abs(p.y - ec) - eh * 0.5, fwY) * endM;
              float panel = max(inSide, inEnd);
              vec3 tCol = texture2D(uTopperTex, mix(endUV, sideUV, step(endM, sideM))).rgb;
              vec3 shell = mix(vec3(0.725, 0.741, 0.761), vec3(0.933, 0.941, 0.949), smoothstep(y0, y0 + 0.12, p.y));
              _cs.col = mix(shell, tCol, panel);
              _cs.rough = mix(0.35, 0.18, panel);
              _cs.emit = tCol * (panel * (nightGlow * 0.9 + 0.35) + inEnd * 0.7);
            ` : `
              _cs.col = vec3(0.933, 0.941, 0.949);
              _cs.rough = 0.35;
            `}
          }
        }
        diffuseColor.rgb = _cs.col;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = _cs.rough;
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = _cs.metal;
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += _cs.emit;
      `);
  };
  mat.customProgramCacheKey = () => `slop_car_${spec.name}_${fixed ? 'f' : 'i'}`;
  _carMatCache.set(cacheKey, mat);
  return mat;
}

// ============================================================================
// NYC MTA Bus Materials (Blue/Gold, Select Bus Service Cyan, Legacy White/Blue)
// ============================================================================
let _busMat = null;
let _busWheelMat = null;

export function createBusWheelMaterial() {
  if (_busWheelMat) return _busWheelMat;
  _busWheelMat = createCarWheelMaterial({ instanced: false, style: 0, wheelRadius: 0.5 });
  return _busWheelMat;
}

export function createLoftedBusMaterial() {
  if (_busMat) return _busMat;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.2,
    envMapIntensity: 1.3,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInteriorGlow = cityUniforms.uInteriorGlow;
    shader.uniforms.uSkyHorizonColor = cityUniforms.uSkyHorizonColor;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float partId;
        attribute vec4 carState;
        varying vec3 vBPos;
        varying vec3 vBNorm;
        varying float vBPart;
        varying vec4 vBState;
        varying vec2 vBVar;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBPos = position;
        vBNorm = normal;
        vBPart = partId;
        vBState = carState;
        #ifdef USE_INSTANCING
          float rawIdx = mix(float(gl_InstanceID), max(0.0, carState.w - 1.0), step(0.5, carState.w));
        #else
          float rawIdx = max(0.0, carState.w - 1.0);
        #endif
        float slot4 = fract(rawIdx * 0.25) * 4.0;
        vBVar = vec2(step(0.5, slot4) * step(slot4, 1.5), step(2.5, slot4));
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uInteriorGlow;
        uniform vec3 uSkyHorizonColor;
        varying vec3 vBPos;
        varying vec3 vBNorm;
        varying float vBPart;
        varying vec4 vBState;
        varying vec2 vBVar;
        ${SHARED_ALLOY_GLSL}
        struct BusSurf { vec3 col; float rough; float metal; vec3 emit; };
      `)
      .replace('#include <color_fragment>', `
        BusSurf _bs;
        _bs.col = vec3(0.075, 0.09, 0.11);
        _bs.rough = 0.55;
        _bs.metal = 0.08;
        _bs.emit = vec3(0.0);
        {
          vec3 p = vBPos;
          vec3 n = normalize(vBNorm);
          float ax = abs(p.x);
          float az = abs(p.z);
          vec3 fwp = max(fwidth(p), vec3(0.0005));
          float fwX = fwp.x, fwY = fwp.y, fwZ = fwp.z;
          vec2 fwXY = vec2(fwX, fwY), fwZY = vec2(fwZ, fwY);

          float isBody = step(abs(vBPart - 0.0), 0.25);
          float isPod = step(abs(vBPart - 2.0), 0.25);
          float isFairing = step(abs(vBPart - 3.0), 0.25);
          float isSkin = max(isBody, isFairing);

          if (isSkin > 0.5) {
            float isSBS = vBVar.x;
            float isLegacy = vBVar.y;
            float front = smoothstep(0.15, 0.42, n.z) * smoothstep(4.92, 5.0, p.z) * isBody;
            float rear = smoothstep(0.15, 0.42, -n.z) * smoothstep(-5.24, -5.32, p.z) * isBody;
            float side = smoothstep(0.45, 0.72, abs(n.x)) * isSkin;
            float curb = step(p.x, 0.0);

            float frontMask = rrectCov(vec2(p.x, p.y - 1.97), vec2(1.22, 0.80), 0.15, fwXY) * front;
            float frontGlass = rrectCov(vec2(p.x, p.y - 1.80), vec2(1.15, 0.56), 0.02, fwXY) * frontMask * (1.0 - band(p.x, 0.015, fwX));
            float sideBand = rrectCov(vec2(p.z + 0.78, p.y - 1.82), vec2(4.92, 0.60), 0.065, fwZY) * side;
            float mullion = 1.0 - band(fract(p.z * 0.76 + 0.18) - 0.5, 0.038, fwZ / 0.76);
            float dzDoor = min(abs(p.z - 4.89), abs(p.z + 1.54));
            float doorFrame = rrectCov(vec2(dzDoor, p.y - 1.42), vec2(0.525, 1.02), 0.02, fwZY) * side * curb;
            float doorGlass = rrectCov(vec2(abs(dzDoor - 0.25), p.y - 1.48), vec2(0.19, 0.86), 0.01, fwZY) * side * curb;
            float glass = clamp(max(frontGlass, max(sideBand * mullion * (1.0 - doorFrame), doorGlass)), 0.0, 1.0);
            float seal = clamp(max(frontMask, doorFrame) * (1.0 - glass), 0.0, 1.0);

            vec3 mtaRoyal = vec3(0.086, 0.208, 0.541);
            vec3 mtaSky = vec3(0.102, 0.533, 0.878);
            vec3 sbsCyan = vec3(0.122, 0.722, 0.816);
            vec3 mtaGold = vec3(0.941, 0.698, 0.102);
            vec3 mtaWhite = vec3(0.929, 0.945, 0.965);
            vec3 modern = mix(mtaRoyal, sbsCyan, isSBS * step(p.y, 1.2) * max(side, front));
            modern = mix(modern, mix(mtaSky, sbsCyan, isSBS), smoothstep(0.65, 0.85, p.z) * step(p.y, 2.8) * step(2.42, p.y) * side);
            modern = mix(modern, mtaGold, band(p.y - (p.z + 0.9) * 0.28 - 0.8, 0.11, fwY) * step(0.38, p.y) * step(p.y, 1.22) * side);
            modern = mix(modern, vec3(0.918, 0.659, 0.094), rear);
            vec3 legacy = mix(mix(mtaWhite, vec3(0.0, 0.333, 0.702), band(p.y - 1.04, 0.145, fwY)), vec3(0.0, 0.643, 0.894), band(p.y - 0.8325, 0.0125, fwY));
            vec3 liv = mix(mix(modern, legacy, isLegacy), vec3(0.094, 0.110, 0.133), step(p.y, 0.415));

            vec3 glassCol = mix(vec3(0.08, 0.11, 0.13), uSkyHorizonColor * 0.38, 0.35);
            vec3 bodyCol = mix(mix(liv, vec3(0.071, 0.086, 0.106), seal), glassCol, glass);

            // Lamps
            float nightG = smoothstep(0.60, 1.15, uInteriorGlow);
            float headLamp = cov(length(vec2(abs(ax - 0.91) - 0.07, p.y - 0.76)) - 0.045, fwX + fwY) * front;
            float turnF = rrectCov(vec2(ax - 1.05, p.y - 0.62), vec2(0.075, 0.022), 0.006, fwXY) * front;
            float inRearStack = smoothstep(0.59, 0.61, p.y) * smoothstep(1.41, 1.39, p.y) * rear;
            float dRearLamp = length(vec2(ax - 1.03, fract((p.y - 0.6) * 5.0) * 0.2 - 0.1));
            float rearLens = cov(dRearLamp - 0.049, fwX + fwY) * inRearStack;
            float turnR = rearLens * step(1.2, p.y);
            float tailR = rearLens * step(0.8, p.y) * step(p.y, 1.2);
            float revR = rearLens * step(p.y, 0.8);
            float blink = max(vBState.y * step(0.0, p.x), vBState.z * step(p.x, 0.0));

            bodyCol = mix(bodyCol, vec3(0.95, 0.97, 1.0), headLamp);
            bodyCol = mix(bodyCol, vec3(0.85, 0.10, 0.12), tailR);
            bodyCol = mix(bodyCol, vec3(0.94, 0.56, 0.08), max(turnF, turnR));
            bodyCol = mix(bodyCol, vec3(0.90, 0.93, 0.96), revR);

            _bs.col = bodyCol;
            _bs.rough = mix(0.24, 0.08, glass);
            _bs.metal = mix(0.22, 0.36, glass);
            _bs.emit = vec3(1.0, 0.97, 0.92) * headLamp * (nightG * 1.3 + 0.9)
              + vec3(1.0, 0.05, 0.08) * tailR * (vBState.x * 2.2 + nightG * 0.5 + 0.22)
              + vec3(1.0, 0.60, 0.07) * max(turnF, turnR) * blink * 2.4;
          } else if (isPod > 0.5) {
            _bs.col = vec3(0.85, 0.87, 0.89);
            _bs.rough = 0.42;
            _bs.metal = 0.18;
          } else {
            _bs.col = vec3(0.08, 0.09, 0.11);
            _bs.rough = 0.62;
            _bs.metal = 0.08;
          }
        }
        diffuseColor.rgb = _bs.col;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = _bs.rough;
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = _bs.metal;
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += _bs.emit;
      `);
  };
  mat.customProgramCacheKey = () => 'slop_bus_v1';
  _busMat = mat;
  return mat;
}

// ============================================================================
// Helicopter Lofted Fuselage + Motion-Blurred Rotor Disc Materials
// ============================================================================
let _heliMat = null;

export function createLoftedHelicopterMaterial() {
  if (_heliMat) return _heliMat;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.35,
    envMapIntensity: 1.35,
  });

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float partId;
        varying vec3 vHPos;
        varying vec3 vHNorm;
        varying float vHPart;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vHPos = position;
        vHNorm = normal;
        vHPart = partId;
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vHPos;
        varying vec3 vHNorm;
        varying float vHPart;
        ${SHARED_ALLOY_GLSL}
        struct HeliSurf { vec3 col; float rough; float metal; };
      `)
      .replace('#include <color_fragment>', `
        HeliSurf _hs;
        {
          vec3 p = vHPos;
          vec3 n = normalize(vHNorm);
          vec3 fwp = max(fwidth(p), vec3(0.0005));
          float isCowling = step(abs(vHPart - 1.0), 0.25);
          float isFin = step(abs(vHPart - 2.0), 0.25);
          float isSkid = step(abs(vHPart - 3.0), 0.25);
          float isRotor = step(abs(vHPart - 4.0), 0.25);
          float isExhaust = step(abs(vHPart - 5.0), 0.25);
          float isFuselage = step(abs(vHPart - 0.0), 0.25);

          float frontWin = rrectCov(vec2(p.z - 1.74, p.y - 1.42), vec2(0.76, 0.42), 0.14, vec2(fwp.z, fwp.y)) * step(0.65, p.z);
          float centerPost = smoothstep(0.022, 0.036, abs(p.x));
          float aPillar = smoothstep(0.028, 0.044, abs(p.z - 1.06));
          float bPillar = smoothstep(0.026, 0.042, abs(p.z - 0.08));
          float chinWin = rrectCov(vec2(abs(p.x) - 0.28, p.y - 0.84), vec2(0.19, 0.11), 0.04, vec2(fwp.x, fwp.y))
            * smoothstep(1.95, 2.15, p.z) * smoothstep(2.68, 2.52, p.z);
          float sideWin = rrectCov(vec2(p.z - 0.12, p.y - 1.38), vec2(0.88, 0.34), 0.10, vec2(fwp.z, fwp.y)) * step(0.45, abs(n.x));
          float skylight = rrectCov(vec2(abs(p.x) - 0.32, p.z - 1.25), vec2(0.20, 0.38), 0.06, vec2(fwp.x, fwp.z)) * step(1.72, p.y);
          float rawWin = max(max(frontWin * centerPost, sideWin), max(chinWin, skylight)) * aPillar * bPillar * isFuselage;

          float navyCurveY = 1.00 - p.z * 0.085;
          float edgeW = max(fwp.y, 0.008);
          float isLowerNavy = smoothstep(navyCurveY + edgeW, navyCurveY - edgeW, p.y);
          float isGold = smoothstep(0.055, 0.038, abs(p.y - (navyCurveY + 0.065)));
          float isRed = smoothstep(0.022, 0.012, abs(p.y - (navyCurveY + 0.145)));

          vec3 whiteP = vec3(0.957, 0.969, 0.984);
          vec3 navyP = vec3(0.075, 0.173, 0.345);
          vec3 goldP = vec3(1.0, 0.745, 0.157);
          vec3 redP = vec3(0.847, 0.133, 0.169);

          vec3 liv = mix(mix(mix(whiteP, navyP, isLowerNavy), goldP, isGold), redP, isRed);
          vec3 glassCol = mix(vec3(0.063, 0.133, 0.204), vec3(0.118, 0.235, 0.345), clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
          vec3 fusCol = mix(liv, glassCol, rawWin);

          float intake = rrectCov(vec2(p.z + 0.45, p.y - 2.18), vec2(0.52, 0.13), 0.04, vec2(fwp.z, fwp.y)) * step(0.35, abs(n.x));
          float louver = step(0.45, fract(p.y * 55.0)) * 0.4 + 0.35;
          vec3 cowlCol = mix(mix(whiteP, goldP, smoothstep(2.02, 1.97, p.y)), vec3(0.094, 0.110, 0.133) * louver, intake);

          float finGold = smoothstep(2.42, 2.45, p.y) * smoothstep(2.62, 2.59, p.y);
          vec3 finCol = mix(navyP, goldP, finGold);
          vec3 skidCol = vec3(0.133, 0.153, 0.180);
          vec3 rotorCol = vec3(0.118, 0.137, 0.165);
          vec3 exhCol = mix(vec3(0.282, 0.310, 0.345), vec3(0.063, 0.075, 0.094), step(0.65, -n.z));

          _hs.col = fusCol;
          _hs.col = mix(_hs.col, cowlCol, isCowling);
          _hs.col = mix(_hs.col, finCol, isFin);
          _hs.col = mix(_hs.col, skidCol, isSkid);
          _hs.col = mix(_hs.col, rotorCol, isRotor);
          _hs.col = mix(_hs.col, exhCol, isExhaust);
          _hs.rough = mix(mix(0.20, 0.05, rawWin), 0.55, max(isSkid, isRotor));
          _hs.metal = mix(mix(0.35, 0.88, rawWin), 0.82, isExhaust);
        }
        diffuseColor.rgb = _hs.col;
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = _hs.rough;
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = _hs.metal;
      `);
  };
  mat.customProgramCacheKey = () => 'slop_heli_v1';
  _heliMat = mat;
  return mat;
}

export function createRotorDiscMaterial(spec) {
  const sweep = { value: 0.25 };
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uSweep: sweep,
      uBlades: { value: spec.blades },
      uInner: { value: spec.inner },
      uTip: { value: spec.tip },
      uGripTo: { value: spec.gripTo },
      uGripChord: { value: spec.gripChord },
      uChord: { value: spec.chord },
      uTipPaint: { value: spec.tipPaint },
    },
    vertexShader: `
      varying vec3 vLPos;
      void main() {
        vLPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uSweep;
      uniform float uBlades;
      uniform float uTip;
      uniform float uGripTo;
      uniform float uGripChord;
      uniform float uChord;
      uniform float uTipPaint;
      varying vec3 vLPos;
      void main() {
        float r = length(vLPos.xz);
        float angle = atan(-vLPos.z, vLPos.x);
        float period = 6.2831853 / uBlades;
        float chord = r < uGripTo ? uGripChord : uChord;
        float halfA = min((chord / max(r, 0.05)) * 0.5, period * 0.5);
        float exposure = max(uSweep, 0.001);
        float x0 = angle;
        float x1 = angle + exposure;
        float t0 = floor(x0 / period + 0.5);
        float c0 = t0 * (halfA * 2.0) + clamp(x0 - t0 * period, -halfA, halfA);
        float t1 = floor(x1 / period + 0.5);
        float c1 = t1 * (halfA * 2.0) + clamp(x1 - t1 * period, -halfA, halfA);
        float covA = clamp((c1 - c0) / exposure, 0.0, 1.0);
        float tipEdge = max(fwidth(r), 0.005);
        float alpha = covA * (1.0 - smoothstep(uTip - tipEdge, uTip + tipEdge, r));
        if (alpha < 0.01) discard;
        vec3 col = mix(vec3(0.118, 0.137, 0.165), vec3(1.0, 0.745, 0.157), smoothstep(uTipPaint, uTipPaint + 0.07, r));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  return { material: mat, sweep };
}

export function createTreeMaterial(leafAtlas) {
  const mat = new THREE.MeshStandardMaterial({
    map: leafAtlas,
    side: THREE.DoubleSide,
    alphaTest: 0.45,
    metalness: 0.0,
    roughness: 0.8,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = cityUniforms.uTime;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aTree;
        attribute vec4 aTreeData;
        uniform float uTime;
        varying vec4 vTree;
        varying vec4 vTreeData;
        varying vec2 vTreeUv;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vTree = aTree;
        vTreeData = aTreeData;
        vTreeUv = uv;
        float tIsLeaf = aTree.x;
        float tRnd = fract(aTreeData.w);
        float tPhase = tRnd * 6.2832;
        vec2 windDir = normalize(vec2(0.86, 0.51));
        vec3 instPos = transformed;
        #ifdef USE_INSTANCING
          vec4 wp = instanceMatrix * vec4(transformed, 1.0);
          instPos = wp.xyz;
        #endif
        float gust = sin(uTime * 0.5 - dot(instPos.xz, windDir) * 0.045) * 0.5 + 0.5;
        float strength = gust * gust * 0.7 + 0.3;
        float h = clamp(position.y / 11.0, 0.0, 1.5);
        float bend = h * h;
        float lean = (sin(uTime * 0.85 + tPhase) * 0.45 + 0.55) * strength * 0.18;
        float rock = sin(uTime * 0.67 + tPhase * 1.7) * 0.055 * strength;
        vec3 sway = vec3(windDir.x * lean - windDir.y * rock, 0.0, windDir.y * lean + windDir.x * rock) * bend;
        float bob = sin(uTime * 2.1 + position.x * 0.9 + position.z * 0.7 + tPhase) * 0.045 * aTree.z * strength;
        float flutter = sin(uTime * 8.0 + aTree.w * 37.0 + position.y * 2.0) * 0.028 * tIsLeaf * aTree.z * (strength + 0.25);
        transformed += sway + vec3(0.0, bob, 0.0) + objectNormal * flutter;
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vTree;
        varying vec4 vTreeData;
        varying vec2 vTreeUv;
        float treeNoise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
          float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
          float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }
      `)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 leaf = texture2D( map, vMapUv );
        float isLeafF = vTree.x;
        float crownAO = vTree.y;
        float rndF = fract(vTreeData.w);
        float speciesF = floor(vTreeData.w + 0.01);
        float alphaOut = mix(float(gl_FrontFacing), leaf.a, isLeafF);
        if (alphaOut < 0.45) discard;
        vec3 tint = vTreeData.xyz;
        vec3 base = tint * (leaf.r * 1.4);
        float warm = smoothstep(0.62, 1.0, leaf.g) * 0.55;
        float cool = smoothstep(0.38, 0.0, leaf.g) * 0.45;
        vec3 leafCol = mix(mix(base, base * vec3(1.25, 1.08, 0.5), warm), base * vec3(0.8, 0.92, 1.05), cool);
        vec3 foliage = mix(leafCol, vec3(0.290, 0.231, 0.173), leaf.b) * (crownAO * 0.45 + 0.55);
        float n1 = treeNoise2(vec2(vTreeUv.x * 5.0, vTreeUv.y * 1.1) + rndF * 17.0);
        float n2 = treeNoise2(vTreeUv * vec2(3.2, 1.9) + rndF * 31.0);
        float ridge = 1.0 - abs((n1 - 0.5) * 2.0);
        vec3 furrowed = mix(vec3(0.180, 0.149, 0.122), vec3(0.361, 0.314, 0.263), smoothstep(0.35, 0.9, ridge));
        vec3 planeBark = mix(mix(vec3(0.392, 0.369, 0.294), vec3(0.580, 0.549, 0.451), smoothstep(0.56, 0.66, n2)), vec3(0.290, 0.247, 0.192), smoothstep(0.3, 0.22, n2));
        vec3 bark = mix(furrowed, planeBark, step(speciesF, 0.5)) * (crownAO * 0.4 + 0.6);
        diffuseColor.rgb = mix(bark, foliage, isLeafF);
        diffuseColor.a = 1.0;
      #endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.93, 0.66, vTree.x);
      `);
  };
  mat.customProgramCacheKey = () => 'slop_tree_v1';
  return mat;
}
