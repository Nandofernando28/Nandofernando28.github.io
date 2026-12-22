/** Entradas del carrusel: rueda, puntero, arrastre, clics, botones y flechas. */
import { byId } from '../shared/dom';
import { clampSym, type Vec2 } from '../shared/motion';
import { loopRank, stepSize } from './gallery-layout';
import type { GalleryEngine, GalleryOptions } from './gallery';

const BUTTON_SNAP_DURATION = 0.3; // Botones con puntero
const WHEEL_STEP_MS = 400; // Con movimiento reducido: una tarjeta por gesto de rueda
const DRAG_THRESHOLD_PX = 8; // Menos que esto cuenta como clic

export function bindGalleryInput(engine: GalleryEngine, { reduceMotion, openProject, isBlocked }: GalleryOptions): void {
  const { state, planeAberr, boundsEl, planeEls, instanceCount, updateHoverPill, ensureLoop, snapTo } = engine;

  let lastWheelStep = -WHEEL_STEP_MS;

  // Rueda del mouse (Input de momentum continuo)
  boundsEl.addEventListener(
    'wheel',
    (e) => {
      if (window.innerWidth < 1024) return;
      if (e.ctrlKey) return; // Zoom del navegador
      e.preventDefault();
      if (state.mode === 'dragging') return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (reduceMotion) {
        const now = performance.now();
        if (delta === 0 || now - lastWheelStep < WHEEL_STEP_MS) return;
        lastWheelStep = now;
        snapTo(Math.round(state.offset) + Math.sign(delta));
        return;
      }
      state.velocity += 0.0045 * delta;
      state.mode = 'momentum';
      ensureLoop();
    },
    { passive: false },
  );

  // Drag & Pointer interactions en el escenario de la galería
  let isPointerDown = false;
  let dragLastX = 0;
  let dragDistance = 0;
  let dragLastStamp = 0;
  let suppressClick = false;
  let lastPointer: Vec2 | null = null;

  boundsEl.addEventListener('pointerover', (e) => {
    state.pointerIsMouse = e.pointerType === 'mouse';
    const card = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-plane]') : null;
    if (card) {
      state.hoveredPlane = Number(card.dataset.plane);
      updateHoverPill();
    }
  });

  boundsEl.addEventListener('pointerout', (e) => {
    const rel = e.relatedTarget;
    if (!(rel instanceof Element) || !boundsEl.contains(rel) || !rel.closest('[data-plane]')) {
      state.hoveredPlane = -1;
      updateHoverPill();
    }
  });

  boundsEl.addEventListener('pointermove', (e) => {
    state.pointerIsMouse = e.pointerType === 'mouse';
    state.pointerClient = { x: e.clientX, y: e.clientY };
    const localX = e.clientX - state.boundsRect.left;
    const localY = e.clientY - state.boundsRect.top;

    const k = planeAberr[state.hoveredPlane];
    if (!reduceMotion && lastPointer && k) {
      k.x = clampSym(k.x + (localX - lastPointer.x) * 0.00009, 0.018);
      k.y = clampSym(k.y - (localY - lastPointer.y) * 0.00009, 0.018);
      ensureLoop();
    }
    lastPointer = { x: localX, y: localY };
    updateHoverPill();
  });

  boundsEl.addEventListener('pointerleave', () => {
    lastPointer = null;
    state.hoveredPlane = -1;
    updateHoverPill();
  });

  boundsEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    isPointerDown = true;
    suppressClick = false;
    dragLastX = e.clientX;
    dragDistance = 0;
    state.velocity = 0;
    state.dragVelocity = 0;
    dragLastStamp = performance.now();
    state.mode = 'dragging';
    ensureLoop();
  });

  window.addEventListener('pointermove', (e) => {
    if (!isPointerDown) return;
    const dx = e.clientX - dragLastX;
    dragLastX = e.clientX;
    dragDistance += Math.abs(dx);

    const step = stepSize(state.bounds);
    const dOffset = step > 0 ? -dx / step : 0;
    state.offset += dOffset;

    const now = performance.now();
    const dt = Math.max((now - dragLastStamp) / 1000, 1 / 240);
    dragLastStamp = now;
    state.dragVelocity += (dOffset / dt - state.dragVelocity) * 0.35;

    if (dragDistance > DRAG_THRESHOLD_PX) {
      boundsEl.style.cursor = 'grabbing';
    }
  });

  function endDrag() {
    if (!isPointerDown) return;
    isPointerDown = false;
    suppressClick = dragDistance > DRAG_THRESHOLD_PX;
    boundsEl.style.cursor = 'grab';
    if (reduceMotion) {
      snapTo(Math.round(state.offset));
      return;
    }
    state.velocity = clampSym(state.dragVelocity, 9);
    state.mode = 'momentum';
    ensureLoop();
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Clic sobre cualquier plano: si no se arrastró, abre el detalle o desliza hacia él
  planeEls.forEach((el) => {
    el.addEventListener('click', (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const slotIdx = Number(el.dataset.plane);
      const projIdx = Number(el.dataset.projectIndex);
      const rk = loopRank(slotIdx - state.offset, instanceCount);

      if (Math.abs(rk) < 0.25) {
        openProject(projIdx);
      } else {
        // Deslizar suavemente hacia la tarjeta clicada
        snapTo(Math.round(state.offset + rk));
      }
    });
  });

  engine.viewDetailBtn.addEventListener('click', () => openProject(state.activeIndex));

  function stepProject(direction: number, duration: number) {
    // Con un snap en curso se parte de su destino: dos pulsaciones avanzan dos
    const base = state.mode === 'snapping' ? state.snapTarget : Math.round(state.offset);
    snapTo(base + direction, duration);
  }
  // e.detail === 0: activación por teclado, sin animación
  const buttonDuration = (e: MouseEvent) => (e.detail === 0 ? 0 : BUTTON_SNAP_DURATION);
  byId('btn-prev-project', HTMLButtonElement).addEventListener('click', (e) => stepProject(-1, buttonDuration(e)));
  byId('btn-next-project', HTMLButtonElement).addEventListener('click', (e) => stepProject(1, buttonDuration(e)));

  window.addEventListener('keydown', (e) => {
    if (isBlocked() || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') stepProject(1, 0);
    if (e.key === 'ArrowLeft') stepProject(-1, 0);
  });
}
