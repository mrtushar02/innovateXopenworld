import path from 'node:path';

export const ALLOWED_STATIC_DIRS = ['/assets', '/draco', '/hdri', '/models', '/src'];

export const ALLOWED_ROOT_FILES = new Set([
  '/index.html',
  '/nx.png',
  '/ny.png',
  '/nz.png',
  '/px.png',
  '/py.png',
  '/pz.png',
]);

export const MIME_OVERRIDES = {
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.hdr': 'application/octet-stream',
};

export function normalizeUrlPath(rawPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(rawPath || '/');
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) {
    return null;
  }
  const normalized = path.posix.normalize(decoded);
  if (!normalized.startsWith('/') || normalized.includes('..')) {
    return null;
  }
  return normalized;
}

export function isAllowedStaticPath(rawPath) {
  const normalized = normalizeUrlPath(rawPath);
  if (!normalized) {
    return false;
  }
  if (ALLOWED_ROOT_FILES.has(normalized)) {
    return true;
  }
  return ALLOWED_STATIC_DIRS.some(
    (dir) => normalized.startsWith(`${dir}/`) && !normalized.includes('/.'),
  );
}

export function getMimeOverride(filePath) {
  const ext = path.extname(filePath || '').toLowerCase();
  return MIME_OVERRIDES[ext] || null;
}

export function isSpaRoute(rawPath) {
  const normalized = normalizeUrlPath(rawPath);
  if (!normalized) {
    return false;
  }
  if (normalized === '/') {
    return true;
  }
  if (normalized.startsWith('/.')) {
    return false;
  }
  const lastSegment = normalized.slice(normalized.lastIndexOf('/') + 1);
  return lastSegment.length > 0 && !lastSegment.includes('.');
}
