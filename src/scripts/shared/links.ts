/**
 * Enlace a esta misma página pulsado con un clic simple (sin modificadores,
 * ni pestaña nueva, ni cambio de idioma). Quien llama decide qué hash atiende.
 */
export function samePageLink(e: MouseEvent): HTMLAnchorElement | null {
  if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null;
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!a || a.target === '_blank' || a.hasAttribute('data-set-lang')) return null;
  if (a.origin !== location.origin || a.pathname !== location.pathname) return null;
  return a;
}
