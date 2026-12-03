// Bridges Three.js r169 from the main bundle (window.__IX_THREE) and provides mergeGeometries / mergeVertices
// for all imported slop-newyork modules.

const T = globalThis.__IX_THREE || {};

export const {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  ClampToEdgeWrapping,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FloatType,
  FrontSide,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  NoColorSpace,
  NormalBlending,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  RingGeometry,
  SRGBColorSpace,
  ShaderMaterial,
  Shape,
  ShapeUtils,
  SphereGeometry,
  SpotLight,
  Texture,
  TorusGeometry,
  Uint16BufferAttribute,
  Uint32BufferAttribute,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
} = T;

export function mergeGeometries(geometries, useGroups = false) {
  if (typeof globalThis.__IX_MERGE_GEOMETRIES === 'function') {
    return globalThis.__IX_MERGE_GEOMETRIES(geometries, useGroups);
  }
  return geometries[0] || null;
}

function remapAttribute(attribute, sourceIndices, buffers = new Map()) {
  const interleaved = attribute.isInterleavedBufferAttribute;
  const source = interleaved ? attribute.data : attribute;
  const stride = interleaved ? source.stride : attribute.itemSize;
  let data = interleaved ? buffers.get(source) : undefined;

  if (data === undefined) {
    const array = new source.array.constructor(sourceIndices.length * stride);
    for (let i = 0; i < sourceIndices.length; i++) {
      for (let j = 0; j < stride; j++) array[i * stride + j] = source.array[sourceIndices[i] * stride + j];
    }
    data = interleaved
      ? new source.constructor(array, stride, source.meshPerAttribute)
      : new attribute.constructor(array, attribute.itemSize, attribute.normalized, attribute.meshPerAttribute);
    data.setUsage(source.usage);
    if (interleaved) buffers.set(source, data);
  }

  return interleaved
    ? new attribute.constructor(data, attribute.itemSize, attribute.offset, attribute.normalized)
    : data;
}

export function mergeVertices(geometry, tolerance = 1e-4) {
  tolerance = Math.max(tolerance, Number.EPSILON);
  const hashToIndex = {};
  const indices = geometry.getIndex();
  const positions = geometry.getAttribute('position');
  const vertexCount = indices ? indices.count : positions.count;
  let nextIndex = 0;
  const attributeNames = Object.keys(geometry.attributes);
  const sourceIndices = [];
  const buffers = new Map();
  const newIndices = [];
  const getters = ['getX', 'getY', 'getZ', 'getW'];

  const halfTolerance = tolerance * 0.5;
  const exponent = Math.log10(1 / tolerance);
  const hashMultiplier = Math.pow(10, exponent);
  const hashAdditive = halfTolerance * hashMultiplier;

  for (let i = 0; i < vertexCount; i++) {
    const index = indices ? indices.getX(i) : i;
    let hash = '';
    for (let j = 0, l = attributeNames.length; j < l; j++) {
      const name = attributeNames[j];
      const attribute = geometry.getAttribute(name);
      const itemSize = attribute.itemSize;
      for (let k = 0; k < itemSize; k++) {
        hash += `${Math.trunc(attribute[getters[k]](index) * hashMultiplier + hashAdditive)},`;
      }
    }
    if (hash in hashToIndex) {
      newIndices.push(hashToIndex[hash]);
    } else {
      sourceIndices.push(index);
      hashToIndex[hash] = nextIndex;
      newIndices.push(nextIndex);
      nextIndex++;
    }
  }

  const result = geometry.clone();
  for (const name in geometry.attributes) {
    result.setAttribute(name, remapAttribute(geometry.attributes[name], sourceIndices, buffers));
  }
  for (const name in geometry.morphAttributes) {
    result.morphAttributes[name] = geometry.morphAttributes[name].map((attribute) =>
      remapAttribute(attribute, sourceIndices, buffers),
    );
  }
  result.setIndex(newIndices);
  return result;
}

