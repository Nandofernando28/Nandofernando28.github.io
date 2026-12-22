/** Elemento obligatorio por id, con su tipo comprobado. */
export function byId<T extends Element>(id: string, type: { new (): T; prototype: T }): T {
  const el: Element | null = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`Falta el elemento #${id} (${type.name})`);
  return el;
}
