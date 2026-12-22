/** Globales que definen los scripts de Layout.astro. */
interface Window {
  /** Ejecuta fn ya, o una sola vez cuando termine el loader. */
  whenLoaderDone: (fn: () => void) => void;
  __portfolioLoaderDone?: boolean;
  __langRedirect?: boolean;
}
