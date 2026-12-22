/** Arranque de /lab: solo conecta los módulos. */
import { prefersReducedMotion } from '../shared/motion';
import { readPageData } from '../shared/page-data';
import { createStart } from '../shared/start';
import { initLabField } from './field';
import { initPanels } from './panels';
import type { LabPageData } from './types';
import { createListView } from './view';

const start = createStart('lab');

const data = readPageData<LabPageData>();
let field: ReturnType<typeof initLabField> | undefined;
let panels: ReturnType<typeof initPanels> | undefined;

const view = start('el conmutador de vista', () =>
  createListView({ strings: data.strings, onChange: () => field?.clearHover() }),
);
// Sin conmutador no se podría mostrar el lienzo: queda la lista
if (view) {
  field = start('el lienzo', () =>
    initLabField({
      data,
      reduceMotion: prefersReducedMotion(),
      isPanelOpen: () => document.querySelector<HTMLDialogElement>('#lab-panel')?.open ?? false,
      isListView: view.isList,
      onContextLost: view.hideCanvas,
      openPiece: (index) => panels?.openPiece(index),
    }),
  );
  if (field) view.showCanvas();
  else view.hideCanvas();
}
// Después del lienzo: un enlace directo se aplica con el motor ya en marcha
panels = start('el panel', () => initPanels(data, { clearHover: () => field?.clearHover() }));
