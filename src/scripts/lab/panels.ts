/** Panel lateral (certificado y contacto), visor a pantalla completa y enlaces por hash. */
import { showFromTop } from '../shared/dialog';
import { byId } from '../shared/dom';
import { samePageLink } from '../shared/links';
import type { LabPageData } from './types';

export function initPanels({ certificates, strings }: LabPageData, { clearHover }: { clearHover: () => void }) {
  const panelEl = byId('lab-panel', HTMLDialogElement);
  const listEl = byId('lab-cert-list', HTMLDivElement);
  const eyebrowEl = byId('lab-drawer-eyebrow', HTMLSpanElement);
  const paneCert = byId('lab-pane-cert', HTMLDivElement);
  const paneContact = byId('lab-pane-contact', HTMLDivElement);
  const metaEl = byId('lab-panel-meta', HTMLSpanElement);
  const titleEl = byId('lab-panel-title', HTMLHeadingElement);
  const descEl = byId('lab-panel-desc', HTMLParagraphElement);
  const downloadLink = byId('lab-panel-download', HTMLAnchorElement);
  const panelImg = byId('lab-panel-img', HTMLImageElement);
  const panelImgWrapper = byId('lab-panel-img-wrapper', HTMLButtonElement);
  const fullscreenBtn = byId('btn-fullscreen-cert', HTMLButtonElement);

  // Visor a pantalla completa
  const fullscreenModal = byId('cert-fullscreen-modal', HTMLDialogElement);
  let fullscreenImg = byId('fullscreen-cert-img', HTMLImageElement);
  const fullscreenTitle = byId('fullscreen-cert-title', HTMLSpanElement);
  const fullscreenIssuer = byId('fullscreen-cert-issuer', HTMLSpanElement);
  const fullscreenOpenPdf = byId('fullscreen-open-pdf', HTMLAnchorElement);

  let activeIndex = -1;

  function closeFullscreen() {
    if (fullscreenModal.open) fullscreenModal.close();
  }

  function showPanel(titleId: string) {
    // Si cambia el contenido del panel, el visor anterior ya no corresponde
    closeFullscreen();
    panelEl.setAttribute('aria-labelledby', titleId);
    showFromTop(panelEl);
  }

  function openPiece(index: number) {
    const cert = certificates[index];
    if (!cert) return;
    activeIndex = index;
    history.replaceState(null, '', `#${cert.slug}`);
    clearHover();

    paneCert.classList.remove('hidden');
    paneContact.classList.add('hidden');
    eyebrowEl.textContent = `${strings.credentialEyebrow}${String(index + 1).padStart(2, '0')}`;

    metaEl.textContent = `${cert.issuer.toUpperCase()} · ${cert.year}`;
    titleEl.textContent = cert.fullTitle;
    descEl.textContent = cert.description;
    downloadLink.href = encodeURI(cert.file);
    panelImg.src = cert.texture;
    panelImg.alt = cert.fullTitle;

    showPanel('lab-panel-title');
  }

  function openContact() {
    clearHover();

    paneCert.classList.add('hidden');
    paneContact.classList.remove('hidden');
    eyebrowEl.textContent = strings.contactEyebrow;

    showPanel('lab-pane-contact-title');
  }

  function openFullscreen() {
    const cert = certificates[activeIndex];
    if (!cert) return;
    // Un <img> nuevo: el anterior seguiría mostrando su imagen mientras carga la otra
    if (fullscreenImg.getAttribute('src') !== cert.full) {
      // cloneNode devuelve Node en los tipos, pero la copia de un <img> es un <img>
      const next = fullscreenImg.cloneNode(false) as HTMLImageElement;
      next.removeAttribute('src');
      fullscreenImg.replaceWith(next);
      fullscreenImg = next;
      fullscreenImg.src = cert.full;
    }
    fullscreenImg.alt = cert.fullTitle;
    fullscreenTitle.textContent = cert.fullTitle;
    fullscreenIssuer.textContent = `${cert.issuer} — ${cert.year}`;
    fullscreenOpenPdf.href = encodeURI(cert.file);
    if (!fullscreenModal.open) fullscreenModal.showModal();
  }

  // El visor lo cierra el evento 'close' del panel
  function closePanel() {
    if (panelEl.open) panelEl.close();
  }

  fullscreenModal.addEventListener('close', () => {
    if (fullscreenModal.open) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // El evento es asíncrono: si el panel ya se reabrió no se hace nada
  panelEl.addEventListener('close', () => {
    if (panelEl.open) return;
    closeFullscreen();
    if (location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });

  // Lista de respaldo: el clic simple abre el panel
  listEl.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-cert-index]') : null;
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openPiece(Number(a.dataset.certIndex));
  });

  fullscreenBtn.addEventListener('click', openFullscreen);
  panelImgWrapper.addEventListener('click', openFullscreen);

  // #slug abre el certificado y #contact el contacto; sin ellos se cierra el panel
  function syncWithHash() {
    const index = certificates.findIndex((c) => `#${c.slug}` === location.hash);
    if (index >= 0) openPiece(index);
    else if (location.hash === '#contact') openContact();
    else closePanel();
  }

  // Clic simple en un enlace a #contact de esta página: abre sin añadir historial
  function openContactFromLink(e: MouseEvent) {
    const a = samePageLink(e);
    if (!a || a.hash !== '#contact') return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    openContact();
  }

  // El top layer taparía el loader: se aplica cuando termine
  window.whenLoaderDone(() => {
    syncWithHash();
    window.addEventListener('hashchange', syncWithHash);
    document.addEventListener('click', openContactFromLink);
  });

  return { openPiece };
}
