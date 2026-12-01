// Custom THREE.ShaderMaterial (Ig) GTA VI-inspired ocean shader with live Time-of-Day reflections:
// - Full physical multi-directional Gerstner waves (trochoidal vertex swells + analytical per-pixel wave trains)
// - Physical Schlick Fresnel reflections mirroring the active Time-of-Day sky, clouds, sun/moon corona
// - Beer-Lambert depth absorption (ink sapphire -> emerald teal -> sunlit shallow Caribbean turquoise)
// - Translucent backlit aquamarine subsurface scattering (SSS) through wave crests
// - Razor-sharp GGX golden sun-glitter (or silver moonlit path at night) + submerged shallow Voronoi caustics
// - Animated surging shorebreak waves, receding swash, lacy seafoam & wave-crest whitecaps

import { GTA6_CONFIG, GTA6_SUN_DIR, vec3Glsl } from './config.js';

export function buildOceanSectionSource() {
  const sunGlsl = vec3Glsl(GTA6_SUN_DIR);
  const fogDensity = GTA6_CONFIG.fogDensity.toFixed(6);

  return `function LX(){const{mat:g,uniforms:A}=O.useMemo(()=>{const C={uTime:{value:0},uSunDir:{value:new q(${GTA6_SUN_DIR.join(',')})},uFogDensity:{value:${fogDensity}},uNightAmt:{value:0},uDayAmt:{value:0},uSkyZenith:{value:new q(.011,.044,.20)},uSkyMid:{value:new q(.18,.062,.26)},uSkyCoral:{value:new q(.54,.125,.25)},uSkyHorizHot:{value:new q(.76,.27,.10)},uSkyHorizCool:{value:new q(.18,.085,.24)}},e=_i.toFixed(1),i=new Ig({name:"GTA6OceanShader",uniforms:C,toneMapped:!0,fog:!1,vertexShader:\`
          uniform float uTime;
          varying vec3 vWPosO;
          varying vec3 vWNormO;
          varying float vWaveCrest;

          vec3 gerstnerWave(vec2 pos, vec2 dir, float steep, float wl, float speedMul, float calm, inout vec3 tang, inout vec3 binorm) {
            float k = 6.2831853 / wl;
            float c = sqrt(9.81 / k) * speedMul;
            vec2 d = normalize(dir);
            float f = k * (dot(d, pos) - c * uTime);
            float a = (steep / k) * calm;
            float sinF = sin(f);
            float cosF = cos(f);

            tang += vec3(
              -d.x * d.x * (steep * calm * sinF),
               d.x * (steep * calm * cosF),
              -d.x * d.y * (steep * calm * sinF)
            );
            binorm += vec3(
              -d.x * d.y * (steep * calm * sinF),
               d.y * (steep * calm * cosF),
              -d.y * d.y * (steep * calm * sinF)
            );
            return vec3(d.x * (a * cosF), a * sinF, d.y * (a * cosF));
          }

          void main() {
            vec4 wp0 = modelMatrix * vec4(position, 1.0);
            float dxShore = wp0.x - \${e};
            float openCalm = smoothstep(-6.0, 68.0, dxShore);
            vec3 tang = vec3(1.0, 0.0, 0.0);
            vec3 binorm = vec3(0.0, 0.0, 1.0);
            vec3 off = vec3(0.0);

            off += gerstnerWave(wp0.xz, vec2(-0.95,  0.31), 0.12, 124.0, 0.86, openCalm, tang, binorm);
            off += gerstnerWave(wp0.xz, vec2(-0.79, -0.61), 0.095, 86.0, 0.94, openCalm, tang, binorm);
            off += gerstnerWave(wp0.xz, vec2(-0.98, -0.19), 0.075, 62.0, 1.02, openCalm * 0.90, tang, binorm);
            off += gerstnerWave(wp0.xz, vec2(-0.62,  0.78), 0.055, 48.0, 1.08, openCalm * 0.72, tang, binorm);

            float swash = sin(dxShore * 0.20 + uTime * 1.42 + sin(wp0.z * 0.028) * 1.9) * 0.075 * (1.0 - smoothstep(0.0, 26.0, dxShore));
            off.y += swash;

            vec3 displaced = position + off;
            vWNormO = normalize(cross(binorm, tang));
            vWaveCrest = clamp((off.y + 0.34) * 1.05, 0.0, 1.0);
            vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
            vWPosO = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }\`,fragmentShader:\`
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform float uFogDensity;
          uniform float uNightAmt;
          uniform float uDayAmt;
          uniform vec3 uSkyZenith;
          uniform vec3 uSkyMid;
          uniform vec3 uSkyCoral;
          uniform vec3 uSkyHorizHot;
          uniform vec3 uSkyHorizCool;
          varying vec3 vWPosO;
          varying vec3 vWNormO;
          varying float vWaveCrest;
          \${Wk}
          \${CY}
          const vec3 OCEAN_SUN_DIR = ${sunGlsl};

          vec2 gerstnerMicroSample(vec2 p, float openMask) {
            float t = uTime;
            float h = 0.0;
            float crest = 0.0;

            float p1 = dot(p, vec2(-0.94,  0.34)) * 0.23 + t * 1.42;
            float p2 = dot(p, vec2(-0.78, -0.62)) * 0.36 + t * 1.74;
            float p3 = dot(p, vec2(-0.97, -0.22)) * 0.56 + t * 2.08;
            float p4 = dot(p, vec2(-0.46,  0.89)) * 0.88 - t * 2.38;

            float w1 = sin(p1) + 0.24 * sin(2.0 * p1);
            float w2 = sin(p2) + 0.20 * sin(2.0 * p2);
            float w3 = sin(p3) + 0.16 * sin(2.0 * p3);
            float w4 = sin(p4);
            h += (w1 * 0.23 + w2 * 0.16 + w3 * 0.105 + w4 * 0.062) * (0.28 + 0.72 * openMask);
            crest += max(w1, 0.0) * 0.44 + max(w2, 0.0) * 0.34 + max(w3, 0.0) * 0.24;

            h += sin(dot(p, vec2(-0.88,  0.47)) * 1.52 + t * 2.78) * 0.035;
            h += sin(dot(p, vec2(-0.60, -0.80)) * 2.48 + t * 3.30) * 0.021;
            h += sin(dot(p, vec2( 0.42,  0.91)) * 3.85 - t * 3.92) * 0.012;

            vec2 uvA = p * 0.39 + vec2(t * 0.23, -t * 0.14);
            vec2 uvB = p * 1.18 + vec2(-t * 0.31, t * 0.20);
            h += (vc_fbm(uvA) - 0.5) * 0.135;
            h += (vc_noise(uvB * 2.15) - 0.5) * 0.046;
            h += (vc_noise(p * 5.4 + vec2(t * 0.52, t * 0.29)) - 0.5) * 0.017;
            return vec2(h, clamp(crest, 0.0, 1.0));
          }

          vec3 oceanSkyReflect(vec3 rDir) {
            float ry = clamp(rDir.y, 0.0, 1.0);
            vec3 sDir = normalize(uSunDir);
            float sunA = max(dot(rDir, sDir), 0.0);
            vec2 hR = normalize(rDir.xz + vec2(1e-5));
            vec2 hS = normalize(sDir.xz + vec2(1e-5));
            float az = max(dot(hR, hS), 0.0);

            vec3 horiz = mix(uSkyHorizCool, uSkyHorizHot, pow(az, 1.48) * 0.84 + 0.16);
            vec3 c = mix(horiz, uSkyCoral, smoothstep(0.015, 0.13, ry));
            c = mix(c, uSkyMid, smoothstep(0.11, 0.30, ry));
            c = mix(c, uSkyZenith, smoothstep(0.28, 0.78, ry));

            vec2 cloudUv = rDir.xz / (ry + 0.12) * 1.25 + vec2(uTime * 0.004, uTime * 0.002);
            float cl = smoothstep(0.46, 0.78, vc_fbm(cloudUv));
            vec3 clCol = mix(uSkyMid * 0.7, uSkyHorizHot * 1.1, pow(sunA, 1.8) * 0.8 + 0.2);
            c = mix(c, clCol, cl * smoothstep(0.03, 0.22, ry) * 0.42);

            vec3 coronaCol = mix(mix(vec3(1.10, 0.48, 0.16), vec3(1.15, 1.18, 1.22), uDayAmt), vec3(0.32, 0.48, 0.85), uNightAmt);
            c += coronaCol * (pow(sunA, 28.0) * 0.46 + pow(sunA, 6.0) * 0.14);
            return c;
          }

          void main() {
            float dx = vWPosO.x - \${e};
            float openMask = smoothstep(-4.0, 48.0, dx);
            vec3 toCam = cameraPosition - vWPosO;
            float camDist = length(toCam);
            vec3 V = toCam / max(camDist, 1e-4);

            float subPx = smoothstep(0.12, 0.85, length(fwidth(vWPosO.xz)));
            float detailFade = (1.0 - smoothstep(145.0, 960.0, camDist)) * (1.0 - subPx * 0.86);

            float eps = mix(0.17, 0.68, smoothstep(55.0, 460.0, camDist));
            vec2 s0 = gerstnerMicroSample(vWPosO.xz, openMask);
            float h0 = s0.x;
            float hx = gerstnerMicroSample(vWPosO.xz + vec2(eps, 0.0), openMask).x;
            float hz = gerstnerMicroSample(vWPosO.xz + vec2(0.0, eps), openMask).x;
            vec2 grad = vec2(h0 - hx, h0 - hz) / eps;

            vec3 baseN = normalize(mix(vec3(0.0, 1.0, 0.0), vWNormO, 0.42));
            vec3 wn = normalize(baseN + vec3(grad.x, 0.0, grad.y) * (0.64 * detailFade + 0.16));
            float pixCrest = clamp(vWaveCrest * 0.45 + s0.y * 0.68, 0.0, 1.0);

            float NdotV = clamp(dot(wn, V), 0.001, 1.0);
            float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

            float shallow01 = 1.0 - smoothstep(-3.0, 118.0, dx);
            float veryShallow = 1.0 - smoothstep(-4.0, 28.0, dx);
            float dayLum = mix(1.0, 1.42, uDayAmt) * mix(1.0, 0.28, uNightAmt);
            vec3 deepCol    = vec3(0.003, 0.022, 0.072) * dayLum;
            vec3 midCol     = vec3(0.007, 0.094, 0.165) * dayLum;
            vec3 shallowCol = vec3(0.022, 0.245, 0.252) * dayLum;
            vec3 sandBedCol = vec3(0.130, 0.228, 0.195) * dayLum;
            vec3 waterBody  = mix(deepCol, midCol, smoothstep(0.0, 0.68, shallow01));
            waterBody = mix(waterBody, shallowCol, smoothstep(0.45, 0.95, shallow01));
            waterBody = mix(waterBody, sandBedCol, veryShallow * 0.44);

            vec3 sDir = normalize(uSunDir);
            float sunDiff = clamp(dot(wn, sDir) * 0.5 + 0.5, 0.0, 1.0);
            waterBody *= mix(0.64, 1.22, pixCrest) * mix(0.84, 1.12, sunDiff);

            if (veryShallow > 0.02) {
              vec2 cUv = vWPosO.xz * 0.48 + wn.xz * 1.45;
              float c1 = 1.0 - smoothstep(0.0, 0.24, vc_voronoiEdge(cUv + vec2(uTime * 0.25, -uTime * 0.18)));
              float c2 = 1.0 - smoothstep(0.0, 0.26, vc_voronoiEdge(cUv * 1.44 - vec2(uTime * 0.21, uTime * 0.16)));
              float caust = (c1 * 0.62 + c2 * 0.48) * veryShallow * detailFade * (1.0 - uNightAmt * 0.72);
              waterBody += vec3(0.07, 0.26, 0.24) * caust * 0.65;
            }

            float backLit = pow(clamp(dot(V, normalize(-sDir + wn * 0.52)), 0.0, 1.0), 2.8);
            float crestFactor = clamp(pixCrest * 0.88 + max(h0, 0.0) * 1.45, 0.0, 1.0);
            vec3 sssCol = vec3(0.020, 0.34, 0.33) * (0.28 + 0.72 * shallow01) * (backLit * 0.95 + 0.15) * crestFactor * dayLum;

            vec3 R = reflect(-V, wn);
            R.y = max(R.y, 0.016);
            vec3 skyRefl = oceanSkyReflect(R);

            vec3 H = normalize(V + sDir);
            float NdotH = max(dot(wn, H), 0.0);
            float glintSharp = pow(NdotH, 740.0) * 4.4 * (0.38 + 0.62 * detailFade);
            float glintMid   = pow(NdotH, 105.0) * 0.72;
            float glintBroad = pow(NdotH, 20.0) * 0.12;
            vec3 gSharpCol = mix(mix(vec3(2.35, 1.18, 0.42), vec3(2.65, 2.58, 2.35), uDayAmt), vec3(0.95, 1.25, 1.95), uNightAmt);
            vec3 gMidCol   = mix(mix(vec3(1.38, 0.54, 0.26), vec3(1.15, 1.28, 1.42), uDayAmt), vec3(0.32, 0.52, 0.92), uNightAmt);
            vec3 gBroadCol = mix(mix(vec3(0.78, 0.28, 0.30), vec3(0.45, 0.68, 0.88), uDayAmt), vec3(0.14, 0.22, 0.44), uNightAmt);
            vec3 sunGlitter = gSharpCol * glintSharp + gMidCol * glintMid + gBroadCol * glintBroad;

            float shorelineWave = sin(vWPosO.z * 0.045 + uTime * 0.48) * 1.85 + sin(vWPosO.z * 0.13 - uTime * 0.68) * 0.85;
            float swashPos = dx - shorelineWave - sin(uTime * 1.40 + vWPosO.z * 0.03) * 2.25;
            float lace = vc_fbm(vWPosO.xz * 0.58 + vec2(uTime * 0.18, -uTime * 0.08));
            float fineBubbles = 1.0 - smoothstep(0.0, 0.33, vc_voronoiEdge(vWPosO.xz * 1.42 + vec2(uTime * 0.22, 0.0)));
            float foamPattern = clamp(smoothstep(0.32, 0.72, lace) * 0.78 + fineBubbles * 0.42, 0.0, 1.0);

            float edgeSwash = smoothstep(-5.5, -1.2, swashPos) * (1.0 - smoothstep(-0.2, 4.2, swashPos));
            float edgeFoam = edgeSwash * (0.52 + 0.48 * foamPattern);

            float surfPhase = dx * 0.42 + uTime * 1.52 + sin(vWPosO.z * 0.032) * 2.6 + (lace - 0.5) * 1.6;
            float breaker = smoothstep(0.76, 0.98, sin(surfPhase)) * (1.0 - smoothstep(1.0, 35.0, dx)) * step(-2.5, dx);
            float trailFoam = smoothstep(0.42, 0.78, sin(surfPhase - 0.85)) * (1.0 - smoothstep(0.0, 20.0, dx)) * step(-2.0, dx) * foamPattern * 0.52;

            float whitecap = smoothstep(0.70, 0.94, pixCrest + (lace - 0.5) * 0.25) * smoothstep(28.0, 115.0, dx) * foamPattern * 0.36;
            float foam = clamp(edgeFoam + breaker * (0.58 + 0.42 * foamPattern) + trailFoam + whitecap, 0.0, 1.0);

            float sunFace = max(dot(wn, sDir), 0.0);
            vec3 foamShadow = mix(mix(vec3(0.36, 0.32, 0.44), vec3(0.55, 0.66, 0.76), uDayAmt), vec3(0.08, 0.12, 0.24), uNightAmt);
            vec3 foamLit    = mix(mix(vec3(0.92, 0.74, 0.62), vec3(0.98, 0.99, 1.0), uDayAmt), vec3(0.32, 0.42, 0.64), uNightAmt);
            vec3 foamCol = mix(foamShadow, foamLit, 0.42 + 0.58 * sunFace);

            vec3 oceanCol = mix(waterBody + sssCol, skyRefl * 0.82, clamp(fresnel * 0.76, 0.04, 0.78));
            oceanCol += sunGlitter * (1.0 - foam * 0.86);
            oceanCol = mix(oceanCol, foamCol, foam);

            vec3 viewDir = -V;
            float fogAmt = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
            vec3 fogTint = mix(vec3(0.78, 0.56, 0.64), vec3(0.94, 0.96, 1.0), max(uDayAmt, uNightAmt));
            vec3 fogCol = vcFogColor(viewDir) * fogTint;
            oceanCol = mix(oceanCol, fogCol, clamp(fogAmt * 0.92, 0.0, 0.95));

            gl_FragColor = vec4(oceanCol, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }\`});return window.__OCEAN_UNIFORMS=C,{mat:i,uniforms:C}},[]),I=O.useMemo(()=>{const segX=window.__IS_SW_GL?96:220,segZ=window.__IS_SW_GL?110:240,C=new ji(1800,2800,segX,segZ);return C.rotateX(-Math.PI/2),C.translate(_i-14+900,-.32,0),C},[]);return Wg((C,i)=>{A.uTime.value+=i,A.uSunDir.value.copy(bE)}),b.jsx("mesh",{geometry:I,material:g,frustumCulled:!1})}`;
}
