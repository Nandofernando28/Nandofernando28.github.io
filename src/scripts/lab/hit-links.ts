/** Enlaces DOM invisibles sobre cada certificado visible del lienzo. */
import type { LabPageData, Tile } from './types';

export function createHitLinks(layer: HTMLElement, { certificates, strings }: LabPageData) {
  const links: HTMLAnchorElement[] = [];

  return function sync(tiles: Tile[]) {
    while (links.length < tiles.length) {
      const a = document.createElement('a');
      a.dataset.slot = String(links.length);
      a.className = 'no-underline';
      a.draggable = false;
      a.style.cssText =
        'position:absolute;top:0;left:0;width:0;height:0;transform-origin:top left;will-change:transform;cursor:pointer;-webkit-user-drag:none;';
      layer.appendChild(a);
      links.push(a);
    }

    links.forEach((a, i) => {
      const tile = tiles[i];
      const cert = tile && certificates[tile.index];
      if (!tile || !cert) {
        a.style.display = 'none';
        return;
      }
      a.style.display = 'block';
      a.style.transform = `translate3d(${tile.left.toFixed(1)}px, ${tile.top.toFixed(1)}px, 0)`;
      a.style.width = `${tile.width.toFixed(1)}px`;
      a.style.height = `${tile.height.toFixed(1)}px`;
      if (a.dataset.index !== String(tile.index)) {
        a.dataset.index = String(tile.index);
        a.href = `#${cert.slug}`;
        a.setAttribute('aria-label', `${cert.fullTitle} — ${strings.openCredential}`);
      }
    });
  };
}
