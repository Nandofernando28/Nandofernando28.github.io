/**
 * La pantalla como ventana. El plano de la pantalla es z = 0: lo que está ahí no se mueve y sigue
 * midiendo lo mismo que en la portada; lo que está detrás o delante cambia con el punto de vista.
 *
 * Cada zona tiene su propio `perspective`, pero todas comparten un único ojo, así que las
 * perspectivas encajan entre sí como en una sola escena.
 */
import { byId } from '../../shared/dom';
import { clampSym } from '../../shared/motion';

/** Ojo respecto al centro de la ventana (px) y distancia relativa a la de reposo. */
export interface Eye {
  x: number;
  y: number;
  distance: number;
}

/** El espacio de la habitación, para dibujar en él desde otro módulo. Medidas en px desde su esquina superior izquierda. */
export interface DepthSpace {
  room: HTMLElement;
  view(): { x: number; y: number; perspective: number };
  size(): { width: number; height: number; depth: number };
}

const REST: Eye = { x: 0, y: 0, distance: 1 };
const FOLLOW_RATE = 16; // 1/s
const TILT_PER_SPEED = 0.014; // Grados por px/s del carrusel
const MAX_TILT = 20;
const STATEMENT_Z = 24;
const MIN_CELL = 56;
const MAX_CELL = 110;
const ROOM_CELLS_DEEP = 7;

const restDistance = () => Math.min(2000, Math.max(900, window.innerWidth * 1.1));

/** Frena poco a poco al acercarse al límite, sin tope brusco. */
const softLimit = (value: number, max: number) => max * Math.tanh(value / max);

function required(selector: string, root: ParentNode = document): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`Falta ${selector}`);
  return el;
}

function div(className: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = className;
  return el;
}

/** Habitación única detrás de toda la página. */
function addRoom(parent: HTMLElement): HTMLElement {
  const room = div('depth-room');
  room.setAttribute('aria-hidden', 'true');
  for (const side of ['back', 'left', 'right', 'top', 'bottom']) room.append(div(`depth-wall depth-wall-${side}`));
  parent.prepend(room);
  return room;
}

/** Caras laterales de un bloque cuyo frente es el contenido que ya existe. */
function addSides(block: HTMLElement, faces: string[]) {
  for (const face of faces) {
    const el = div(`depth-face depth-face-${face}`);
    el.setAttribute('aria-hidden', 'true');
    block.append(el);
  }
}

/** Convierte una tarjeta en cubo sin cambiar su tamaño, posición ni eventos. */
function createCube(card: HTMLElement) {
  const cube = div('depth-cube');
  const front = div('depth-cube-front');
  front.append(...card.childNodes);
  cube.append(front);
  addSides(cube, ['left', 'right', 'top', 'bottom']);
  cube.style.setProperty('--cube', card.style.backgroundColor);
  card.append(cube);

  return {
    card,
    cube,
    /** El carrusel escribe tamaño y filtro en la tarjeta; aquí pasan al cubo. */
    sync() {
      cube.style.setProperty('--side', card.style.width);
      front.style.filter = card.style.filter;
      return Number(/translate3d\(([-\d.]+)px/.exec(card.style.transform)?.[1] ?? 0);
    },
  };
}

export function createDepthScene({ reduceMotion }: { reduceMotion: boolean }) {
  const statementCell = required('[data-home-line="column"]');
  const planesLayer = byId('gallery-planes-layer', HTMLDivElement);
  const page = required('main').parentElement!;
  page.classList.add('depth-page');
  const statement = byId('statement-stage', HTMLDivElement);

  const room = addRoom(page);
  const cubes = [...planesLayer.querySelectorAll<HTMLElement>('.gallery-plane')].map(createCube);

  const stageEls = [room, statementCell, planesLayer];
  stageEls.forEach((el) => el.classList.add('depth-stage'));
  const roomSize = { width: 1, height: 1, depth: 1 };
  let stages: { el: HTMLElement; left: number; top: number }[] = [];

  const eye: Eye = { ...REST };
  let target: Eye = { ...REST };
  let tilt = 0;
  let targetTilt = 0;
  let raf: number | null = null;
  let lastFrame = 0;

  function paint() {
    const cx = window.innerWidth / 2 + eye.x;
    const cy = window.innerHeight / 2 + eye.y;
    const perspective = `${(restDistance() * eye.distance).toFixed(1)}px`;
    for (const { el, left, top } of stages) {
      el.style.perspective = perspective;
      el.style.perspectiveOrigin = `${(cx - left).toFixed(2)}px ${(cy - top).toFixed(2)}px`;
    }
    planesLayer.style.setProperty('--tilt', `${tilt.toFixed(2)}deg`);
  }

  function measureStages() {
    stages = stageEls.map((el) => {
      const { left, top } = el.getBoundingClientRect();
      return { el, left, top };
    });
  }

  /** Cuadros casi cuadrados y siempre enteros: las líneas de una pared continúan en la siguiente. */
  function fitGrid() {
    const { width, height } = room.getBoundingClientRect();
    const columns = Math.round(width / Math.min(MAX_CELL, Math.max(MIN_CELL, width / 10)));
    const cellX = width / columns;
    // En la página: los cubos usan las mismas medidas para apoyarse en la cuadrícula
    page.style.setProperty('--cell-x', `${cellX}px`);
    page.style.setProperty('--cell-y', `${height / Math.round(height / cellX)}px`);
    page.style.setProperty('--room-depth', `${cellX * ROOM_CELLS_DEEP}px`);
    Object.assign(roomSize, { width, height, depth: cellX * ROOM_CELLS_DEEP });
  }

  /** El titular flota delante de la pantalla. La escala compensa la distancia: en reposo se ve como en la portada. */
  function placeStatement() {
    statement.style.transform = 'none';
    const rect = statement.getBoundingClientRect();
    const scrolls = document.documentElement.scrollHeight > window.innerHeight + 1;
    // Si la página se desplaza, está en reposo al pasar por el centro de la ventana
    const originY = scrolls ? rect.height / 2 : window.innerHeight / 2 - rect.top;
    statement.style.transformOrigin = `${(window.innerWidth / 2 - rect.left).toFixed(1)}px ${originY.toFixed(1)}px`;
    statement.style.transform = `translateZ(${STATEMENT_Z}px) scale(${(1 - STATEMENT_Z / restDistance()).toFixed(5)})`;
  }

  function measure() {
    fitGrid();
    placeStatement();
    measureStages();
    paint();
  }

  function frame(now: number) {
    const dt = Math.min((now - lastFrame) / 1000, 1 / 20);
    lastFrame = now;
    const k = 1 - Math.exp(-dt * FOLLOW_RATE);
    eye.x += (target.x - eye.x) * k;
    eye.y += (target.y - eye.y) * k;
    eye.distance += (target.distance - eye.distance) * k;
    tilt += (targetTilt - tilt) * (1 - Math.exp(-dt * 10));
    targetTilt *= Math.exp(-dt * 12); // Sin más movimiento del carrusel, el cubo vuelve al frente

    const settled =
      Math.abs(target.x - eye.x) < 0.1 &&
      Math.abs(target.y - eye.y) < 0.1 &&
      Math.abs(target.distance - eye.distance) < 0.0005 &&
      Math.abs(tilt) < 0.02 &&
      Math.abs(targetTilt) < 0.02;
    if (settled) {
      Object.assign(eye, target);
      tilt = targetTilt = 0;
    }
    paint();
    raf = settled ? null : requestAnimationFrame(frame);
  }

  function ensureLoop() {
    if (raf !== null) return;
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // El carrusel pinta en `style`: de ahí salen el lado del cubo, su filtro y la velocidad
  let lefts = cubes.map((c) => c.sync());
  let lastSync = performance.now();
  new MutationObserver((records) => {
    // sync() también escribe en `style`: solo cuentan los cambios de las tarjetas
    if (!records.some((r) => r.target.parentNode === planesLayer)) return;
    const now = performance.now();
    const next = cubes.map((c) => c.sync());
    const moves = next.map((left, i) => left - lefts[i]!).sort((a, b) => a - b);
    const elapsed = Math.max((now - lastSync) / 1000, 1 / 120);
    lefts = next;
    lastSync = now;
    if (reduceMotion || elapsed > 0.1) return;
    // La mediana ignora la tarjeta que da la vuelta al bucle
    targetTilt = clampSym((moves[moves.length >> 1]! / elapsed) * TILT_PER_SPEED, MAX_TILT);
    ensureLoop();
  }).observe(planesLayer, { subtree: true, attributeFilter: ['style'], attributes: true });

  // Un repaso por frame como mucho
  let measuring = false;
  const requestMeasure = () => {
    if (measuring) return;
    measuring = true;
    requestAnimationFrame(() => {
      measuring = false;
      measure();
    });
  };
  new ResizeObserver(requestMeasure).observe(document.body);
  window.addEventListener('resize', requestMeasure);
  document.addEventListener('animationend', requestMeasure); // Las entradas mueven algunas piezas
  window.addEventListener(
    'scroll',
    () => {
      measureStages();
      paint();
    },
    { passive: true },
  );
  measure();
  document.documentElement.dataset.depth = '';

  const space: DepthSpace = {
    room,
    view: () => ({
      x: window.innerWidth / 2 + eye.x - (stages[0]?.left ?? 0),
      y: window.innerHeight / 2 + eye.y - (stages[0]?.top ?? 0),
      perspective: restDistance() * eye.distance,
    }),
    size: () => roomSize,
  };

  return {
    space,
    lookFrom(next: Eye) {
      target = {
        x: softLimit(next.x, window.innerWidth * 0.55),
        y: softLimit(next.y, window.innerHeight * 0.65),
        distance: Math.min(1.6, Math.max(0.6, next.distance)),
      };
      ensureLoop();
    },
    rest: () => {
      target = { ...REST };
      ensureLoop();
    },
  };
}
