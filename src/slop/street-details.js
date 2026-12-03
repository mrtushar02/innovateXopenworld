import * as THREE from './three-bridge.js';
import { mergeGeometries } from './three-bridge.js';
import {
  ALL_AVENUES,
  ALL_STREETS,
  GRID,
  SIGNAL_TIMING,
  getCityLayout,
} from './city-config.js';
import { cityUniforms } from './materials.js';
import { createTreeField } from './trees.js';
import { createFoodCartParts } from './street-props.js';
import { hashPos } from './random.js';

// Living Sidewalk & Street Grid props built from slop-newyork for INNOVATEX 6.0's 10x10 city:
// - Cantilevered marigold traffic signal poles, animated 3-aspect lenses & Walk/Don't Walk signals
// - Green street-name blades, FDNY fire hydrants, USPS mailboxes & stainless Halal food carts
// - Procedural leaf-atlas London plane, honey locust & American elm trees on parks & curbs

function createStreetSignBladeTexture(label = '5TH AVE · 42 ST') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0e5a2f';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33, 232);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTrafficSignalLensMaterial(isAvenueHead, signalClock) {
  const { cycle, avenueAmber, avenueRed, streetAmber } = SIGNAL_TIMING;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSignalClock = signalClock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying float vLensY;
      `)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 lp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          lp = instanceMatrix * lp;
        #endif
        vLensY = (modelMatrix * lp).y;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uSignalClock;
        varying float vLensY;
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float t = mod(uSignalClock, ${cycle.toFixed(1)});
        float isTopRed = step(5.60, vLensY);
        float isBottomGreen = 1.0 - step(5.24, vLensY);
        float isMidAmber = (1.0 - isTopRed) * (1.0 - isBottomGreen);
        ${
          isAvenueHead
            ? `
              float greenActive = 1.0 - step(${avenueAmber.toFixed(1)}, t);
              float amberActive = step(${avenueAmber.toFixed(1)}, t) * (1.0 - step(${avenueRed.toFixed(1)}, t));
              float redActive = step(${avenueRed.toFixed(1)}, t);
            `
            : `
              float greenActive = step(${avenueRed.toFixed(1)}, t) * (1.0 - step(${streetAmber.toFixed(1)}, t));
              float amberActive = step(${streetAmber.toFixed(1)}, t);
              float redActive = 1.0 - step(${avenueRed.toFixed(1)}, t);
            `
        }
        float activeMask = isTopRed * redActive + isMidAmber * amberActive + isBottomGreen * greenActive;
        vec3 lensHue = mix(
          mix(vec3(0.094, 1.0, 0.408), vec3(1.0, 0.667, 0.063), isMidAmber),
          vec3(1.0, 0.141, 0.141),
          isTopRed
        );
        diffuseColor.rgb = mix(vec3(0.078, 0.094, 0.118), lensHue * 1.45, activeMask);
      `);
  };
  mat.customProgramCacheKey = () => (isAvenueHead ? 'slop_signal_ave_v1' : 'slop_signal_st_v1');
  return mat;
}

function createWalkSignalMaterial(signalClock) {
  const { cycle, avenueAmber, walk } = SIGNAL_TIMING;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSignalClock = signalClock;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uSignalClock;
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float t = mod(uSignalClock, ${cycle.toFixed(1)});
        float isWalk = 1.0 - step(${walk.toFixed(1)}, t);
        float isFlashing = step(${walk.toFixed(1)}, t) * (1.0 - step(${avenueAmber.toFixed(1)}, t));
        float handLit = 1.0 - isFlashing * step(0.5, fract(t));
        vec3 hand = mix(vec3(0.078, 0.094, 0.118), vec3(1.0, 0.333, 0.094), handLit);
        diffuseColor.rgb = mix(hand, vec3(0.957, 0.976, 1.0), isWalk);
      `);
  };
  mat.customProgramCacheKey = () => 'slop_walk_signal_v1';
  return mat;
}

function buildStreetDetails(scene, cityRaw = null) {
  const group = new THREE.Group();
  group.name = 'SlopStreetDetails';

  const signalsGroup = new THREE.Group();
  signalsGroup.name = 'SlopTrafficSignals';
  const propsGroup = new THREE.Group();
  propsGroup.name = 'SlopSidewalkProps';
  group.add(signalsGroup, propsGroup);

  const layout = getCityLayout(cityRaw);
  const colliders = (layout.buildings || []).map((b) => ({
    minX: b.x - (b.w || 8) / 2,
    maxX: b.x + (b.w || 8) / 2,
    minY: 0,
    maxY: b.h || 20,
    minZ: b.z - (b.d || 8) / 2,
    maxZ: b.z + (b.d || 8) / 2,
  }));

  const dummy = new THREE.Object3D();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10);

  const footprints = [];
  const addFootprint = (x, z, w, d, pedestrianOnly = false) => {
    footprints.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, pedestrianOnly });
  };

  const signalClock = { value: 0 };

  const poleMetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b4046,
    roughness: 0.45,
    metalness: 0.78,
  });
  const signalHousingMat = new THREE.MeshStandardMaterial({
    color: 0xe6a817,
    roughness: 0.38,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const aveSignalLensMat = createTrafficSignalLensMaterial(true, signalClock);
  const streetSignalLensMat = createTrafficSignalLensMaterial(false, signalClock);
  const walkSignalGlow = createWalkSignalMaterial(signalClock);
  const streetBladeMat = new THREE.MeshStandardMaterial({
    map: createStreetSignBladeTexture('1ST AVE · E 14 ST'),
    roughness: 0.32,
  });

  const HEAD_W = 0.4;
  const HEAD_H = 1.12;
  const HEAD_D = 0.28;
  const LENS_R = 0.145;
  const LENS_Y = [0.36, 0, -0.36];
  const bothFaces = (geo) => [geo, geo.clone().rotateY(Math.PI)];
  const signalHousingGeo = mergeGeometries([
    new THREE.BoxGeometry(HEAD_W, HEAD_H, HEAD_D),
    new THREE.BoxGeometry(0.07, 0.2, 0.07).translate(0, HEAD_H / 2 + 0.1, 0),
    ...LENS_Y.flatMap((ly) =>
      bothFaces(
        new THREE.CylinderGeometry(LENS_R + 0.03, LENS_R + 0.03, 0.24, 14, 1, true, Math.PI / 2, Math.PI)
          .rotateX(Math.PI / 2)
          .translate(0, ly, HEAD_D / 2 + 0.12)
      )
    ),
  ]);
  const signalLensGeo = mergeGeometries(
    LENS_Y.flatMap((ly) =>
      bothFaces(new THREE.CircleGeometry(LENS_R, 18).translate(0, ly, HEAD_D / 2 + 0.004))
    )
  );
  const walkHousingGeo = new THREE.BoxGeometry(0.34, 0.4, 0.24);
  const walkPanelGeo = mergeGeometries(
    bothFaces(new THREE.PlaneGeometry(0.27, 0.31).translate(0, 0, 0.125))
  );

  // 1. Traffic Signals, Walk Boxes, and Street Sign Blades at every interior intersection
  const poleMatrices = [];
  const armMatrices = [];
  const yellowBoxMatrices = [];
  const aveLensMatrices = [];
  const streetLensMatrices = [];
  const streetBladeMatrices = [];
  const walkBoxMatrices = [];
  const audioSignals = [];
  const signalIntersections = [];

  const cornerOff = GRID.roadW * 0.5 + 1.4;
  for (let ai = 1; ai < ALL_AVENUES.length - 1; ai++) {
    for (let si = 1; si < ALL_STREETS.length - 1; si++) {
      const ave = ALL_AVENUES[ai];
      const st = ALL_STREETS[si];
      signalIntersections.push({ x: ave.x, z: st.z });

      const corners = [
        { sx: 1, sz: -1, armDir: -1 },
        { sx: -1, sz: 1, armDir: 1 },
      ];
      for (const c of corners) {
        const px = ave.x + c.sx * cornerOff;
        const pz = st.z + c.sz * cornerOff;
        addFootprint(px, pz, 0.5, 0.5, true);

        dummy.position.set(px, 3.3, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.14, 6.4, 0.14);
        dummy.updateMatrix();
        poleMatrices.push(dummy.matrix.clone());

        dummy.position.set(px + c.armDir * 0.68, 4.65, pz);
        dummy.scale.set(1.38, 0.34, 0.08);
        dummy.updateMatrix();
        streetBladeMatrices.push(dummy.matrix.clone());

        dummy.position.set(px + c.armDir * 0.24, 3.15, pz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        walkBoxMatrices.push(dummy.matrix.clone());
        audioSignals.push({ x: dummy.position.x, y: dummy.position.y, z: dummy.position.z, isAvenue: true });

        dummy.position.set(px + c.armDir * 3.25, 6.1, pz);
        dummy.scale.set(6.5, 0.11, 0.11);
        dummy.updateMatrix();
        armMatrices.push(dummy.matrix.clone());

        for (const armDist of [3.1, 5.5]) {
          dummy.position.set(px + c.armDir * armDist, 5.42, pz);
          dummy.rotation.set(0, armDist < 4.0 ? 0 : Math.PI / 2, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          yellowBoxMatrices.push(dummy.matrix.clone());
          (armDist < 4.0 ? aveLensMatrices : streetLensMatrices).push(dummy.matrix.clone());
        }
        dummy.rotation.set(0, 0, 0);
      }
    }
  }

  function addInstanced(parent, geo, mat, matrices, castShadow = true) {
    if (!matrices.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    if (castShadow && !mat.isMeshBasicMaterial && !mat.transparent) {
      inst.castShadow = true;
      inst.receiveShadow = true;
    }
    for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
    inst.instanceMatrix.needsUpdate = true;
    parent.add(inst);
    return inst;
  }

  addInstanced(signalsGroup, unitCyl, poleMetalMat, poleMatrices);
  addInstanced(signalsGroup, unitBox, poleMetalMat, armMatrices);
  addInstanced(signalsGroup, signalHousingGeo, signalHousingMat, yellowBoxMatrices);
  addInstanced(signalsGroup, signalLensGeo, aveSignalLensMat, aveLensMatrices, false);
  addInstanced(signalsGroup, signalLensGeo, streetSignalLensMat, streetLensMatrices, false);
  addInstanced(signalsGroup, unitBox, streetBladeMat, streetBladeMatrices);
  addInstanced(signalsGroup, walkHousingGeo, signalHousingMat, walkBoxMatrices);
  addInstanced(signalsGroup, walkPanelGeo, walkSignalGlow, walkBoxMatrices, false);

  // 2. Fire Hydrants, USPS Mailboxes, and Stainless-Steel Food Carts on blocks
  const blockHalf = (GRID.pitch - GRID.roadW) / 2;
  const hydrantGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.11, 0.14, 0.56, 8).translate(0, 0.28, 0),
    new THREE.SphereGeometry(0.125, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(0, 0.56, 0),
    new THREE.CylinderGeometry(0.055, 0.055, 0.34, 6).rotateZ(Math.PI / 2).translate(0, 0.42, 0),
  ]);
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xb8241e, roughness: 0.42, metalness: 0.35 });
  const mailboxGeo = mergeGeometries([
    new THREE.BoxGeometry(0.46, 0.72, 0.46).translate(0, 0.36, 0),
    new THREE.CylinderGeometry(0.23, 0.23, 0.46, 8, 1, false, 0, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateY(Math.PI / 2)
      .translate(0, 0.72, 0),
  ]);
  const mailboxMat = new THREE.MeshStandardMaterial({ color: 0x183c7a, roughness: 0.45, metalness: 0.28 });

  const hydrantMatrices = [];
  const mailboxMatrices = [];
  const cartTransforms = [];

  for (const b of layout.blocks || []) {
    const h = hashPos(b.cx, 0, b.cz);
    const curb = blockHalf - 1.1;
    // Hydrant near mid-block curb
    if (h > 0.35) {
      const side = h > 0.68 ? 1 : -1;
      const hx = b.cx + side * curb;
      const hz = b.cz + (hashPos(b.cz, 2, b.cx) - 0.5) * 18;
      dummy.position.set(hx, 0.16, hz);
      dummy.rotation.set(0, side > 0 ? 0 : Math.PI, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hydrantMatrices.push(dummy.matrix.clone());
      addFootprint(hx, hz, 0.5, 0.5, true);
    }
    // USPS Mailbox near corner
    if (h < 0.48 && !b.isPark) {
      const mx = b.cx - blockHalf + 4.8;
      const mz = b.cz + blockHalf - 1.5;
      dummy.position.set(mx, 0.16, mz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mailboxMatrices.push(dummy.matrix.clone());
      addFootprint(mx, mz, 0.7, 0.7, true);
    }
    // Halal food cart at park corners
    if (b.isPark) {
      const cx = b.cx + blockHalf - 5.5;
      const cz = b.cz + blockHalf - 4.2;
      cartTransforms.push({ x: cx, y: 0.16, z: cz, rotY: 0 });
      addFootprint(cx, cz, 2.8, 1.8, true);
    }
  }

  addInstanced(propsGroup, hydrantGeo, hydrantMat, hydrantMatrices);
  addInstanced(propsGroup, mailboxGeo, mailboxMat, mailboxMatrices);

  if (cartTransforms.length) {
    const cartParts = createFoodCartParts();
    for (const part of cartParts) {
      const inst = new THREE.InstancedMesh(part.geometry, part.material, cartTransforms.length);
      inst.castShadow = part.castShadow !== false;
      inst.receiveShadow = true;
      for (let i = 0; i < cartTransforms.length; i++) {
        const ct = cartTransforms[i];
        dummy.position.set(ct.x, ct.y, ct.z);
        dummy.rotation.set(0, ct.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      propsGroup.add(inst);
    }
  }

  // 3. Procedural Leaf-Atlas Trees on parks and block sidewalks (strictly clear of buildings & roadways)
  const treeSites = [];
  for (const b of layout.blocks || []) {
    if (b.isPark) {
      // Ring of lush trees inside each park block, keeping center lawn clear
      const offsets = [-21, -7, 7, 21];
      for (const ox of offsets) {
        for (const oz of offsets) {
          if (Math.abs(ox) < 10 && Math.abs(oz) < 10) continue; // Keep center park clearing open
          const jx = (hashPos(b.cx + ox, 1, b.cz + oz) - 0.5) * 3.0;
          const jz = (hashPos(b.cx + ox, 2, b.cz + oz) - 0.5) * 3.0;
          const sp = Math.floor(hashPos(b.cx + ox, 3, b.cz + oz) * 3) % 3;
          treeSites.push({
            x: b.cx + ox + jx,
            y: 0.16,
            z: b.cz + oz + jz,
            scale: 0.8 + hashPos(b.cx + ox, 4, b.cz + oz) * 0.3,
            species: sp,
            tier: 0,
          });
        }
      }
    } else {
      // Street-side trees recessed slightly from corners (safe outside intersections & building walls)
      const edge = blockHalf - 1.6;
      const slots = [
        [b.cx + edge, b.cz - 13],
        [b.cx + edge, b.cz + 13],
        [b.cx - edge, b.cz - 13],
        [b.cx - edge, b.cz + 13],
        [b.cx - 13, b.cz + edge],
        [b.cx + 13, b.cz + edge],
      ];
      for (const [tx, tz] of slots) {
        const h = hashPos(tx, 5, tz);
        if (h < 0.45) continue;
        treeSites.push({
          x: tx,
          y: 0.16,
          z: tz,
          scale: 0.68 + h * 0.22,
          species: h > 0.72 ? 1 : 0,
          tier: 1,
        });
      }
    }
  }

  const treeField = createTreeField(scene, treeSites, colliders);
  group.add(treeField.group);

  for (const s of treeField.sites) {
    addFootprint(s.x, s.z, 0.9, 0.9, true);
  }

  function update(camera, elapsed = null) {
    if (elapsed !== null) {
      signalClock.value = elapsed;
    } else if (cityUniforms && cityUniforms.uTime) {
      signalClock.value = cityUniforms.uTime.value;
    }
    if (camera) {
      treeField.update(camera.position);
    }
  }

  function setVisible({ signals = true, props = true, trees = true } = {}) {
    signalsGroup.visible = !!signals;
    propsGroup.visible = !!props;
    treeField.group.visible = !!trees;
  }

  scene.add(group);
  return {
    group,
    footprints,
    signalClock,
    signalIntersections,
    audioSignals,
    treeField,
    update,
    setVisible,
  };
}

export { buildStreetDetails };

