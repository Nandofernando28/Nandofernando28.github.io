/** Lienzo infinito: estado de la cámara, física, bucle, intro, resize y pérdida de contexto. */
import { byId } from '../shared/dom';
import { clampSym, decayVelocity, drainSplit, type Vec2 } from '../shared/motion';
import { bindFieldInput } from './field-input';
import { createGlScene, type GlScene } from './gl-scene';
import { createHitLinks } from './hit-links';
import { createLabHover } from './hover';
import { computeTiles, modWrap } from './layout';
import type { LabPageData, Tile } from './types';

export interface FieldOptions {
  data: LabPageData;
  reduceMotion: boolean;
  isPanelOpen: () => boolean;
  /** Vista de lista: la lista tapa el lienzo y la rueda y las flechas son suyas. */
  isListView: () => boolean;
  onContextLost: () => void;
  openPiece: (index: number) => void;
}

const TEXTURE_TIMEOUT_MS = 1500; // La intro no espera más a las imágenes
/** El lienzo está diseñado sobre 1728 px y no se reduce por debajo de 900. */
const fieldScale = (viewW: number) => Math.max(viewW, 900) / 1728;

export type FieldEngine = ReturnType<typeof createEngine>;

function createEngine(scene: GlScene, { data, reduceMotion, isPanelOpen, onContextLost }: FieldOptions) {
  const rootEl = byId('lab-field-root', HTMLDivElement);
  const canvasEl = byId('lab-webgl-canvas', HTMLCanvasElement);
  const hitLayerEl = byId('lab-hit-layer', HTMLDivElement);
  const { certificates, cluster } = data;

  // Al abortar se desconectan todos los listeners del motor
  const abort = new AbortController();
  const { signal } = abort;

  const state = {
    camera: { x: 0, y: 0, vx: 0, vy: 0 },
    mode: 'idle' as 'idle' | 'drag' | 'momentum', // tipo del campo, no solo su valor inicial
    accumDx: 0,
    accumDy: 0,
    strength: { x: 0, y: 0 },
    hoverSplit: certificates.map((): Vec2 => ({ x: 0, y: 0 })),
    intro: reduceMotion ? 1 : 0, // 0 -> 1 en 0.8s
    viewW: window.innerWidth,
    viewH: window.innerHeight,
    scale: fieldScale(window.innerWidth),
  };

  let visibleTiles: Tile[] = [];
  const hover = createLabHover({ data, visibleTiles: () => visibleTiles, isPanelOpen });
  const syncHitLinks = createHitLinks(hitLayerEl, data);

  function render() {
    if (signal.aborted) return;
    const { viewW, viewH, scale, camera } = state;
    if (viewW <= 0 || viewH <= 0) return;

    const alpha = 1 - Math.pow(1 - state.intro, 3);
    const camPos = { x: camera.x, y: camera.y - 340 * (1 - alpha) };
    const strength = { x: state.strength.x, y: state.strength.y + 1.8 * (1 - alpha) };

    visibleTiles = computeTiles(data, camPos, viewW, viewH, scale);
    scene.draw({ viewW, viewH, strength, alpha, tiles: visibleTiles, hoverSplit: state.hoverSplit });
    syncHitLinks(visibleTiles);
    hover.update();
  }

  let raf: number | null = null;
  let lastTime = performance.now();
  let introStarted = false;

  function step(now: number) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 30);
    lastTime = now;
    const { camera, strength, mode } = state;

    if (mode === 'momentum') {
      const nextX = camera.x + camera.vx * dt;
      const nextY = camera.y + camera.vy * dt;
      state.accumDx += nextX - camera.x;
      state.accumDy += nextY - camera.y;
      camera.x = modWrap(nextX, cluster.w);
      camera.y = modWrap(nextY, cluster.h);
      camera.vx = decayVelocity(camera.vx, dt, 0.92);
      camera.vy = decayVelocity(camera.vy, dt, 0.92);
      if (Math.hypot(camera.vx, camera.vy) < 8) {
        camera.vx = 0;
        camera.vy = 0;
        state.mode = 'idle';
      }
    } else if (mode === 'drag') {
      camera.vx = decayVelocity(camera.vx, dt, 0.8);
      camera.vy = decayVelocity(camera.vy, dt, 0.8);
    }

    const mult = state.mode === 'drag' ? 12.5 : 1;
    // Con movimiento reducido no hay curvatura ni aberración
    const targetSx = reduceMotion ? 0 : clampSym(((state.accumDx * state.scale) / state.viewW) * mult, 1);
    const targetSy = reduceMotion ? 0 : clampSym(((state.accumDy * state.scale) / state.viewH) * mult, 1);
    state.accumDx = 0;
    state.accumDy = 0;
    strength.x += (targetSx - strength.x) * 0.15;
    strength.y += (targetSy - strength.y) * 0.15;

    let hasHoverSplit = false;
    state.hoverSplit = state.hoverSplit.map((split) => {
      const next = drainSplit(split, dt, 0.86, 0.0003);
      if (next.x !== 0 || next.y !== 0) hasHoverSplit = true;
      return next;
    });

    if (introStarted && state.intro < 1) {
      state.intro = Math.min(1, state.intro + dt / 0.8);
    }

    render();

    const strengthSettled = Math.abs(state.strength.x) < 0.002 && Math.abs(state.strength.y) < 0.002;
    if (state.mode === 'idle' && strengthSettled && !hasHoverSplit && (state.intro >= 1 || !introStarted)) {
      state.strength.x = 0;
      state.strength.y = 0;
      raf = null;
      return;
    }

    raf = requestAnimationFrame(step);
  }

  function ensureLoop() {
    if (signal.aborted) return;
    if (raf === null) {
      lastTime = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function startIntroIfReady() {
    window.whenLoaderDone(() => {
      if (introStarted) return;
      introStarted = true;
      ensureLoop();
    });
  }

  function resize() {
    const rect = rootEl.getBoundingClientRect();
    state.viewW = rect.width;
    state.viewH = rect.height;
    scene.resize(state.viewW, state.viewH);
    state.scale = fieldScale(state.viewW);
    render();
  }

  function start() {
    scene.loadTextures({ onAllSettled: startIntroIfReady, onTexture: render });
    setTimeout(startIntroIfReady, TEXTURE_TIMEOUT_MS);

    resize();
    window.addEventListener('resize', resize, { signal });

    // Pérdida de contexto: se detiene el motor y reaparece la lista (no se restaura)
    canvasEl.addEventListener('webglcontextlost', () => {
      abort.abort();
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
      hitLayerEl.replaceChildren();
      onContextLost();
    });
  }

  return {
    state,
    signal,
    abort,
    cluster,
    rootEl,
    hitLayerEl,
    hover,
    render,
    ensureLoop,
    start,
  };
}

/** Arranca el lienzo. null si no hay WebGL o fallan los shaders: queda la lista. */
export function initLabField(options: FieldOptions) {
  const scene = createGlScene(byId('lab-webgl-canvas', HTMLCanvasElement), options.data.certificates);
  if (!scene) return null;
  const engine = createEngine(scene, options);
  try {
    engine.start();
    bindFieldInput(engine, options);
  } catch (error) {
    engine.abort.abort(); // Un motor a medias no debe quedarse con la rueda
    throw error;
  }
  return { clearHover: engine.hover.clear };
}
