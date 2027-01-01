/** Globales que definen los scripts de Layout.astro y HomeView.astro. */
interface Window {
  /** Ejecuta fn ya, o una sola vez cuando termine el loader. */
  whenLoaderDone: (fn: () => void) => void;
  /** Ajusta la cuadrícula de la habitación de la portada y devuelve sus medidas en px. */
  fitDepthRoom: () => { width: number; height: number; depth: number };
  __portfolioLoaderDone?: boolean;
  __langRedirect?: boolean;
}
