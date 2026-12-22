/** Entradas del lienzo: rueda, flechas, cursor, arrastre con inercia y clic en una pieza. */
import { clampSym, depositSplit, type Vec2 } from '../shared/motion';
import type { FieldEngine, FieldOptions } from './field';
import { modWrap } from './layout';

const KEY_STEP_PX = 120; // Las flechas saltan un paso fijo, sin inercia ni animación
const DRAG_THRESHOLD_PX = 6; // Menos que esto cuenta como clic
const KEY_DIRECTIONS: Partial<Record<string, [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const clampVel = (v: number) => clampSym(v, 4000);

const closestLink = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a') : null;

export function bindFieldInput(engine: FieldEngine, { reduceMotion, isPanelOpen, isListView, openPiece }: FieldOptions) {
  const { state, signal, cluster, rootEl, hitLayerEl, hover, render, ensureLoop } = engine;
  const camera = state.camera;

  /** Desplaza la cámara dando la vuelta al bloque. */
  function pan(dx: number, dy: number) {
    camera.x = modWrap(camera.x + dx, cluster.w);
    camera.y = modWrap(camera.y + dy, cluster.h);
  }

  function stopCamera() {
    camera.vx = 0;
    camera.vy = 0;
  }

  window.addEventListener(
    'wheel',
    (e) => {
      // En la vista de lista la rueda desplaza la lista con normalidad
      if (isPanelOpen() || isListView()) return;
      if (e.ctrlKey) return; // Zoom del navegador
      e.preventDefault();
      if (state.mode === 'drag' || state.intro < 1) return;
      if (reduceMotion) {
        pan(e.deltaX / state.scale, e.deltaY / state.scale);
        ensureLoop();
        return;
      }
      camera.vx = clampVel(camera.vx + (e.deltaX / state.scale) * 5);
      camera.vy = clampVel(camera.vy + (e.deltaY / state.scale) * 5);
      state.mode = 'momentum';
      ensureLoop();
    },
    { passive: false, signal },
  );

  window.addEventListener(
    'keydown',
    (e) => {
      const direction = KEY_DIRECTIONS[e.key];
      if (!direction || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (isListView() || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (state.mode === 'drag' || state.intro < 1) return;

      pan((direction[0] * KEY_STEP_PX) / state.scale, (direction[1] * KEY_STEP_PX) / state.scale);
      stopCamera();
      state.mode = 'idle';
      state.strength = { x: 0, y: 0 };

      const active = document.activeElement;
      const focused = active instanceof HTMLElement && hitLayerEl.contains(active) ? active : null;
      const focusedIndex = focused?.dataset.index;
      render();
      // Si el enlace enfocado pasa a otro certificado, se suelta el foco
      if (focused && focused.dataset.index !== focusedIndex) focused.blur();
    },
    { signal },
  );

  let lastHoverPos: Vec2 | null = null;
  hitLayerEl.addEventListener(
    'pointerover',
    (e) => {
      hover.setPointerType(e.pointerType);
      const a = closestLink(e.target);
      if (a && a.dataset.index !== undefined) {
        hover.enter(Number(a.dataset.slot), Number(a.dataset.index));
      }
    },
    { signal },
  );

  hitLayerEl.addEventListener(
    'pointerout',
    (e) => {
      const rel = e.relatedTarget;
      if (!(rel instanceof Element && hitLayerEl.contains(rel) && rel.closest('a'))) hover.clear();
    },
    { signal },
  );

  rootEl.addEventListener(
    'pointermove',
    (e) => {
      hover.setPointerType(e.pointerType);
      hover.setPointer({ x: e.clientX, y: e.clientY });
      const piece = hover.piece();
      const split = state.hoverSplit[piece];
      if (!reduceMotion && split && lastHoverPos && state.intro >= 1) {
        state.hoverSplit[piece] = depositSplit(
          split,
          e.clientX - lastHoverPos.x,
          -(e.clientY - lastHoverPos.y),
          0.00015,
          0.03,
        );
        ensureLoop();
      }
      lastHoverPos = { x: e.clientX, y: e.clientY };
      hover.update();
    },
    { signal },
  );

  let suppressClick = false; // true tras un arrastre
  let pointerActive = false;
  let isDragging = false;
  let downX = 0;
  let downY = 0;
  let prevX = 0;
  let prevY = 0;
  let dragStamp = 0;

  rootEl.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) return;
      suppressClick = false;
      if (pointerActive || isDragging || isPanelOpen() || state.intro < 1) return;
      // Se detiene la inercia: si el lienzo se mueve entre pulsar y soltar, el click se pierde
      if (state.mode === 'momentum') {
        stopCamera();
        state.mode = 'idle';
      }
      pointerActive = true;
      downX = prevX = e.clientX;
      downY = prevY = e.clientY;
    },
    { signal },
  );

  rootEl.addEventListener(
    'pointermove',
    (e) => {
      if (!e.isPrimary || !pointerActive) return;
      if (!isDragging && Math.hypot(e.clientX - downX, e.clientY - downY) >= DRAG_THRESHOLD_PX) {
        isDragging = true;
        rootEl.setPointerCapture(e.pointerId);
        rootEl.style.cursor = 'grabbing';
        hitLayerEl.style.pointerEvents = 'none';
        hover.clear();
        stopCamera();
        dragStamp = performance.now();
        state.mode = 'drag';
        ensureLoop();
      }
      if (isDragging && state.mode === 'drag') {
        const stepX = -(e.clientX - prevX) / state.scale;
        const stepY = -(e.clientY - prevY) / state.scale;
        pan(stepX, stepY);
        state.accumDx += stepX;
        state.accumDy += stepY;

        const now = performance.now();
        const dt = Math.min(Math.max((now - dragStamp) / 1000, 1 / 240), 1 / 30);
        dragStamp = now;
        camera.vx += (clampVel(stepX / dt) - camera.vx) * 0.25;
        camera.vy += (clampVel(stepY / dt) - camera.vy) * 0.25;
      }
      prevX = e.clientX;
      prevY = e.clientY;
    },
    { signal },
  );

  function finishDrag(e: PointerEvent) {
    if (!e.isPrimary) return;
    if (isDragging) {
      suppressClick = true;
      rootEl.style.cursor = 'grab';
      hitLayerEl.style.pointerEvents = '';
      // Un arrastre cancelado (p. ej. al pellizcar) no deja inercia
      if (e.type === 'pointercancel') stopCamera();
      state.mode = reduceMotion || Math.hypot(camera.vx, camera.vy) < 8 ? 'idle' : 'momentum';
    }
    pointerActive = false;
    isDragging = false;
  }

  rootEl.addEventListener('pointerup', finishDrag, { signal });
  rootEl.addEventListener('pointercancel', finishDrag, { signal });
  rootEl.addEventListener('dragstart', (e) => e.preventDefault(), { signal });

  // La apertura ocurre solo en el evento click del hit layer
  hitLayerEl.addEventListener(
    'click',
    (e) => {
      const a = closestLink(e.target);
      if (!a || a.dataset.index === undefined || e.button !== 0) return;
      // e.detail === 0: activación por teclado, nunca viene de un arrastre
      if (suppressClick && e.detail !== 0) {
        e.preventDefault();
        return;
      }
      // Con modificadores, el navegador abre #slug en otra pestaña o ventana
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      openPiece(Number(a.dataset.index));
    },
    { signal },
  );
}
