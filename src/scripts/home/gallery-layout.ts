/** Geometría pura del carrusel. */
export interface GalleryBounds {
  width: number;
  height: number;
  gutter: number;
}

export interface PlaneRect {
  left: number;
  top: number;
  side: number;
}

/** Lado de una tarjeta lateral respecto a la central. */
export const MIN_SIDE_RATIO = 0.62;

export const stepSize = (b: GalleryBounds): number => MIN_SIDE_RATIO * b.height + b.gutter;

export const loopRank = (val: number, count: number): number =>
  count <= 0 ? 0 : -1 + ((((val - -1) % count) + count) % count);

const hermite = (dist: number): number => {
  const t = Math.min(Math.abs(dist), 1);
  return 1 - t * t * (3 - 2 * t);
};

export const entranceOffset = (p: number, b: GalleryBounds) => {
  const inv = 1 - p;
  return { dx: inv * b.height * 0.25, dy: -inv * b.height * 1.15 };
};

export function computeLayout(offset: number, count: number, b: GalleryBounds): PlaneRect[] {
  const halfH = b.height / 2;
  const step = stepSize(b);
  const startX = -b.width / 2 + b.height;
  const ranks = Array.from({ length: count }, (_, idx) => loopRank(idx - offset, count));

  return ranks.map((rk) => {
    const minSide = MIN_SIDE_RATIO * b.height;
    const deltaSide = b.height - minSide;
    const side = minSide + deltaSide * hermite(rk);
    let shift = 0;
    for (const other of ranks) {
      if (other > rk) shift += deltaSide * hermite(other);
    }
    const x = startX + rk * step - shift - side / 2;
    const y = -halfH + side / 2;
    return {
      left: b.width / 2 + x - side / 2,
      top: b.height / 2 - y - side / 2,
      side,
    };
  });
}
