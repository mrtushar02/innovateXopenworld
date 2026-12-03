import {
  ALL_AVENUES,
  ALL_STREETS,
  GRID,
  ISLAND_BOUNDS,
  getCityLayout,
  getLandmarks,
  getLocationLabel,
} from './city-config.js';

// Interactive Radar Minimap & Full-Screen Street Atlas UI modeled on slop-newyork's nyc-map.js,
// tailored to INNOVATEX 6.0's 10x10 city blocks, ocean coast, 5 landmarks, traffic & NYPD police units.

const MAP_PALETTE = {
  water: '#0c192b',
  beach: '#5f523a',
  roadbed: '#1a202c',
  block: '#252d3c',
  blockEdge: '#344056',
  park: '#1b3e2b',
  parkEdge: '#27593d',
  buildingLow: '#313b4e',
  buildingMid: '#3d4960',
  buildingTall: '#4d5d7a',
  roadLine: '#4a5568',
  route: '#38bdf8',
  waypoint: '#f59e0b',
  text: '#e2e8f0',
  textMuted: '#94a3b8',
};

const RADAR_SCALE = 0.72;
const MIN_ZOOM = 0.32;
const MAX_ZOOM = 4.2;

export class NYCMapSystem {
  constructor({ controllerManager, cameraSystem, trafficSystem = null, cityRaw = null, onTeleport = null, onToggle = null }) {
    this.controllerManager = controllerManager;
    this.cameraSystem = cameraSystem;
    this.trafficSystem = trafficSystem;
    this.layout = getCityLayout(cityRaw);
    this.landmarks = getLandmarks();
    this.onTeleport = onTeleport;
    this.onToggle = onToggle;

    this.isFullMapOpen = false;
    this.viewCenterX = 0;
    this.viewCenterZ = 0;
    this.viewZoom = 0.78;
    this.miniScale = RADAR_SCALE;
    this.waypoint = null;
    this.searchQuery = '';
    this.isPanning = false;
    this.dragMoved = false;
    this.panStart = { x: 0, y: 0, cx: 0, cz: 0 };

    this._ensureDom();
    this._bindEvents();
  }

  _ensureDom() {
    const staleCard = document.getElementById('minimap-card');
    if (staleCard) staleCard.remove();

    let modal = document.getElementById('fullmap-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'fullmap-modal';
      modal.className = 'hidden';
      modal.innerHTML = `
        <div id="fullmap-panel">
          <div id="fullmap-header">
            <div class="fullmap-title-wrap">
              <strong>INNOVATEX STREET ATLAS</strong>
              <span id="fullmap-counts">${ALL_AVENUES.length + ALL_STREETS.length} corridors · ${this.layout.blocks.length} blocks · ${(this.layout.buildings || []).length} buildings</span>
            </div>
            <input id="fullmap-search" type="search" placeholder="Search streets, avenues, or landmarks…" autocomplete="off" />
            <div class="fullmap-actions">
              <button type="button" id="map-zoom-in" title="Zoom In">+</button>
              <button type="button" id="map-zoom-out" title="Zoom Out">−</button>
              <button type="button" id="map-center-player" title="Center on Player">Locate</button>
              <button type="button" id="map-view-all" title="Fit Entire City">Fit All</button>
              <button type="button" id="close-fullmap-btn" title="Close (TAB / Esc)">✕</button>
            </div>
          </div>
          <div id="fullmap-canvas-wrap">
            <canvas id="fullmap-canvas"></canvas>
            <div id="fullmap-search-results"></div>
          </div>
          <div id="fullmap-footer">
            <span id="fullmap-player-info">Click map to set GPS route · Double-click anywhere to Teleport</span>
            <span id="fullmap-hover-info">X: 0 · Z: 0</span>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    this.miniCard = null;
    this.miniCanvas = null;
    this.miniCtx = null;
    this.elMiniStreet = null;

    this.modal = modal;
    this.fullCanvas = document.getElementById('fullmap-canvas');
    this.fullCanvasWrap = document.getElementById('fullmap-canvas-wrap');
    this.fullCtx = this.fullCanvas ? this.fullCanvas.getContext('2d') : null;
    this.elSearch = document.getElementById('fullmap-search');
    this.elSearchResults = document.getElementById('fullmap-search-results');
    this.elHover = document.getElementById('fullmap-hover-info');
    this.elPlayer = document.getElementById('fullmap-player-info');
  }

  _bindEvents() {
    this.miniCard?.addEventListener('click', () => this.toggleFullMap(true));
    document.getElementById('close-fullmap-btn')?.addEventListener('click', () => this.toggleFullMap(false));
    document.getElementById('map-zoom-in')?.addEventListener('click', () => {
      this.viewZoom = Math.min(MAX_ZOOM, this.viewZoom * 1.35);
      this.renderFullMap();
    });
    document.getElementById('map-zoom-out')?.addEventListener('click', () => {
      this.viewZoom = Math.max(MIN_ZOOM, this.viewZoom / 1.35);
      this.renderFullMap();
    });
    document.getElementById('map-center-player')?.addEventListener('click', () => {
      const ent = this.controllerManager?.getActiveEntity?.();
      if (ent) {
        this.viewCenterX = ent.position.x;
        this.viewCenterZ = ent.position.z;
        this.renderFullMap();
      }
    });
    document.getElementById('map-view-all')?.addEventListener('click', () => {
      this.viewCenterX = 0;
      this.viewCenterZ = 0;
      this.viewZoom = 0.72;
      this.renderFullMap();
    });

    this.elSearch?.addEventListener('input', () => {
      this.searchQuery = this.elSearch.value.trim().toLowerCase();
      this._renderSearchResults();
      this.renderFullMap();
    });

    const canvas = this.fullCanvas;
    if (canvas) {
      canvas.addEventListener('pointerdown', (e) => {
        this.isPanning = true;
        this.dragMoved = false;
        this.panStart = { x: e.clientX, y: e.clientY, cx: this.viewCenterX, cz: this.viewCenterZ };
        canvas.setPointerCapture?.(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        const world = this._screenToWorld(e.clientX, e.clientY);
        if (this.elHover && world) {
          this.elHover.textContent = `X: ${Math.round(world.x)}m · Z: ${Math.round(world.z)}m · ${getLocationLabel(world.x, world.z)}`;
        }
        if (!this.isPanning) return;
        const dx = e.clientX - this.panStart.x;
        const dy = e.clientY - this.panStart.y;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.viewCenterX = this.panStart.cx - dx / this.viewZoom;
        this.viewCenterZ = this.panStart.cz - dy / this.viewZoom;
        this.renderFullMap();
      });
      canvas.addEventListener('pointerup', (e) => {
        if (!this.isPanning) return;
        this.isPanning = false;
        if (!this.dragMoved) {
          const world = this._screenToWorld(e.clientX, e.clientY);
          if (world) {
            this.waypoint = { x: world.x, z: world.z, name: getLocationLabel(world.x, world.z) };
            this.renderFullMap();
          }
        }
      });
      canvas.addEventListener('dblclick', (e) => {
        const world = this._screenToWorld(e.clientX, e.clientY);
        if (world && this.onTeleport) {
          this.onTeleport(world.x, world.z);
          this.toggleFullMap(false);
        }
      });
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        this.viewZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.viewZoom * factor));
        this.renderFullMap();
      }, { passive: false });
    }
  }

  _screenToWorld(clientX, clientY) {
    if (!this.fullCanvas) return null;
    const rect = this.fullCanvas.getBoundingClientRect();
    const sx = clientX - rect.left - rect.width * 0.5;
    const sy = clientY - rect.top - rect.height * 0.5;
    return {
      x: this.viewCenterX + sx / this.viewZoom,
      z: this.viewCenterZ + sy / this.viewZoom,
    };
  }

  _renderSearchResults() {
    if (!this.elSearchResults) return;
    const q = this.searchQuery;
    if (!q) {
      this.elSearchResults.innerHTML = '';
      this.elSearchResults.style.display = 'none';
      return;
    }
    const items = [];
    for (const lm of this.landmarks) {
      if (lm.name.toLowerCase().includes(q) || lm.short.toLowerCase().includes(q)) {
        items.push({ label: `${lm.name} (${lm.short})`, x: lm.x, z: lm.z, kind: 'Landmark' });
      }
    }
    for (const a of ALL_AVENUES) {
      if (a.name.toLowerCase().includes(q) || a.short.toLowerCase().includes(q)) {
        items.push({ label: a.name, x: a.x, z: 0, kind: 'Avenue' });
      }
    }
    for (const s of ALL_STREETS) {
      if (s.name.toLowerCase().includes(q) || s.short.toLowerCase().includes(q)) {
        items.push({ label: s.name, x: 0, z: s.z, kind: 'Street' });
      }
    }

    if (!items.length) {
      this.elSearchResults.innerHTML = '<div class="atlas-item">No matching street or landmark</div>';
      this.elSearchResults.style.display = 'block';
      return;
    }

    this.elSearchResults.innerHTML = '';
    items.slice(0, 8).forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atlas-item';
      btn.textContent = `${item.kind}: ${item.label}`;
      btn.addEventListener('click', () => {
        this.viewCenterX = item.x;
        this.viewCenterZ = item.z;
        this.viewZoom = 1.65;
        this.waypoint = { x: item.x, z: item.z, name: item.label };
        this.elSearchResults.style.display = 'none';
        if (this.onTeleport) {
          this.onTeleport(item.x, item.z);
          this.toggleFullMap(false);
        } else {
          this.renderFullMap();
        }
      });
      this.elSearchResults.appendChild(btn);
    });
    this.elSearchResults.style.display = 'block';
  }

  toggleFullMap(force) {
    const next = typeof force === 'boolean' ? force : !this.isFullMapOpen;
    this.isFullMapOpen = next;
    if (this.modal) {
      this.modal.classList.toggle('hidden', !next);
    }
    if (next) {
      const ent = this.controllerManager?.getActiveEntity?.();
      if (ent) {
        this.viewCenterX = ent.position.x;
        this.viewCenterZ = ent.position.z;
      }
      this.renderFullMap();
    }
    if (this.onToggle) this.onToggle(next);
  }

  setHudVisible(visible) {
    if (this.miniCard) {
      this.miniCard.style.display = visible ? '' : 'none';
    }
    if (!visible && this.isFullMapOpen) {
      this.toggleFullMap(false);
    }
  }

  _drawMapScene(ctx, cx, cz, scale, w, h, detailed) {
    ctx.fillStyle = MAP_PALETTE.water;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cz);

    // Harbor Beach strip east of Manhattan-style grid (x > 368..435)
    ctx.fillStyle = MAP_PALETTE.beach;
    ctx.fillRect(368, -400, 68, 800);

    // City asphalt deck
    const span = ISLAND_BOUNDS.eastX - ISLAND_BOUNDS.westX + GRID.roadW;
    ctx.fillStyle = MAP_PALETTE.roadbed;
    ctx.fillRect(
      ISLAND_BOUNDS.westX - GRID.roadW * 0.5,
      ISLAND_BOUNDS.minZ - GRID.roadW * 0.5,
      span,
      ISLAND_BOUNDS.maxZ - ISLAND_BOUNDS.minZ + GRID.roadW
    );

    // City blocks & parks
    const blockHalf = (GRID.pitch - GRID.roadW) / 2;
    for (const b of this.layout.blocks) {
      ctx.fillStyle = b.isPark ? MAP_PALETTE.park : MAP_PALETTE.block;
      ctx.strokeStyle = b.isPark ? MAP_PALETTE.parkEdge : MAP_PALETTE.blockEdge;
      ctx.lineWidth = 1.2 / scale;
      ctx.fillRect(b.cx - blockHalf, b.cz - blockHalf, blockHalf * 2, blockHalf * 2);
      ctx.strokeRect(b.cx - blockHalf, b.cz - blockHalf, blockHalf * 2, blockHalf * 2);
    }

    // Building footprints colored by height
    for (const b of this.layout.buildings || []) {
      const bw = b.w || 10;
      const bd = b.d || 10;
      const bh = b.h || 20;
      ctx.fillStyle = bh > 65 ? MAP_PALETTE.buildingTall : bh > 35 ? MAP_PALETTE.buildingMid : MAP_PALETTE.buildingLow;
      ctx.fillRect(b.x - bw * 0.5, b.z - bd * 0.5, bw, bd);
    }

    // Active AI traffic & NYPD cruisers
    if (this.trafficSystem) {
      const cars = this.trafficSystem.cars || [];
      for (let i = 0; i < cars.length; i++) {
        const c = cars[i];
        if (!c.edge) continue;
        ctx.fillStyle = c.isPolice ? '#38bdf8' : c.bodyType === 'taxi' ? '#facc15' : '#cbd5e1';
        ctx.beginPath();
        ctx.arc(c.x, c.z, c.isPolice ? 3.2 / scale : 2.1 / scale, 0, Math.PI * 2);
        ctx.fill();
      }
      const buses = this.trafficSystem.buses || [];
      for (let i = 0; i < buses.length; i++) {
        const b = buses[i];
        if (!b.edge) continue;
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(b.x - 2.6 / scale, b.z - 2.6 / scale, 5.2 / scale, 5.2 / scale);
      }
    }

    // Street & avenue names on full map
    if (detailed && scale > 0.45) {
      ctx.font = `600 ${Math.max(8, 11 / scale)}px Inter, sans-serif`;
      ctx.fillStyle = MAP_PALETTE.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const a of ALL_AVENUES) {
        ctx.fillText(a.short, a.x, -380);
      }
      for (const s of ALL_STREETS) {
        ctx.fillText(s.short, -385, s.z);
      }
    }

    // Landmarks
    for (const lm of this.landmarks) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lm.x, lm.z, (detailed ? 6 : 4) / scale, 0, Math.PI * 2);
      ctx.fill();
      if (detailed) {
        ctx.font = `700 ${11 / scale}px Inter, sans-serif`;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(lm.short, lm.x + 8 / scale, lm.z);
      }
    }

    // GPS Route to Waypoint
    const ent = this.controllerManager?.getActiveEntity?.();
    if (this.waypoint && ent) {
      ctx.strokeStyle = MAP_PALETTE.route;
      ctx.lineWidth = 2.6 / scale;
      ctx.setLineDash([6 / scale, 4 / scale]);
      ctx.beginPath();
      ctx.moveTo(ent.position.x, ent.position.z);
      ctx.lineTo(this.waypoint.x, this.waypoint.z);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = MAP_PALETTE.waypoint;
      ctx.beginPath();
      ctx.arc(this.waypoint.x, this.waypoint.z, 5.5 / scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player heading arrow + camera cone
    if (ent) {
      const px = ent.position.x;
      const pz = ent.position.z;
      const look = this.cameraSystem?.currentLookAt;
      const eye = this.cameraSystem?.currentPos;
      const camYaw = look && eye ? Math.atan2(look.x - eye.x, look.z - eye.z) : ent.heading;

      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-camYaw);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 28 / scale, Math.PI * 0.5 - 0.42, Math.PI * 0.5 + 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-ent.heading + Math.PI);
      const r = (detailed ? 8.5 : 6.5) / scale;
      ctx.fillStyle = '#ff3b5c';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 / scale;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.lineTo(r * 0.85, r);
      ctx.lineTo(0, r * 0.45);
      ctx.lineTo(-r * 0.85, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  renderFullMap() {
    if (!this.fullCtx || !this.fullCanvas || !this.fullCanvasWrap) return;
    const w = this.fullCanvasWrap.clientWidth || 720;
    const h = this.fullCanvasWrap.clientHeight || 520;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.fullCanvas.width !== Math.round(w * dpr) || this.fullCanvas.height !== Math.round(h * dpr)) {
      this.fullCanvas.width = Math.round(w * dpr);
      this.fullCanvas.height = Math.round(h * dpr);
    }
    this.fullCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._drawMapScene(this.fullCtx, this.viewCenterX, this.viewCenterZ, this.viewZoom, w, h, true);
  }

  update() {
    const ent = this.controllerManager?.getActiveEntity?.();
    const elStreet = document.getElementById('ix-minimap-street');
    if (ent && elStreet) {
      elStreet.textContent = getLocationLabel(ent.position.x, ent.position.z);
    }

    if (this.isFullMapOpen) {
      this.renderFullMap();
      if (ent && this.elPlayer) {
        const kmh = Math.round(Math.abs(ent.speed || 0) * 3.6);
        this.elPlayer.textContent = `${getLocationLabel(ent.position.x, ent.position.z)} · ${kmh} km/h · Double-click anywhere to Teleport`;
      }
    }
  }
}

