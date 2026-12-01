// GTA 6 / Vice City Leonida sunset atmosphere, sun, lighting, and color grading constants.
// Calibrated in true linear PBR radiance space so ACES Filmic delivers rich contrast with zero white clipping.

export const GTA6_SUN_RAW = [-0.36, 0.148, -0.921];

const sunLen = Math.hypot(...GTA6_SUN_RAW);
export const GTA6_SUN_DIR = GTA6_SUN_RAW.map((v) => +(v / sunLen).toFixed(5));

export const GTA6_CONFIG = {
  // Low golden-hour tropical sun (~8.5 deg elevation) framed over the coastal horizon
  sunRaw: GTA6_SUN_RAW,
  sunDir: GTA6_SUN_DIR,

  // Crisp Leonida atmospheric perspective (deep cobalt-violet shadow haze, rich coral-amber toward sun)
  fogHex: '#b87a92',
  fogAwayRgb: [0.16, 0.20, 0.44],
  fogSunRgb: [0.92, 0.38, 0.22],
  fogDensity: 0.00022,
  fogFalloff: 0.0085,

  // Calibrated high-contrast cinematic lighting rig (warm sunset key vs deep cool sky shadows)
  hdriPath: '/hdri/venice_sunset_1k.hdr',
  hdriAzimuthOffset: 0.28,
  hdriIntensity: 0.85,
  hemiSky: '#5084dc',
  hemiGround: '#2b1829',
  hemiIntensity: 0.58,
  sunColor: '#ff9d52',
  sunIntensity: 2.65,
  rimColor: '#4e82e8',
  rimIntensity: 0.22,

  // Renderer & Three.js EffectComposer (Bloom + GTA VI Color Grading + Film Grain)
  toneMappingExposure: 1.02,
  bloomThreshold: 1.08,
  bloomSmoothing: 0.32,
  bloomIntensity: 0.54,
  bloomRadius: 0.68,
  saturation: 0.18,
  vibrance: 0.24,
  hue: -0.01,
  brightness: 0.004,
  contrast: 0.16,
  filmGrainIntensity: 0.042,
  vignetteOffset: 0.34,
  vignetteDarkness: 0.28,
};

export function vec3Glsl(arr) {
  return `vec3(${arr[0].toFixed(5)}, ${arr[1].toFixed(5)}, ${arr[2].toFixed(5)})`;
}
