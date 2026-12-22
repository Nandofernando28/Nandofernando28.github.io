/** Alterna entre el lienzo y la lista de certificados. */
import { byId } from '../shared/dom';
import type { LabStrings } from './types';

export function createListView({ strings, onChange }: { strings: LabStrings; onChange: () => void }) {
  const shell = byId('lab-shell', HTMLDivElement);
  const root = byId('lab-field-root', HTMLDivElement);
  const toggle = byId('lab-view-toggle', HTMLButtonElement);

  const isList = () => shell.dataset.view === 'list';

  // Vista de lista: la lista tapa el lienzo, que queda inerte
  function setList(list: boolean) {
    if (list) shell.dataset.view = 'list';
    else delete shell.dataset.view;
    root.inert = list;
    toggle.textContent = list ? strings.viewAsCanvas : strings.viewAsList;
    onChange();
  }

  return {
    isList,
    /** El motor arrancó: se ve el lienzo y aparece el conmutador. */
    showCanvas() {
      shell.setAttribute('data-field', 'webgl');
      toggle.hidden = false;
      toggle.addEventListener('click', () => setList(!isList()));
    },
    /** El motor no arrancó o se detuvo: queda la lista de respaldo. */
    hideCanvas() {
      shell.setAttribute('data-field', 'none');
      setList(false);
      toggle.hidden = true;
    },
  };
}
