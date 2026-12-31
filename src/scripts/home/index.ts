/** Arranque de la portada: solo conecta los módulos. */
import { prefersReducedMotion } from '../shared/motion';
import { readPageData } from '../shared/page-data';
import { createStart } from '../shared/start';
import { initAscii } from './ascii/animation';
import { initDepth } from './depth';
import type { DepthSpace } from './depth/scene';
import { initGallery } from './gallery';
import { initPanels } from './panels';
import { initPortrait } from './portrait';
import { initStatementTrail } from './statement';
import type { HomePageData } from './types';

const start = createStart('portada');

const reduceMotion = prefersReducedMotion();
const data = start('los datos de la página', () => readPageData<HomePageData>());
let panels: ReturnType<typeof initPanels> | undefined;
let space: DepthSpace | undefined;

start('el retrato', () => initPortrait({ reduceMotion }));
if (data) {
  // El carrusel va antes que los paneles: su entrada se registra primero en el loader
  start('el carrusel', () =>
    initGallery({
      projects: data.projects,
      strings: data.strings,
      reduceMotion,
      openProject: (index) => panels?.openProject(index),
      isBlocked: () => document.querySelector<HTMLDialogElement>('#side-drawer')?.open ?? false,
    }),
  );
  panels = start('los paneles', () => initPanels(data));
  start('la animación ASCII', () => initAscii({ strings: data.strings, reduceMotion }));
  // Después del carrusel, que coloca las tarjetas que aquí pasan a ser cubos
  space = start('la profundidad', () => initDepth({ strings: data.strings, reduceMotion }));
}
start('el titular', () => initStatementTrail({ reduceMotion, space }));
