/** Física y preferencia de movimiento compartidas por la portada y /lab. */
export interface Vec2 {
  x: number;
  y: number;
}

export const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const clampSym = (val: number, max: number): number => Math.min(Math.max(val, -max), max);

/** La fricción se expresa por frame a 60 Hz. */
export function decayVelocity(vel: number, dt: number, friction: number): number {
  return vel * Math.pow(friction, 60 * dt);
}

export function depositSplit(current: Vec2, dx: number, dy: number, gain: number, max: number): Vec2 {
  return {
    x: clampSym(current.x + dx * gain, max),
    y: clampSym(current.y + dy * gain, max),
  };
}

export function drainSplit(current: Vec2, dt: number, friction: number, eps: number): Vec2 {
  const next = {
    x: decayVelocity(current.x, dt, friction),
    y: decayVelocity(current.y, dt, friction),
  };
  return Math.abs(next.x) < eps && Math.abs(next.y) < eps ? { x: 0, y: 0 } : next;
}
