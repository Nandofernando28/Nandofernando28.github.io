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
  size(): ReturnType<Window['fitDepthRoom']>;
}

const REST: Eye = { x: 0, y: 0, distance: 1 };
const FOLLOW_RATE = 16; // 1/s
const TILT_PER_SPEED = 0.014; // Grados por px/s del carrusel
const MAX_TILT = 20;
const STATEMENT_Z = 24;

// La misma cuenta que `perspective` en depth.css
const restDistance = () => Math.min(2000, Math.max(900, window.innerWidth * 1.1));

/** Frena poco a poco al acercarse al límite, sin tope brusco. */
const softLimit = (value: number, max: number) => max * Math.tanh(value / max);

function required(selector: string, root: ParentNode = document): HTMLElement {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`Falta ${selector}`);
  return el;
}

export function createDepthScene({ reduceMotion }: { reduceMotion: boolean }) {
  const statementCell = required('[data-home-line="column"]');
  const planesLayer = byId('gallery-planes-layer', HTMLDivElement);
  const statement = byId('statement-stage', HTMLDivElement);

  const room = byId('depth-room', HTMLDivElement);
  const cards = [...planesLayer.querySelectorAll<HTMLElement>('.gallery-plane')];

  const stageEls = [room, statementCell, planesLayer];
  let roomSize: ReturnType<Window['fitDepthRoom']>;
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
    roomSize = window.fitDepthRoom();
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

  // El carrusel pinta en `style`: de ahí sale la velocidad
  const readLefts = () => cards.map((card) => Number(/translate3d\(([-\d.]+)px/.exec(card.style.transform)?.[1] ?? 0));
  let lefts = readLefts();
  let lastSync = performance.now();
  new MutationObserver((records) => {
    // Dentro de cada tarjeta también cambia `style`: solo cuenta el de la propia tarjeta
    if (!records.some((r) => r.target.parentNode === planesLayer)) return;
    const now = performance.now();
    const next = readLefts();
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
