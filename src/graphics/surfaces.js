// Clean, high-contrast GTA 6 surface & building shaders (calibrated in linear PBR space):
// - Deep slate-charcoal asphalt with crisp aggregate, cracks, and sunset-reflecting puddles
// - Sunlit coastal concrete sidewalks & crisp kerbs
// - Vibrant tropical emerald-olive grass lawns
// - Crisp high-contrast road markings
// - Warm golden-tan beach sand (linear calibrated) + dark mirror wet-sand swash zone
// - Crisp high-contrast buildings + gleaming reflective glass skyscrapers even at long distance

import { GTA6_SUN_DIR, vec3Glsl } from './config.js';

export function buildSurfacesSectionSource() {
  return `function y5(){const g=new og({color:"#ffffff",roughness:.76,metalness:.06,envMapIntensity:1.55});return g.onBeforeCompile=A=>{sl(A,u5+\`float vcWet; float vcH;\`),A.fragmentShader=A.fragmentShader.replace("#include <metalnessmap_fragment>",\`#include <metalnessmap_fragment>
        {
          vec2 p = vWPos.xz;
          float fw = length(fwidth(p));
          float detail = 1.0 - smoothstep(0.018, 0.28, fw);
          float micro = 1.0 - smoothstep(0.008, 0.11, fw);
          float patches = vc_fbm(p * 0.032);
          float repave = smoothstep(0.56, 0.61, vc_noise(floor(p / 9.0) * 0.37 + 3.0)) * 0.22;
          float grain = (vc_noise(p * 11.5) - 0.5) * detail;
          float aggregate = (vc_noise(p * 34.0) - 0.5) * micro;
          vec3 col = vec3(0.036, 0.036, 0.044) * (0.84 + patches * 0.42 - repave);
          col *= 1.0 + grain * 0.36 + aggregate * 0.30;
          float ox = vc_roadOffset(p.x, VC_HALFX);
          float oz = vc_roadOffset(p.y, VC_HALFZ);
          float onX = step(abs(ox), VC_ROADHW);
          float onZ = step(abs(oz), VC_ROADHW);
          float lat = onX > 0.5 && onZ < 0.5 ? ox : oz;
          float inRoad = max(onX, onZ);
          float tracks = 0.0;
          for (int k = 0; k < 4; k++) {
            float lc = (float(k) - 1.5) * VC_LANE;
            tracks += exp(-pow((abs(lat - lc) - 0.85) / 0.34, 2.0));
          }
          tracks *= inRoad * (1.0 - onX * onZ);
          float oil = 0.0;
          for (int k = 0; k < 4; k++) oil += exp(-pow((lat - (float(k) - 1.5) * VC_LANE) / 0.42, 2.0));
          oil *= inRoad * (1.0 - onX * onZ) * (0.55 + 0.45 * vc_noise(p * 0.32));
          col *= 1.0 + tracks * 0.28 - oil * 0.24;
          float edge = vc_voronoiEdge(p * 0.36);
          float crack = (1.0 - smoothstep(0.0, 0.032, edge)) * smoothstep(0.62, 0.70, vc_fbm(p * 0.08 + 5.0)) * detail;
          col *= 1.0 - crack * 0.65;
          float nearKerb = smoothstep(VC_ROADHW - 2.9, VC_ROADHW - 0.35, abs(lat)) * inRoad;
          float pd = vc_fbm(p * 0.068 + 31.0);
          vcWet = smoothstep(0.65, 0.71, pd + nearKerb * 0.14) * (0.55 + 0.45 * nearKerb);
          col = mix(col, col * 0.38, vcWet);
          diffuseColor.rgb = col;
          roughnessFactor = mix(0.88 - tracks * 0.22 - max(aggregate, 0.0) * 0.12, 0.028, vcWet);
          metalnessFactor = mix(0.05, 0.22, vcWet);
          vcH = (grain * 0.0045 + aggregate * 0.0025 - crack * 0.012) * (1.0 - vcWet);
        }\`).replace("#include <normal_fragment_maps>",\`#include <normal_fragment_maps>
        normal = vc_bump(-vViewPosition, normal, vcH);\`)},g}function yq(){const g=new og({color:"#ffffff",roughness:.84,metalness:0,envMapIntensity:.95});return g.onBeforeCompile=A=>{A.vertexShader=A.vertexShader.replace("#include <common>",\`#include <common>
varying vec3 vLoc; flat varying vec3 vScl; varying vec3 vObjN;\`).replace("#include <begin_vertex>",\`#include <begin_vertex>
        vScl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vLoc = position * vScl;
        vObjN = normal;\`),sl(A,"varying vec3 vLoc; flat varying vec3 vScl; varying vec3 vObjN; float vcH;"),A.fragmentShader=A.fragmentShader.replace("#include <roughnessmap_fragment>",\`#include <roughnessmap_fragment>
        {
          vec2 p = vWPos.xz;
          float top = step(0.5, vObjN.y);
          float edgeDist = min(vScl.x * 0.5 - abs(vLoc.x), vScl.z * 0.5 - abs(vLoc.z));
          float kerb = 1.0 - smoothstep(0.41, 0.46, edgeDist);
          float detail = 1.0 - smoothstep(0.04, 0.42, length(fwidth(p)));
          vec2 tile = p / 1.2;
          vec2 tf = abs(fract(tile) - 0.5);
          float grout = smoothstep(0.465, 0.49, max(tf.x, tf.y)) * detail;
          float tileVar = vc_h21(floor(tile)) * 0.16;
          float fine = (vc_noise(p * 14.0) - 0.5) * 0.11 * detail;
          vec3 conc = vec3(0.30, 0.27, 0.25) * (0.88 + tileVar + fine);
          conc *= 1.0 - (1.0 - smoothstep(0.22, 0.72, vc_fbm(p * 0.15))) * 0.22;
          vec3 kerbCol = vec3(0.40, 0.37, 0.34) * (0.90 + (vc_noise(p * 4.5) - 0.5) * 0.14);
          vec3 col = mix(conc * (1.0 - grout * 0.56), kerbCol, kerb);
          vec3 face = kerbCol * mix(0.42, 1.0, smoothstep(0.0, 0.14, vLoc.y + vScl.y * 0.5));
          col = mix(face, col, top);
          diffuseColor.rgb = col;
          roughnessFactor = mix(0.86, 0.76, kerb);
          vcH = top * (-grout * 0.008 + (vc_noise(p * 10.0) - 0.5) * 0.0025 * detail);
        }\`).replace("#include <normal_fragment_maps>",\`#include <normal_fragment_maps>
        normal = vc_bump(-vViewPosition, normal, vcH);\`)},g}function d5(){const g=new og({color:"#ffffff",roughness:.92});return g.onBeforeCompile=A=>{sl(A,"float vcH;"),A.fragmentShader=A.fragmentShader.replace("#include <roughnessmap_fragment>",\`#include <roughnessmap_fragment>
        {
          vec2 p = vWPos.xz;
          float n = vc_fbm(p * 0.24);
          float stripes = step(0.5, fract(p.x / 3.2)) * 0.10;
          vec3 col = mix(vec3(0.04, 0.11, 0.025), vec3(0.11, 0.20, 0.048), n) * (1.0 + stripes);
          col *= 0.85 + vc_noise(p * 18.0) * 0.30;
          diffuseColor.rgb = col;
          vcH = vc_noise(p * 28.0) * 0.0055;
        }\`).replace("#include <normal_fragment_maps>",\`#include <normal_fragment_maps>
        normal = vc_bump(-vViewPosition, normal, vcH);\`)},g}function p5(){const g=new og({vertexColors:!0,roughness:.36,metalness:.05,envMapIntensity:1.15,polygonOffset:!0,polygonOffsetFactor:-1});return g.onBeforeCompile=A=>{sl(A),A.fragmentShader=A.fragmentShader.replace("#include <roughnessmap_fragment>",\`#include <roughnessmap_fragment>
      {
        vec2 p = vWPos.xz;
        float wear = smoothstep(0.44, 0.82, vc_fbm(p * 1.25)) * 0.44 + vc_noise(p * 20.0) * 0.16;
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.88, vec3(0.04), clamp(wear, 0.0, 0.65));
      }\`)},g}function G5(g){const A=new og({color:"#ffffff",roughness:.94,metalness:.02,envMapIntensity:.95});return A.onBeforeCompile=I=>{sl(I,"float vcH;"),I.fragmentShader=I.fragmentShader.replace("#include <metalnessmap_fragment>",\`#include <metalnessmap_fragment>
        {
          vec2 p = vWPos.xz;
          float detail = 1.0 - smoothstep(0.04, 0.42, length(fwidth(p)));
          float micro = 1.0 - smoothstep(0.01, 0.16, length(fwidth(p)));
          float n = vc_fbm(p * 0.075);
          float dune = vc_fbm(p * 0.022 + vec2(4.0, 9.0));
          float fineGrain = vc_noise(p * 22.0);
          // True linear-space warm golden-coral Florida beach sand (never clips white!)
          vec3 dry = vec3(0.42, 0.28, 0.16) * (0.82 + n * 0.26 + (dune - 0.5) * 0.18 + (fineGrain - 0.5) * 0.12 * detail);
          vec3 damp = vec3(0.22, 0.14, 0.085);
          vec3 wet = vec3(0.11, 0.072, 0.052);
          float shoreWave = sin(p.y * 0.045) * 1.8 + sin(p.y * 0.13) * 0.8;
          float sx = p.x - shoreWave;
          float wDamp = smoothstep(\${(g-18).toFixed(1)}, \${(g-7).toFixed(1)}, sx);
          float wMirror = smoothstep(\${(g-8.5).toFixed(1)}, \${(g-1.5).toFixed(1)}, sx);
          vec3 col = mix(dry, damp, wDamp);
          col = mix(col, wet, wMirror);
          // Subtle dry-sand silica glints catching the low sunset
          float sparkle = smoothstep(0.87, 0.98, vc_noise(p * 44.0)) * micro * (1.0 - wDamp);
          col += vec3(0.24, 0.15, 0.08) * sparkle;
          diffuseColor.rgb = col;
          roughnessFactor = mix(mix(0.94, 0.46, wDamp), 0.08, wMirror);
          metalnessFactor = mix(0.0, 0.16, wMirror);
          float ripples = sin(p.x * 2.4 + vc_noise(p * 0.28) * 6.5) * 0.5 + 0.5;
          vcH = (ripples * 0.016 + (fineGrain - 0.5) * 0.005) * detail * (1.0 - wMirror * 0.9);
        }\`).replace("#include <normal_fragment_maps>",\`#include <normal_fragment_maps>
        normal = vc_bump(-vViewPosition, normal, vcH);\`)},A}`;
}

export function buildBuildingShaderSource() {
  const sunGlsl = vec3Glsl(GTA6_SUN_DIR);

  return `function NV(){const g=new og({roughness:.58,metalness:.08,envMapIntensity:1.25}),A={uNeon:{value:nQ.map(I=>I.clone())}};return g.onBeforeCompile=I=>{Object.assign(I.uniforms,A),I.vertexShader=I.vertexShader.replace("#include <common>",\`#include <common>
        attribute vec4 aBuild;
        varying vec3 vLocal;
        varying vec3 vWPosB;
        flat varying vec3 vObjN;
        flat varying vec3 vScale;
        flat varying vec4 vBuild;\`).replace("#include <begin_vertex>",\`#include <begin_vertex>
        vScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vLocal = position * vScale;
        vObjN = normal;
        vBuild = aBuild;
        vWPosB = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\`),I.fragmentShader=I.fragmentShader.replace("#include <common>",\`#include <common>
        uniform vec3 uNeon[6];
        varying vec3 vLocal;
        varying vec3 vWPosB;
        flat varying vec3 vObjN;
        flat varying vec3 vScale;
        flat varying vec4 vBuild;
        \${Wk}
        const vec3 BLDG_SUN_DIR = ${sunGlsl};
        float h13(vec3 p3) {
          p3 = fract(p3 * 0.1031);
          p3 += dot(p3, p3.zyx + 31.32);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vcH;
        vec3 vcEmit;
        float vcGlass;
        float vcMetal;
        vec3 roomColor(vec2 uv, vec2 roomMin, vec2 roomSize, vec3 rd3, float seed, float lit, float isShop) {
          float D = mix(4.5, 7.0, isShop);
          vec2 rmin = roomMin, rmax = roomMin + roomSize;
          vec2 rdv = rd3.xy;
          float rz = max(rd3.z, 0.05);
          float tx = rdv.x > 0.0 ? (rmax.x - uv.x) / rdv.x : (rmin.x - uv.x) / min(rdv.x, -1e-4);
          float ty = rdv.y > 0.0 ? (rmax.y - uv.y) / rdv.y : (rmin.y - uv.y) / min(rdv.y, -1e-4);
          float tz = D / rz;
          float t = min(min(tx, ty), tz);
          vec3 hit = vec3(uv + rdv * t, rz * t);
          vec2 rel = (hit.xy - rmin) / roomSize;
          float depth = hit.z / D;
          float r1 = h13(vec3(seed, 1.7, 3.1)), r2 = h13(vec3(seed, 9.2, 0.4)), r3 = h13(vec3(seed, 4.4, 7.7));
          vec3 wallC = mix(vec3(0.54, 0.46, 0.36), vec3(0.36, 0.42, 0.50), r1) * mix(1.0, 0.78, r2);
          vec3 floorC = mix(vec3(0.24, 0.15, 0.09), vec3(0.28, 0.26, 0.24), r2);
          vec3 ceilC = vec3(0.70, 0.66, 0.62);
          vec3 c;
          if (t == tz) {
            c = wallC;
            float fx = abs(rel.x - (0.3 + r3 * 0.4));
            if (rel.y < 0.33 && fx < 0.22) c *= 0.30;
            if (r3 > 0.6 && rel.y > 0.35 && rel.y < 0.65 && abs(rel.x - 0.75) < 0.1) c = mix(c, vec3(0.06, 0.10, 0.18), 0.85);
          } else if (t == ty) {
            c = rdv.y < 0.0 ? floorC : ceilC;
          } else {
            c = wallC * 0.84;
          }
          vec3 lamp = mix(vec3(1.18, 0.72, 0.34), vec3(0.55, 0.88, 1.15), step(0.76, r1)) * (1.45 + r2 * 1.0);
          float lampFall = mix(0.55, 1.0, rel.y) * (1.0 - depth * 0.34);
          vec3 day = vec3(0.11, 0.12, 0.16) * (1.0 - depth * 0.60);
          return c * mix(day, lamp * lampFall, lit);
        }\`).replace("#include <metalnessmap_fragment>",\`#include <metalnessmap_fragment>
        {
          vec3 n = vObjN;
          float side = 1.0 - step(0.5, abs(n.y));
          bool onX = abs(n.x) > 0.5;
          vec3 tang = onX ? vec3(0.0, 0.0, -sign(n.x)) : vec3(sign(n.z), 0.0, 0.0);
          float faceW = onX ? vScale.z : vScale.x;
          float u = dot(vLocal, tang) + faceW * 0.5;
          float h = vLocal.y;
          float H = vScale.y;
          float flags = mod(vBuild.w, 4.0);
          float tower = mod(flags, 2.0);
          float trim = step(2.0, flags);
          vec3 trimCol = uNeon[int(floor(vBuild.w / 4.0))];
          vec3 rdW = normalize(vWPosB - cameraPosition);
          vec3 rdF = vec3(dot(rdW, tang), rdW.y, dot(rdW, -n));
          vec2 pw = vWPosB.xz + vWPosB.y;
          float fwU = fwidth(u);
          float aa = clamp(fwU * 2.2 - 0.16, 0.0, 1.0);
          // Linear-calibrated building albedo so sun-lit walls glow warm while shaded walls have rich depth
          vec3 base = diffuseColor.rgb * 0.72;
          vcH = 0.0; vcEmit = vec3(0.0); vcGlass = 0.0; vcMetal = 0.0;
          float floorH = 3.4;
          float fi = floor(h / floorH);
          float fy = fract(h / floorH);
          float roofBand = step(H - 1.2, h);
          if (side > 0.5) {
            if (tower > 0.5) {
              float bay = 1.6;
              float bu = fract(u / bay);
              float mull = 1.0 - smoothstep(0.03, 0.06, min(bu, 1.0 - bu));
              float spandrel = 1.0 - smoothstep(0.10, 0.13, fy) + smoothstep(0.95, 0.98, fy);
              float glass = (1.0 - mull) * (1.0 - spandrel) * (1.0 - roofBand);
              // Keep horizontal floor-slab spandrels & glowing office strips readable even on distant skyline towers!
              float farBand = (1.0 - smoothstep(0.08, 0.16, fy)) * 0.45;
              glass = mix(glass, (1.0 - farBand) * (1.0 - roofBand), aa);
              float roomW = bay * 3.0;
              float ri = floor(u / roomW);
              float seed = vBuild.x * 13.1 + ri * 1.7 + fi * 7.3 + dot(n, vec3(1.0, 3.0, 5.0));
              float lit = step(1.0 - vBuild.z, h13(vec3(seed, 2.0, 5.0)));
              vec3 interior = roomColor(vec2(u, h), vec2(ri * roomW, fi * floorH), vec2(roomW, floorH), rdF, seed, lit, 0.0);
              float farFloorLit = step(0.52, h13(vec3(vBuild.x * 7.1, fi * 3.7, dot(n, vec3(1.0, 2.0, 3.0)))));
              vec3 farOffice = mix(vec3(0.025, 0.038, 0.075), vec3(0.75, 0.44, 0.22), farFloorLit * vBuild.z * 1.35);
              interior = mix(interior, farOffice, aa);
              vcGlass = glass;
              vcMetal = 0.72;
              // Crisp GTA 6 sunset Fresnel sky reflection on glass skyscraper facades
              vec3 reflDir = reflect(rdW, n);
              float sunRefl = pow(max(dot(reflDir, BLDG_SUN_DIR), 0.0), 8.0);
              vec3 skyGlass = mix(vec3(0.06, 0.14, 0.34), vec3(0.92, 0.34, 0.26), clamp(sunRefl * 0.9 + (1.0 - clamp(reflDir.y, 0.0, 1.0)) * 0.32, 0.0, 1.0));
              float gFres = pow(1.0 - clamp(dot(-rdW, n), 0.0, 1.0), 2.6);
              vcEmit = interior * glass * 0.72 + skyGlass * glass * (0.14 + 0.36 * gFres);
              base = mix(base * mix(0.62, 0.92, mull), vec3(0.022, 0.042, 0.078), glass);
              vcH = -glass * 0.035;
            } else {
              float cols = max(1.0, floor(faceW / 3.3));
              float cw = faceW / cols;
              float ci = floor(u / cw);
              float fx = fract(u / cw);
              float inside = step(0.7, u) * step(u, faceW - 0.7);
              bool ground = fi < 1.0;
              vec2 wx = ground ? vec2(0.06, 0.94) : vec2(0.2, 0.8);
              vec2 wy = ground ? vec2(0.12, 0.8) : vec2(0.28, 0.86);
              float e = 0.011;
              float inX = smoothstep(wx.x, wx.x + e, fx) * (1.0 - smoothstep(wx.y - e, wx.y, fx));
              float inY = smoothstep(wy.x, wy.x + e, fy) * (1.0 - smoothstep(wy.y - e, wy.y, fy));
              float win = inX * inY * inside * (1.0 - roofBand);
              float fX = smoothstep(wx.x - 0.05, wx.x - 0.04, fx) * (1.0 - smoothstep(wx.y + 0.04, wx.y + 0.05, fx));
              float fY = smoothstep(wy.x - 0.035, wy.x - 0.025, fy) * (1.0 - smoothstep(wy.y + 0.025, wy.y + 0.035, fy));
              float frame = clamp(fX * fY * inside * (1.0 - roofBand) - win, 0.0, 1.0);
              float sillX = smoothstep(wx.x - 0.06, wx.x - 0.05, fx) * (1.0 - smoothstep(wx.y + 0.05, wx.y + 0.06, fx));
              float sillY = smoothstep(wy.x - 0.07, wy.x - 0.06, fy) * (1.0 - smoothstep(wy.x - 0.035, wy.x - 0.03, fy));
              float sill = ground ? 0.0 : sillX * sillY * inside;
              sill = clamp(sill, 0.0, 1.0);
              float seed = vBuild.x * 17.3 + ci * 3.1 + fi * 11.7 + dot(n, vec3(2.0, 5.0, 9.0));
              float r = h13(vec3(seed, 1.0, 2.0));
              float lit = ground ? step(0.30, r) : step(1.0 - vBuild.z, r);
              float blind = step(0.55, h13(vec3(seed, 4.0, 1.0))) * h13(vec3(seed, 7.0, 3.0)) * 0.8;
              float winV = (fy - wy.x) / (wy.y - wy.x);
              vec2 roomMin = vec2(ci * cw, fi * floorH);
              vec3 interior = roomColor(vec2(u, h), roomMin, vec2(cw, floorH), rdF, seed, lit, ground ? 1.0 : 0.0);
              vec3 blindC = mix(vec3(0.45, 0.40, 0.34), vec3(0.96, 0.72, 0.42) * 1.15, lit) * (0.62 + 0.38 * step(0.5, fract(winV * 18.0)));
              interior = mix(interior, blindC * mix(0.24, 1.0, lit), step(1.0 - blind, winV) * (1.0 - float(ground)));
              interior *= mix(0.48, 1.0, smoothstep(0.82, 0.55, winV));
              interior = mix(interior, vec3(0.05) + vBuild.z * vec3(0.58, 0.40, 0.24) * 0.72, aa);
              win = mix(win, 0.38 * inside * (1.0 - roofBand), aa);
              frame *= 1.0 - aa;
              sill *= 1.0 - aa;
              vcGlass = win;
              vcEmit = interior * win * 1.12;
              vec3 frameC = mix(vec3(0.72, 0.70, 0.66), vec3(0.12, 0.13, 0.17), step(0.5, h13(vec3(vBuild.x, 0.0, 9.0))));
              base = mix(base, frameC, frame);
              base = mix(base, base * 1.15 + 0.02, sill);
              base = mix(base, vec3(0.018, 0.022, 0.032), win);
              vcH = -win * 0.16 - frame * 0.055 + sill * 0.06;
              float slab = (1.0 - smoothstep(0.0, 0.04, fy)) * step(1.0, fi) * (1.0 - aa);
              base *= 1.0 - slab * 0.16;
              vcH += slab * 0.025;
              float colNoise = vc_noise(vec2(u * 2.2, floor(h / floorH) * 3.0));
              float under = smoothstep(wy.x, wy.x - 0.5, fy) * step(1.0, fi) * inX;
              float streak = under * smoothstep(0.38, 0.92, colNoise) * (1.0 - aa);
              base *= 1.0 - streak * 0.18;
            }
            float wall = 1.0 - vcGlass;
            float grain = vc_noise(pw * 4.2) - 0.5;
            float broad = vc_fbm(vec2(u * 0.08 + vBuild.x, h * 0.05));
            base *= mix(1.0, 0.88 + broad * 0.24 + grain * 0.09 * (1.0 - aa), wall);
            vcH += wall * grain * 0.005 * (1.0 - aa);
            base *= mix(0.56, 1.0, smoothstep(0.0, 2.4, h));
            base *= 1.0 - smoothstep(0.0, 0.55, 1.3 - h) * 0.24;
            base *= 1.0 - roofBand * 0.16;
            float band = smoothstep(H - 0.88, H - 0.82, h) * (1.0 - smoothstep(H - 0.52, H - 0.46, h));
            float corner = (1.0 - smoothstep(0.18, 0.25, u) + smoothstep(faceW - 0.25, faceW - 0.18, u)) * step(3.0, h);
            vcEmit += trimCol * max(band, corner * 0.85) * trim * 0.58;
          } else if (n.y > 0.5) {
            float g = vc_noise(vWPosB.xz * 4.5);
            base = vec3(0.13, 0.125, 0.12) * (0.82 + g * 0.34) * mix(0.82, 1.0, vc_fbm(vWPosB.xz * 0.2));
            vcH = g * 0.005;
          } else {
            base *= 0.28;
          }
          diffuseColor.rgb = base;
          roughnessFactor = mix(roughnessFactor, mix(mix(0.045, 0.13, tower), 0.16, aa), vcGlass);
          metalnessFactor = mix(metalnessFactor, vcMetal, vcGlass);
        }\`).replace("#include <normal_fragment_maps>",\`#include <normal_fragment_maps>
        normal = vc_bump(-vViewPosition, normal, vcH);\`).replace("#include <emissivemap_fragment>",\`#include <emissivemap_fragment>
        {
          float ndv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          float trans = mix(0.32, 1.0, ndv);
          totalEmissiveRadiance += vcEmit * trans;
        }\`)},g}`;
}
