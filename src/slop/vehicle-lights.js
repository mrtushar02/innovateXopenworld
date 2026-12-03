// Vehicle headlight pool & beam placement (WebGL2 forward-safe additive beams & ground pools)
import * as THREE from './three-bridge.js';

const HEADLIGHTS = {
  color: 0xfff8ec,
  intensity: 14,
  busIntensity: 18,
  distance: 38,
  angle: 0.36,
  penumbra: 0.85,
  decay: 1.6,
  pitch: 0.145,
  toeOut: 0.005,
  noseOffset: 0.08,
};

let sharedBeamTex = null;
let sharedBeamGeo = null;

function getBeamTexture() {
  if (sharedBeamTex) return sharedBeamTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0.0, 'rgba(255, 248, 224, 0.55)');
  grad.addColorStop(0.28, 'rgba(255, 246, 215, 0.28)');
  grad.addColorStop(0.7, 'rgba(255, 244, 210, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 244, 210, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(28, 128);
  ctx.lineTo(36, 128);
  ctx.lineTo(62, 0);
  ctx.lineTo(2, 0);
  ctx.closePath();
  ctx.fill();
  sharedBeamTex = new THREE.CanvasTexture(canvas);
  sharedBeamTex.colorSpace = THREE.SRGBColorSpace;
  return sharedBeamTex;
}

function getBeamGeo() {
  if (sharedBeamGeo) return sharedBeamGeo;
  sharedBeamGeo = new THREE.PlaneGeometry(1, 1);
  sharedBeamGeo.rotateX(-Math.PI * 0.5);
  sharedBeamGeo.translate(0, 0.03, 0.5);
  return sharedBeamGeo;
}

const _beamDir = new THREE.Vector3();
const _beamUp = new THREE.Vector3(0, 1, 0);
const _beamQuat = new THREE.Quaternion();
const _beamFwd = new THREE.Vector3(0, 0, 1);

function createVehicleHeadlight(colorHex = HEADLIGHTS.color) {
  const beam = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    map: getBeamTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(getBeamGeo(), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 995;
  beam.add(mesh);

  beam.target = new THREE.Object3D();
  beam.color = mat.color;
  beam.visible = false;

  let _intensity = 0;
  let _distance = HEADLIGHTS.distance;
  Object.defineProperty(beam, 'intensity', {
    get: () => _intensity,
    set: (v) => {
      _intensity = Number(v) || 0;
      const op = Math.max(0, Math.min(0.45, (_intensity / 18) * 0.34));
      mat.opacity = op;
      beam.visible = op > 0.004;
    },
  });
  Object.defineProperty(beam, 'distance', {
    get: () => _distance,
    set: (v) => {
      _distance = Math.max(2, Number(v) || HEADLIGHTS.distance);
      const len = Math.min(18, _distance * 0.44);
      const wid = Math.max(1.8, len * 0.38);
      mesh.scale.set(wid, 1, len);
    },
  });
  beam.distance = HEADLIGHTS.distance;
  beam.position.set(0, -1000, 0);
  return beam;
}

function createHeadlightPool(group, size) {
  const pool = [];
  for (let i = 0; i < size; i++) {
    const spot = createVehicleHeadlight();
    spot.position.set(0, -1000, 0);
    spot.target.position.set(0, -1001, 0);
    group.add(spot);
    pool.push(spot);
  }
  return pool;
}

function parkHeadlights(pool, from) {
  for (let i = from; i < pool.length; i++) {
    pool[i].intensity = 0;
    pool[i].position.set(0, -1000, 0);
  }
}

function headlightBeamScale(glow) {
  return Math.max(0.0, Math.min(1.28, (glow - 0.55) * 1.45));
}

function headlightDistance(distance, ahead) {
  return distance + Math.max(0, 5.0 - ahead) * 3.2;
}

function placeVehicleHeadlight(spot, spec, side, matrix = null) {
  const x = side * spec.headlight[0];
  const y = spec.headlight[1];
  const z = spec.zFront + HEADLIGHTS.noseOffset;
  const aim = 10;
  spot.position.set(x, y, z);
  spot.target.position.set(
    x + side * aim * HEADLIGHTS.toeOut,
    y - aim * Math.tan(HEADLIGHTS.pitch),
    z + aim,
  );
  if (matrix) {
    spot.position.applyMatrix4(matrix);
    spot.target.position.applyMatrix4(matrix);
  }
  spot.position.y = Math.max(0.05, Math.min(spot.position.y, 0.25));
  _beamDir.subVectors(spot.target.position, spot.position);
  _beamDir.y = 0;
  if (_beamDir.lengthSq() > 1e-6) {
    _beamDir.normalize();
    _beamQuat.setFromUnitVectors(_beamFwd, _beamDir);
    spot.quaternion.copy(_beamQuat);
  }
}

export {
  HEADLIGHTS,
  createVehicleHeadlight,
  placeVehicleHeadlight,
  createHeadlightPool,
  parkHeadlights,
  headlightBeamScale,
  headlightDistance,
};
