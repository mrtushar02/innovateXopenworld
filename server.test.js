import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMimeOverride,
  isAllowedStaticPath,
  isSpaRoute,
  normalizeUrlPath,
} from './server-utils.js';

test('allows expected static bundle and 3D asset paths', () => {
  assert.equal(isAllowedStaticPath('/index.html'), true);
  assert.equal(isAllowedStaticPath('/assets/index-BVGkoiR5.js'), true);
  assert.equal(isAllowedStaticPath('/assets/index-DGwGU3F3.css'), true);
  assert.equal(isAllowedStaticPath('/draco/draco_decoder.wasm'), true);
  assert.equal(isAllowedStaticPath('/hdri/blouberg_sunrise_2_1k.hdr'), true);
  assert.equal(isAllowedStaticPath('/models/hero-car.glb'), true);
  assert.equal(isAllowedStaticPath('/models/landmarks/giet-campus.glb'), true);
  assert.equal(isAllowedStaticPath('/src/slop/slopManager.js'), true);
  assert.equal(isAllowedStaticPath('/nx.png'), true);
});

test('blocks server files, package manifests, dotfiles, and traversal', () => {
  assert.equal(isAllowedStaticPath('/server.js'), false);
  assert.equal(isAllowedStaticPath('/package.json'), false);
  assert.equal(isAllowedStaticPath('/node_modules/express/index.js'), false);
  assert.equal(isAllowedStaticPath('/.gitignore'), false);
  assert.equal(isAllowedStaticPath('/.env'), false);
  assert.equal(isAllowedStaticPath('/models/../../package.json'), false);
  assert.equal(isAllowedStaticPath('/assets/%2e%2e/server.js'), false);
});

test('identifies SPA routes vs file paths accurately', () => {
  assert.equal(isSpaRoute('/'), true);
  assert.equal(isSpaRoute('/events'), true);
  assert.equal(isSpaRoute('/tracks/ai'), true);
  assert.equal(isSpaRoute('/server.js'), false);
  assert.equal(isSpaRoute('/package.json'), false);
  assert.equal(isSpaRoute('/missing.glb'), false);
  assert.equal(isSpaRoute('/.env'), false);
});

test('maps 3D and WebAssembly MIME overrides', () => {
  assert.equal(getMimeOverride('/models/hero-car.glb'), 'model/gltf-binary');
  assert.equal(getMimeOverride('/draco/draco_decoder.wasm'), 'application/wasm');
  assert.equal(getMimeOverride('/hdri/venice_sunset_1k.hdr'), 'application/octet-stream');
  assert.equal(getMimeOverride('/assets/index.js'), null);
});

test('rejects malformed encodings and backslashes', () => {
  assert.equal(normalizeUrlPath('/%E0%A4%A'), null);
  assert.equal(normalizeUrlPath('/assets\\server.js'), null);
});
