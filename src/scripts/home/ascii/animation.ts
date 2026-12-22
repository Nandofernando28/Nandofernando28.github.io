/** Animación ASCII de la evolución humana (desfile / caminante). */
import { byId } from '../../shared/dom';
import type { HomeStrings } from '../types';
import { GROUND_PATTERN, PARADE_LEGEND, STAGES_ART, TIMELINE } from './art';

const TOTAL_COLS = 54;
const ART_ROWS = 6;
const WALK_FRAMES = 3;
const FRAME_INTERVAL_MS = 130; // a velocidad 1X
const SPEEDS = [0.5, 1, 1.75, 0]; // 0 = pausa
/** Columna desde la que el caminante entra en cada especie siguiente. */
const STAGE_STARTS = [6, 17, 28, 39];
const WALKER_ENTRY_COL = -6; // al cambiar de modo
const WALKER_PAUSED_COL = 23; // en pausa el caminante se deja entero a la vista
const WALKER_RESTART_COL = -8; // al salir por la derecha
const WALKER_EXIT_COL = TOTAL_COLS + 2;
const VISIBLE_RATIO = 0.1;

export function initAscii({ strings, reduceMotion }: { strings: HomeStrings; reduceMotion: boolean }): void {
  const screen = byId('ascii-screen', HTMLPreElement);
  const modeBtn = byId('ascii-mode-btn', HTMLButtonElement);
  const speedBtn = byId('ascii-speed-btn', HTMLButtonElement);
  const epoch = byId('ascii-epoch', HTMLSpanElement);
  const frame = byId('ascii-terminal-window', HTMLDivElement);

  let mode: 'parade' | 'walker' = 'parade';
  let speedIdx = reduceMotion ? SPEEDS.indexOf(0) : 0;
  const speed = () => SPEEDS[speedIdx]!;
  const isPaused = () => speed() === 0;
  const speedLabel = () => (isPaused() ? strings.pause : `${speed()}X`);
  let frameIdx = 0;
  let scrollOffset = 0;
  let walkerX = WALKER_ENTRY_COL;
  let lastTick = performance.now();
  let isVisible = true;

  const art = (stage: number) => STAGES_ART[stage]![frameIdx % WALK_FRAMES]!;

  function renderParade() {
    const lines: string[] = [];
    for (let r = 0; r < ART_ROWS; r++) {
      const row = STAGES_ART.map((_, s) => art(s)[r]).join(' ');
      lines.push(row.slice(0, TOTAL_COLS));
    }
    const fullGround = GROUND_PATTERN + GROUND_PATTERN + GROUND_PATTERN;
    const start = scrollOffset % GROUND_PATTERN.length;
    lines.push(fullGround.slice(start, start + TOTAL_COLS));
    lines.push(PARADE_LEGEND);
    screen.textContent = lines.join('\n');
    epoch.textContent = strings.epoch;
  }

  function renderWalker() {
    const next = STAGE_STARTS.findIndex((col) => walkerX < col);
    const stage = next === -1 ? STAGE_STARTS.length : next;
    const lines = art(stage).map((artRow) => {
      const visible = walkerX < 0 ? artRow.slice(-walkerX) : ' '.repeat(walkerX) + artRow;
      return (visible + ' '.repeat(TOTAL_COLS)).slice(0, TOTAL_COLS);
    });
    lines.push('='.repeat(TOTAL_COLS));
    lines.push(TIMELINE.slice(0, TOTAL_COLS));
    screen.textContent = lines.join('\n');
    epoch.textContent = strings.eraLabels[stage]!;
  }

  // El bucle solo existe sin pausa y con la ventana a la vista
  let raf: number | null = null;
  const canRun = () => !isPaused() && isVisible;

  function tick(now: number) {
    raf = null;
    if (!canRun()) return;

    if (now - lastTick >= FRAME_INTERVAL_MS / speed()) {
      lastTick = now;
      frameIdx = (frameIdx + 1) % WALK_FRAMES;
      scrollOffset = (scrollOffset + 1) % GROUND_PATTERN.length;

      if (mode === 'parade') {
        renderParade();
      } else {
        walkerX += 1;
        if (walkerX > WALKER_EXIT_COL) walkerX = WALKER_RESTART_COL;
        renderWalker();
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function syncLoop() {
    if (canRun()) {
      if (raf === null) raf = requestAnimationFrame(tick);
    } else if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
  }

  // Intersection Observer para pausar cuando no sea visible en pantalla
  new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]!.isIntersecting;
      syncLoop();
    },
    { threshold: VISIBLE_RATIO },
  ).observe(frame);

  function toggleMode() {
    mode = mode === 'parade' ? 'walker' : 'parade';
    walkerX = isPaused() ? WALKER_PAUSED_COL : WALKER_ENTRY_COL;
    modeBtn.textContent = `${mode === 'parade' ? strings.parade : strings.morph} ⇄`;
    if (mode === 'parade') renderParade();
    else renderWalker();
  }

  modeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMode();
  });

  speedBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    speedBtn.textContent = speedLabel();
    syncLoop();
  });

  frame.addEventListener('click', (e) => {
    if (e.target === modeBtn || e.target === speedBtn) return;
    toggleMode();
  });

  speedBtn.textContent = speedLabel();
  renderParade();
  syncLoop();
}
