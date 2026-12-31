/**
 * Abre el diálogo siempre desde arriba: el navegador recuerda el desplazamiento de la vez anterior.
 * Quien se desplaza es `.dialog-body`, el contenedor que define Dialog.astro.
 */
export function showFromTop(dialog: HTMLDialogElement) {
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.dialog-body')?.scrollTo({ top: 0, behavior: 'instant' });
}
