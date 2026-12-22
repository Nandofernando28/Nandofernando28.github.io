/** Geometría pura del lienzo infinito. */
import type { Vec2 } from '../shared/motion';
import type { LabPageData, Tile } from './types';

export const modWrap = (val: number, size: number): number => (size <= 0 ? 0 : ((val % size) + size) % size);

/** Repeticiones del bloque que intersectan el viewport. */
export function computeTiles(
  { certificates, cluster }: Pick<LabPageData, 'certificates' | 'cluster'>,
  camera: Vec2,
  viewW: number,
  viewH: number,
  scale: number,
): Tile[] {
  const invW = viewW / scale;
  const invH = viewH / scale;
  const tiles: Tile[] = [];

  certificates.forEach((cert, idx) => {
    const r = cert.rect;
    const minTx = Math.ceil((camera.x - r.x - r.w) / cluster.w);
    const maxTx = Math.floor((camera.x + invW - r.x) / cluster.w);
    const minTy = Math.ceil((camera.y - r.y - r.h) / cluster.h);
    const maxTy = Math.floor((camera.y + invH - r.y) / cluster.h);

    for (let tx = minTx; tx <= maxTx; tx++) {
      for (let ty = minTy; ty <= maxTy; ty++) {
        tiles.push({
          index: idx,
          left: (r.x + tx * cluster.w - camera.x) * scale,
          top: (r.y + ty * cluster.h - camera.y) * scale,
          width: r.w * scale,
          height: r.h * scale,
        });
      }
    }
  });

  return tiles;
}
