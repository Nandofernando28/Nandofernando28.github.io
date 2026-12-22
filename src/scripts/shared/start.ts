/** Arranca los módulos de una página: el fallo de uno no impide que arranquen los demás. */
export const createStart =
  (page: string) =>
  <T>(name: string, init: () => T): T | undefined => {
    try {
      return init();
    } catch (error) {
      console.error(`[${page}] No arrancó ${name}:`, error);
      return undefined;
    }
  };
