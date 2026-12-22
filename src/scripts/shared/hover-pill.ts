import type { Vec2 } from './motion';

export interface PillRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Píldora que sigue al puntero, recortada a la pieza que hay debajo. */
export function createHoverPill(mask: HTMLElement, box: HTMLElement) {
  let lastWidth = '';
  let lastHeight = '';

  return {
    /** `rect` null la oculta. `rect` y `pointer` comparten origen de coordenadas. */
    update(rect: PillRect | null, pointer: Vec2): void {
      mask.toggleAttribute('data-visible', rect !== null);
      if (!rect) return;
      mask.style.transform = `translate3d(${rect.left.toFixed(1)}px, ${rect.top.toFixed(1)}px, 0)`;
      // El tamaño solo se escribe si cambia
      const width = `${rect.width.toFixed(1)}px`;
      const height = `${rect.height.toFixed(1)}px`;
      if (width !== lastWidth) mask.style.width = lastWidth = width;
      if (height !== lastHeight) mask.style.height = lastHeight = height;

      const localX = pointer.x - rect.left;
      const localY = pointer.y - rect.top;
      box.style.transform = `translate3d(${localX.toFixed(1)}px, ${localY.toFixed(1)}px, 0) translate(-50%, -50%)`;
    },
  };
}
