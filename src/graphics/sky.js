// Dynamic GTA VI + Time-of-Day sky dome:
// Supports live smooth transitions between Golden Hour (GTA VI Sunset), Midday Sun,
// Blue Hour (Neon Dusk), and Midnight Vice (twinkling procedural starfield + glowing moon).

export const GTA6_SKY_COMMON_GLSL = `
uniform float uTime;
uniform float uExposure;
uniform float uNightAmt;
uniform float uDayAmt;
uniform vec3 uSkyZenith;
uniform vec3 uSkyUpper;
uniform vec3 uSkyMid;
uniform vec3 uSkyCoral;
uniform vec3 uSkyHorizHot;
uniform vec3 uSkyHorizCool;
uniform vec3 uCloudBright;
uniform vec3 uCloudMid;
uniform vec3 uCloudShadow;
\${CY}

float h21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float h31(vec3 p) {
  p = fract(p * vec3(443.897, 441.423, 437.195));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
    mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 6; i++) {
    v += a * vnoise(p);
    p = r * p * 2.03 + vec2(7.3, 13.7);
    a *= 0.5;
  }
  return v;
}

float cumulusDensity(vec2 p) {
  vec2 wind = vec2(uTime * 0.005, uTime * 0.002);
  vec2 q = p * 0.50 + wind;
  vec2 warp = vec2(fbm(q + vec2(1.7, 9.2)), fbm(q + vec2(8.3, 2.8)));
  float base = fbm(q + warp * 0.44);
  float detail = fbm(q * 2.4 - wind * 1.4);
  float c = smoothstep(0.45, 0.76, base * 0.80 + detail * 0.26);
  return clamp(c, 0.0, 1.0);
}

float cirrusDensity(vec2 p) {
  vec2 wind = vec2(uTime * 0.0028, -uTime * 0.0014);
  vec2 q = vec2(p.x * 0.20, p.y * 1.12) + wind + vec2(14.0, 5.0);
  float s = fbm(q + vec2(0.0, fbm(q * 1.8) * 0.35));
  return smoothstep(0.54, 0.82, s);
}

vec3 starField(vec3 dir) {
  if (uNightAmt < 0.04 || dir.y < 0.02) return vec3(0.0);
  vec3 grid = floor(dir * 260.0);
  vec3 cell = fract(dir * 260.0) - 0.5;
  float rnd = h31(grid);
  if (rnd < 0.986) return vec3(0.0);
  float d = length(cell);
  float core = smoothstep(0.28, 0.04, d);
  float twinkle = 0.65 + 0.35 * sin(uTime * (2.0 + rnd * 5.0) + rnd * 91.0);
  vec3 tint = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.78), fract(rnd * 37.3));
  float horizonMask = smoothstep(0.04, 0.28, dir.y);
  return tint * core * twinkle * horizonMask * uNightAmt * 1.85;
}

vec3 gta6SkyGradient(vec3 dir, vec3 sunDir) {
  float y = clamp(dir.y, 0.0, 1.0);
  float sunAlign = max(dot(dir, sunDir), 0.0);
  vec2 hDir = normalize(dir.xz + vec2(1e-5));
  vec2 hSun = normalize(sunDir.xz + vec2(1e-5));
  float azim = max(dot(hDir, hSun), 0.0);

  vec3 horizonCol = mix(uSkyHorizCool, uSkyHorizHot, pow(azim, 1.45) * 0.86 + 0.14);
  vec3 lowerSky   = mix(horizonCol, uSkyCoral, smoothstep(0.012, 0.125, y));
  vec3 midSky     = mix(lowerSky, uSkyMid, smoothstep(0.10, 0.27, y));
  vec3 highSky    = mix(midSky, uSkyUpper, smoothstep(0.24, 0.48, y));
  vec3 sky        = mix(highSky, uSkyZenith, smoothstep(0.42, 0.85, y));

  float sunsetFactor = (1.0 - uNightAmt) * (1.0 - uDayAmt * 0.65);
  float broadGlow = pow(sunAlign, 6.0) * 0.24 + pow(sunAlign, 28.0) * 0.34;
  vec3 mieWarm = mix(vec3(0.88, 0.20, 0.34), vec3(1.12, 0.48, 0.16), pow(sunAlign, 2.2));
  vec3 mieDay = vec3(0.78, 0.86, 0.96);
  vec3 mieNight = vec3(0.16, 0.28, 0.55);
  vec3 mieCol = mix(mix(mieWarm, mieDay, uDayAmt), mieNight, uNightAmt);
  sky += mieCol * broadGlow * (1.0 - smoothstep(0.26, 0.72, y)) * mix(1.0, 0.38, uNightAmt);

  float horizonBelt = exp(-abs(dir.y - 0.025) * 16.0) * pow(azim, 3.2) * sunsetFactor;
  sky += vec3(1.05, 0.38, 0.12) * horizonBelt * 0.35;

  return sky;
}
`;

export const GTA6_SKY_BODY_GLSL = `
  vec3 sunDirN = normalize(vSunDirection);
  float sunDot = dot(direction, sunDirN);

  vec3 gtaSky = gta6SkyGradient(direction, sunDirN);
  retColor = mix(gtaSky, retColor * uExposure * 0.42, 0.06 * (1.0 - uNightAmt));

  // Crisp stars at blue hour & night
  retColor += starField(direction);

  // Realistic celestial orb: fiery GTA VI sunset sun, crisp midday sun, or glowing silver moon
  float discEdge = smoothstep(0.99905, 0.99945, sunDot);
  float discCore = smoothstep(0.99942, 0.99978, sunDot);
  float innerCorona = pow(max(sunDot, 0.0), 420.0) * mix(1.15, 0.48, uNightAmt);
  float midHalo = pow(max(sunDot, 0.0), 58.0) * mix(0.26, 0.12, uNightAmt);
  float outerBloom = pow(max(sunDot, 0.0), 10.0) * mix(0.11, 0.05, uNightAmt);

  vec3 sRight = normalize(cross(vec3(0.0, 1.0, 0.0), sunDirN));
  vec3 sUp = cross(sunDirN, sRight);
  vec2 sunRel = vec2(dot(direction, sRight), dot(direction, sUp));
  float rayAng = atan(sunRel.y, sunRel.x);
  float rays = (0.5 + 0.5 * sin(rayAng * 10.0 + uTime * 0.08)) * (0.5 + 0.5 * sin(rayAng * 6.0 - 1.2));
  float rayGlow = pow(max(sunDot, 0.0), 34.0) * rays * 0.14 * (1.0 - uNightAmt);

  vec3 sunRimCol = mix(mix(vec3(2.2, 0.65, 0.14), vec3(2.8, 2.5, 1.9), uDayAmt), vec3(0.65, 0.80, 1.15), uNightAmt);
  vec3 sunCoreCol = mix(mix(vec3(4.6, 3.2, 1.45), vec3(5.2, 4.9, 4.3), uDayAmt), vec3(1.55, 1.72, 2.05), uNightAmt);
  vec3 sunDiscCol = mix(sunRimCol, sunCoreCol, discCore);

  float aboveHorizon = smoothstep(-0.015, 0.015, direction.y);
  retColor += sunDiscCol * discEdge * mix(2.0, 1.35, uNightAmt) * aboveHorizon;
  retColor += mix(mix(vec3(1.55, 0.62, 0.20), vec3(1.45, 1.42, 1.32), uDayAmt), vec3(0.25, 0.42, 0.78), uNightAmt) * innerCorona * aboveHorizon;
  retColor += mix(mix(vec3(1.05, 0.34, 0.28), vec3(0.72, 0.84, 0.96), uDayAmt), vec3(0.16, 0.26, 0.52), uNightAmt) * (midHalo + rayGlow);
  retColor += mix(mix(vec3(0.85, 0.24, 0.34), vec3(0.50, 0.68, 0.92), uDayAmt), vec3(0.08, 0.14, 0.32), uNightAmt) * outerBloom;

  // Two-layer dynamic clouds adapting to Time of Day
  if (direction.y > 0.005) {
    float horizonFade = smoothstep(0.01, 0.15, direction.y);
    vec2 sunStep = normalize(sunDirN.xz + vec2(1e-5));

    vec2 cpHigh = direction.xz / (direction.y + 0.13) * 1.32;
    float cirrus = cirrusDensity(cpHigh) * horizonFade * mix(0.62, 0.26, uNightAmt);
    vec3 cirrusLit = mix(uCloudMid, uCloudBright, pow(max(sunDot, 0.0), 1.8));
    retColor = mix(retColor, cirrusLit, cirrus * 0.64);

    vec2 cpLow = direction.xz / (direction.y + 0.085) * 1.50;
    float dens = cumulusDensity(cpLow);
    if (dens > 0.01) {
      float s1 = cumulusDensity(cpLow + sunStep * 0.08);
      float s2 = cumulusDensity(cpLow + sunStep * 0.20);
      float s3 = cumulusDensity(cpLow + sunStep * 0.36);
      float occ = clamp((s1 * 0.5 + s2 * 0.32 + s3 * 0.18) * 1.32 - dens * 0.15, 0.0, 1.0);
      float silver = pow(max(sunDot, 0.0), 7.0) * (1.0 - occ) * smoothstep(0.05, 0.52, dens);

      vec3 cloudCol = mix(uCloudBright, uCloudMid, smoothstep(0.10, 0.58, occ));
      cloudCol = mix(cloudCol, uCloudShadow, smoothstep(0.45, 0.88, occ));
      cloudCol += uCloudBright * silver * mix(1.15, 0.55, uNightAmt);
      cloudCol += uSkyCoral * (1.0 - horizonFade) * 0.28;
      retColor = mix(retColor, cloudCol, dens * horizonFade * mix(0.88, 0.52, uNightAmt));
    }
  }

  float hz = 1.0 - smoothstep(-0.02, 0.095, direction.y);
  vec3 hzTint = mix(vec3(0.72, 0.48, 0.57), vec3(0.92, 0.94, 1.0), max(uDayAmt, uNightAmt));
  retColor = mix(retColor, vcFogColor(direction) * hzTint, hz * 0.72);

  gl_FragColor = vec4( retColor, 1.0 );
`;

export function buildSkySectionSource() {
  return `const ip=wq.SkyShader,S5=ip.fragmentShader.replace("void main() {",\`${GTA6_SKY_COMMON_GLSL}void main() {\`).replace("gl_FragColor = vec4( retColor, 1.0 );",\`${GTA6_SKY_BODY_GLSL}\`);function w5(){const g=O.useMemo(()=>{const I=new Ig({name:"VCSky",uniforms:{...jr.clone(ip.uniforms),uTime:{value:0},uExposure:{value:1},uNightAmt:{value:0},uDayAmt:{value:0},uSkyZenith:{value:new q(.012,.048,.21)},uSkyUpper:{value:new q(.045,.075,.29)},uSkyMid:{value:new q(.22,.072,.28)},uSkyCoral:{value:new q(.68,.145,.29)},uSkyHorizHot:{value:new q(.96,.34,.11)},uSkyHorizCool:{value:new q(.24,.11,.29)},uCloudBright:{value:new q(1.15,.48,.22)},uCloudMid:{value:new q(.58,.16,.34)},uCloudShadow:{value:new q(.09,.055,.19)}},vertexShader:ip.vertexShader,fragmentShader:S5,side:hC,depthWrite:!1,fog:!1});return I.uniforms.turbidity.value=3.2,I.uniforms.rayleigh.value=2.1,I.uniforms.mieCoefficient.value=.0035,I.uniforms.mieDirectionalG.value=.88,I.uniforms.uExposure.value=.68,I.uniforms.sunPosition.value.copy(bE).multiplyScalar(45e4),window.__SKY_UNIFORMS=I.uniforms,I},[]),A=O.useRef(null);return Wg(({camera:I},C)=>{g.uniforms.uTime.value+=C,g.uniforms.sunPosition.value.copy(bE).multiplyScalar(45e4),A.current.position.copy(I.position)}),b.jsx("mesh",{ref:A,material:g,renderOrder:-1,frustumCulled:!1,scale:3e3,children:b.jsx("boxGeometry",{})})}`;
}
