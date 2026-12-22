/** Certificado bajo el cursor y la píldora que lo acompaña. */
import { byId } from '../shared/dom';
import { createHoverPill } from '../shared/hover-pill';
import type { Vec2 } from '../shared/motion';
import type { LabPageData, Tile } from './types';

export interface HoverOptions {
  data: LabPageData;
  visibleTiles: () => Tile[];
  isPanelOpen: () => boolean;
}

export function createLabHover({ data, visibleTiles, isPanelOpen }: HoverOptions) {
  const pill = createHoverPill(byId('lab-pill-mask', HTMLDivElement), byId('lab-pill-box', HTMLDivElement));
  const textSpans = document.querySelectorAll<HTMLSpanElement>('.lab-pill-text');

  let slot = -1;
  let piece = -1;
  let pointer: Vec2 = { x: 0, y: 0 };
  let pointerIsMouse = false; // La píldora solo acompaña a un ratón

  function update() {
    const tile = pointerIsMouse && slot >= 0 && !isPanelOpen() ? visibleTiles()[slot] : undefined;
    pill.update(tile ?? null, pointer);
  }

  return {
    update,
    /** Índice del certificado bajo el cursor, o -1. */
    piece: () => piece,
    setPointerType(type: string) {
      pointerIsMouse = type === 'mouse';
    },
    setPointer(point: Vec2) {
      pointer = point;
    },
    enter(nextSlot: number, nextPiece: number) {
      slot = nextSlot;
      piece = nextPiece;
      const title = data.certificates[piece]?.title ?? data.strings.certificate;
      textSpans.forEach((s) => (s.textContent = title));
      update();
    },
    clear() {
      slot = -1;
      piece = -1;
      update();
    },
  };
}
