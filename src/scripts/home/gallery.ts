/** Carrusel de proyectos: estado, física y pintado. La entrada del usuario está en gallery-input.ts. */
import { byId } from '../shared/dom';
import { createHoverPill } from '../shared/hover-pill';
import { decayVelocity, type Vec2 } from '../shared/motion';
import { computeLayout, entranceOffset, MIN_SIDE_RATIO, loopRank, type GalleryBounds, type PlaneRect } from './gallery-layout';
import { bindGalleryInput } from './gallery-input';
import type { HomeProject, HomeStrings } from './types';

export interface GalleryOptions {
  projects: HomeProject[];
  strings: HomeStrings;
  reduceMotion: boolean;
  openProject: (index: number) => void;
  /** Con un diálogo abierto las flechas no mueven el carrusel. */
  isBlocked: () => boolean;
}

const SNAP_DURATION = 0.5; // Tras inercia o clic en una tarjeta

export type GalleryEngine = ReturnType<typeof createGalleryEngine>;

function createGalleryEngine({ projects, strings, reduceMotion }: GalleryOptions) {
  const boundsEl = byId('gallery-bounds', HTMLDivElement);
  const gutterProbe = byId('gutter-probe', HTMLDivElement);
  const planeEls = Array.from(document.querySelectorAll<HTMLElement>('.gallery-plane'));
  const clientEl = byId('active-client', HTMLSpanElement);
  const roleEl = byId('active-role', HTMLSpanElement);
  const counterEl = byId('gallery-counter', HTMLSpanElement);
  const liveEl = byId('gallery-live', HTMLParagraphElement);
  const viewDetailBtn = byId('btn-view-detail', HTMLButtonElement);
  const pill = createHoverPill(byId('hover-pill-mask', HTMLDivElement), byId('hover-pill-box', HTMLDivElement));

  const M = projects.length;
  const instanceCount = planeEls.length; // varios ciclos completos de proyectos

  const state = {
    bounds: { width: 800, height: 320, gutter: 12 } as GalleryBounds,
    offset: 0, // Posición continua del carrusel
    velocity: 0, // Velocidad de momentum
    dragVelocity: 0, // Velocidad instantánea de drag
    mode: 'idle' as 'idle' | 'momentum' | 'snapping' | 'dragging',
    snapTarget: 0,
    activeIndex: 0,
    hoveredPlane: -1,
    pointerClient: { x: 0, y: 0 } as Vec2,
    pointerIsMouse: false, // La píldora solo acompaña a un ratón
    boundsRect: { left: 0, top: 0 },
  };

  let entering = !reduceMotion; // Animación de entrada, independiente de la interacción
  let entranceStarted = false; // Solo avanza tras el loader
  let prevOffset = 0;
  let scrollAberrX = 0; // Aberración horizontal global por velocidad
  const planeAberr: Vec2[] = planeEls.map(() => ({ x: 0, y: 0 })); // Aberración local por tarjeta
  const entrance = planeEls.map((_, idx) => ({
    p: reduceMotion ? 1 : 0,
    delay: Math.abs(loopRank(idx, instanceCount)) * 0.08,
  }));
  let entranceElapsed = -0.25; // Pequeña espera inicial (PHASE_GALLERY = 0.3s)

  // Estado de snapping tween
  let snapStartOffset = 0;
  let snapProgress = 0;
  let snapDuration = SNAP_DURATION;

  function updateHoverPill() {
    const { left, top } = state.boundsRect;
    const plane = state.pointerIsMouse ? planeEls[state.hoveredPlane] : undefined;
    // Medida en pantalla: con profundidad, la cara que se ve no coincide con la caja de la tarjeta
    const rect = plane && (plane.querySelector('.depth-cube-front') ?? plane).getBoundingClientRect();
    pill.update(rect ? { left: rect.left - left, top: rect.top - top, width: rect.width, height: rect.height } : null, {
      x: state.pointerClient.x - left,
      y: state.pointerClient.y - top,
    });
  }

  function syncActiveProject() {
    const target = Math.round(state.offset);
    const nextActive = ((target % M) + M) % M;
    if (nextActive === state.activeIndex) return;
    state.activeIndex = nextActive;
    const proj = projects[nextActive]!;
    clientEl.textContent = proj.client;
    roleEl.textContent = proj.role;
    counterEl.textContent = `${String(nextActive + 1).padStart(2, '0')}/${String(M).padStart(2, '0')}`;
    viewDetailBtn.setAttribute('aria-label', `${strings.viewDetail}: ${proj.title}`);
    liveEl.textContent = strings.projectPosition
      .replace('{title}', proj.title)
      .replace('{n}', String(nextActive + 1))
      .replace('{total}', String(M));
  }

  // Nodos de cada tarjeta, buscados una sola vez
  const planes = planeEls.map((el, i) => ({
    el,
    summary: el.querySelector<HTMLElement>('.card-summary'),
    red: document.getElementById(`card-red-${i}`),
    blue: document.getElementById(`card-blue-${i}`),
    size: '',
  }));

  function renderFrame() {
    const rects = computeLayout(state.offset, instanceCount, state.bounds).map((r, i): PlaneRect => {
      const { dx, dy } = entranceOffset(entrance[i]!.p, state.bounds);
      return { ...r, left: r.left + dx, top: r.top - dy };
    });

    planes.forEach((plane, i) => {
      const { el, summary, red, blue } = plane;
      const rect = rects[i]!;
      el.style.transform = `translate3d(${rect.left.toFixed(2)}px, ${rect.top.toFixed(2)}px, 0)`;
      el.style.setProperty('--rank', rect.rank.toFixed(3)); // La profundidad sale de aquí (depth.css)
      const size = `${rect.side.toFixed(2)}px`;
      if (size !== plane.size) {
        plane.size = size;
        el.style.width = size;
        el.style.height = size;
      }

      // Escalar sutilmente el resumen interno según si la tarjeta se acerca al 100%
      if (summary) {
        const ratio = (rect.side / state.bounds.height - MIN_SIDE_RATIO) / 0.38;
        const show = String(Math.max(0, Math.min(1, ratio)));
        summary.style.opacity = show;
        summary.style.setProperty('--show', show); // Su altura también sale de aquí (depth.css)
      }

      // Aplicar filtro SVG de aberración cromática por velocidad + cursor (uAberr)
      const totalAberrX = (planeAberr[i]!.x + scrollAberrX) * 240;
      const totalAberrY = planeAberr[i]!.y * 240;

      if (Math.abs(totalAberrX) > 0.15 || Math.abs(totalAberrY) > 0.15) {
        if (red && blue) {
          red.setAttribute('dx', totalAberrX.toFixed(2));
          red.setAttribute('dy', totalAberrY.toFixed(2));
          blue.setAttribute('dx', (-totalAberrX).toFixed(2));
          blue.setAttribute('dy', (-totalAberrY).toFixed(2));
          el.style.filter = `url(#card-split-${i})`;
        }
      } else {
        el.style.filter = '';
      }
    });

    updateHoverPill();
  }

  let raf: number | null = null;
  let lastFrameTime = performance.now();

  function step(now: number) {
    const dt = Math.min((now - lastFrameTime) / 1000, 1 / 30);
    lastFrameTime = now;

    // 1. Entrada escalonada (entrance)
    if (entering && entranceStarted) {
      entranceElapsed += dt;
      let allDone = true;
      for (const item of entrance) {
        if (item.p < 1) {
          const t = Math.max(0, (entranceElapsed - item.delay) / 0.7);
          if (t < 1) {
            allDone = false;
            item.p = 1 - Math.pow(1 - t, 3); // power3.out
          } else {
            item.p = 1;
          }
        }
      }
      if (allDone) entering = false;
    }

    // 2. Momentum y transición a Snapping
    if (state.mode === 'momentum') {
      state.offset += state.velocity * dt;
      state.velocity = decayVelocity(state.velocity, dt, 0.92);
      if (Math.abs(state.velocity) < 0.12) {
        state.velocity = 0;
        // raf no es null aquí (estamos dentro del frame), así que no se duplica el bucle
        snapTo(Math.round(state.offset));
      }
    } else if (state.mode === 'snapping') {
      snapProgress += dt / snapDuration;
      if (snapProgress >= 1) {
        state.offset = state.snapTarget;
        state.mode = 'idle';
      } else {
        const ease = 1 - Math.pow(1 - snapProgress, 3); // power3.out
        state.offset = snapStartOffset + (state.snapTarget - snapStartOffset) * ease;
      }
    } else if (state.mode === 'dragging') {
      state.dragVelocity = decayVelocity(state.dragVelocity, dt, 0.85);
    }

    // 3. Aberración cromática por velocidad de desplazamiento (X) y por tarjeta (K)
    const speed = dt > 0 ? (state.offset - prevOffset) / dt : 0;
    prevOffset = state.offset;
    const excessSpeed = Math.max(Math.abs(speed) - 0.15, 0);
    const targetAberrX = reduceMotion ? 0 : Math.sign(speed) * Math.min(0.0075 * excessSpeed, 0.038);
    scrollAberrX += (targetAberrX - scrollAberrX) * (1 - Math.pow(0.72, 60 * dt));

    let hasActiveAberr = false;
    if (Math.abs(scrollAberrX) < 0.0002) {
      scrollAberrX = 0;
    } else {
      hasActiveAberr = true;
    }

    for (const k of planeAberr) {
      k.x = decayVelocity(k.x, dt, 0.86);
      k.y = decayVelocity(k.y, dt, 0.86);
      if (Math.abs(k.x) < 0.0002 && Math.abs(k.y) < 0.0002) {
        k.x = 0;
        k.y = 0;
      } else {
        hasActiveAberr = true;
      }
    }

    syncActiveProject();
    renderFrame();

    if (state.mode !== 'idle' || hasActiveAberr || (entering && entranceStarted)) {
      raf = requestAnimationFrame(step);
    } else {
      raf = null;
    }
  }

  function ensureLoop() {
    if (raf === null) {
      lastFrameTime = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  /** Lleva el carrusel a una posición. Con duration 0 salta sin animación. */
  function snapTo(target: number, duration = SNAP_DURATION) {
    if (reduceMotion || duration === 0) {
      // Sin tween ni aberración: el siguiente frame pinta ya el destino
      state.offset = target;
      prevOffset = target;
      state.velocity = 0;
      scrollAberrX = 0;
      planeAberr.forEach((k) => {
        k.x = 0;
        k.y = 0;
      });
      state.mode = 'idle';
      ensureLoop();
      return;
    }
    state.mode = 'snapping';
    snapDuration = duration;
    snapStartOffset = state.offset;
    state.snapTarget = target;
    snapProgress = 0;
    ensureLoop();
  }

  function measure() {
    const r = boundsEl.getBoundingClientRect();
    const g = gutterProbe.getBoundingClientRect().width || 12;
    state.boundsRect = { left: r.left, top: r.top };
    if (r.width > 0 && r.height > 0) {
      state.bounds = { width: r.width, height: r.height, gutter: g };
      renderFrame();
    }
  }

  function startEntrance() {
    entranceStarted = true;
    ensureLoop();
  }

  return {
    state,
    planeAberr,
    boundsEl,
    planeEls,
    viewDetailBtn,
    instanceCount,
    updateHoverPill,
    ensureLoop,
    snapTo,
    measure,
    startEntrance,
  };
}

export function initGallery(options: GalleryOptions): void {
  const engine = createGalleryEngine(options);

  engine.measure();
  byId('gallery-planes-layer', HTMLDivElement).dataset.ready = ''; // Ya colocadas: el CSS las muestra
  window.whenLoaderDone(engine.startEntrance);

  new ResizeObserver(engine.measure).observe(engine.boundsEl);
  window.addEventListener('scroll', engine.measure, { passive: true });

  bindGalleryInput(engine, options);
}
