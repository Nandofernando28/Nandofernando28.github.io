import { byId } from '../shared/dom';
import { depositSplit, drainSplit, type Vec2 } from '../shared/motion';

const TUNING = { gain: 0.14, max: 6.5, friction: 0.86 };

/** Retrato: separación de canales RGB con el movimiento del cursor. */
export function initPortrait({ reduceMotion }: { reduceMotion: boolean }): void {
  const wrapper = byId('portrait-wrapper', HTMLDivElement);
  const img = byId('portrait-img', HTMLImageElement);
  const feRed = byId('fe-red-offset', SVGFEOffsetElement);
  const feBlue = byId('fe-blue-offset', SVGFEOffsetElement);

  let split: Vec2 = { x: 0, y: 0 };
  let lastPointer: Vec2 | null = null;
  let raf: number | null = null;
  let lastTime = 0;

  function tick(now: number) {
    const dt = Math.min((now - lastTime) / 1000, 1 / 30);
    lastTime = now;
    split = drainSplit(split, dt, TUNING.friction, 0.02);

    feRed.setAttribute('dx', String(split.x.toFixed(2)));
    feRed.setAttribute('dy', String(split.y.toFixed(2)));
    feBlue.setAttribute('dx', String((-split.x).toFixed(2)));
    feBlue.setAttribute('dy', String((-split.y).toFixed(2)));
    img.style.filter =
      split.x === 0 && split.y === 0
        ? 'grayscale(100%) contrast(1.1)'
        : 'url(#channel-split-portrait) grayscale(100%) contrast(1.1)';

    raf = split.x === 0 && split.y === 0 ? null : requestAnimationFrame(tick);
  }

  wrapper.addEventListener('pointermove', (e) => {
    if (reduceMotion) return;
    if (lastPointer) {
      split = depositSplit(split, e.clientX - lastPointer.x, e.clientY - lastPointer.y, TUNING.gain, TUNING.max);
      if (raf === null) {
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  wrapper.addEventListener('pointerleave', () => {
    lastPointer = null;
  });
}
