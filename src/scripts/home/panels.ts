/** Panel lateral de la portada (proyecto, perfil y contacto), sus enlaces por hash y su historial. */
import { showFromTop } from '../shared/dialog';
import { byId } from '../shared/dom';
import { samePageLink } from '../shared/links';
import type { HomePageData } from './types';

type PaneId = 'project' | 'about' | 'contact';
/** Paneles accesibles por enlace (#about / #contact). */
type LinkedPaneId = Exclude<PaneId, 'project'>;

/** Lo que guarda la entrada del historial que se añade al abrir un panel. */
type PanelEntry = { panel: LinkedPaneId } | { panel: 'project'; index: number };

const savedEntry = (): PanelEntry | null => (history.state?.panel ? history.state : null);

const isLinkedPane = (id: string): id is LinkedPaneId => id === 'about' || id === 'contact';

export function initPanels({ projects, strings }: HomePageData) {
  const drawer = byId('side-drawer', HTMLDialogElement);
  const eyebrow = byId('drawer-eyebrow', HTMLSpanElement);

  // El nombre accesible del diálogo es el título visible del panel activo
  const panes: Record<PaneId, { content: HTMLElement; titleId: string }> = {
    project: { content: byId('drawer-content-project', HTMLDivElement), titleId: 'drawer-proj-title' },
    about: { content: byId('drawer-content-about', HTMLDivElement), titleId: 'drawer-about-title' },
    contact: { content: byId('drawer-content-contact', HTMLDivElement), titleId: 'drawer-content-contact-title' },
  };
  const linkedLabels: Record<LinkedPaneId, string> = {
    about: strings.aboutEyebrow,
    contact: strings.contactEyebrow,
  };

  const dot = byId('drawer-proj-dot', HTMLSpanElement);
  const year = byId('drawer-proj-year', HTMLSpanElement);
  const title = byId('drawer-proj-title', HTMLHeadingElement);
  const summary = byId('drawer-proj-summary', HTMLParagraphElement);
  const client = byId('drawer-proj-client', HTMLSpanElement);
  const role = byId('drawer-proj-role', HTMLSpanElement);
  const list = byId('drawer-proj-list', HTMLUListElement);
  const stack = byId('drawer-proj-stack', HTMLDivElement);
  const projLink = byId('drawer-proj-link', HTMLAnchorElement);
  const projLinkText = byId('drawer-proj-link-text', HTMLSpanElement);
  const projGithub = byId('drawer-proj-github', HTMLAnchorElement);

  function openDrawer(id: PaneId, label: string) {
    Object.values(panes).forEach((p) => p.content.classList.add('hidden'));
    panes[id].content.classList.remove('hidden');
    eyebrow.textContent = label;
    drawer.setAttribute('aria-labelledby', panes[id].titleId);
    showFromTop(drawer);
  }

  function closeDrawer() {
    if (drawer.open) drawer.close();
  }

  const openInfoPanel = (id: LinkedPaneId) => openDrawer(id, linkedLabels[id]);

  function showProject(index: number) {
    const p = projects[index];
    if (!p) return;

    dot.style.backgroundColor = p.color;
    year.textContent = `${p.badge} — ${p.year}`;
    title.textContent = p.title;
    summary.textContent = p.summary;
    client.textContent = p.client;
    role.textContent = p.role;

    projLink.hidden = !p.link;
    if (p.link) {
      projLink.href = p.link.href;
      projLinkText.textContent = {
        demo: strings.tryDemo,
        external: strings.visitLive.replace('{client}', p.client),
      }[p.link.kind];
    } else {
      projLink.removeAttribute('href');
    }

    projGithub.hidden = !p.githubUrl;
    if (p.githubUrl) {
      projGithub.href = p.githubUrl;
    } else {
      projGithub.removeAttribute('href');
    }

    list.innerHTML = p.details.map((d) => `<li>${d}</li>`).join('');
    stack.innerHTML = p.stack
      .map((s) => `<span class="px-2.5 py-1 text-xs font-mono bg-white/5 border border-[var(--color-line)] rounded">${s}</span>`)
      .join('');

    openDrawer('project', `${strings.projectEyebrow}${index + 1}`);
  }

  function showEntry(entry: PanelEntry) {
    if (entry.panel === 'project') showProject(entry.index);
    else openInfoPanel(entry.panel);
  }

  /** Abre un panel con su propia entrada en el historial, para que Atrás lo cierre. */
  function openEntry(entry: PanelEntry, url?: string) {
    // Si se reabre antes de que el cierre anterior retire su entrada, se reutiliza
    if (savedEntry()) history.replaceState(entry, '', url);
    else history.pushState(entry, '', url);
    showEntry(entry);
  }

  function openProject(index: number) {
    if (projects[index]) openEntry({ panel: 'project', index });
  }

  // Al cerrar se retira la entrada que añadió el panel; si se llegó por enlace directo
  // (#about / #contact) no hay ninguna y solo se limpia el hash.
  // El evento es asíncrono: si el diálogo ya se reabrió no se hace nada
  drawer.addEventListener('close', () => {
    if (drawer.open) return;
    if (savedEntry()) history.back();
    else if (isLinkedPane(location.hash.slice(1))) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });

  // Atrás, adelante, recarga y enlaces #about / #contact. Sin panel en la entrada actual se cierra
  function syncPanel() {
    const id = location.hash.slice(1);
    const entry = savedEntry() ?? (isLinkedPane(id) ? { panel: id } : null);
    // Una entrada antigua puede apuntar a un proyecto que ya no existe
    if (!entry || (entry.panel === 'project' && !projects[entry.index])) closeDrawer();
    else showEntry(entry);
  }

  // Clic simple en un enlace a un panel de esta página
  function openPanelFromLink(e: MouseEvent) {
    const a = samePageLink(e);
    const id = a?.hash.slice(1);
    if (!a || !id || !isLinkedPane(id)) return;
    e.preventDefault();
    openEntry({ panel: id }, a.hash);
  }

  // El top layer taparía el loader: se aplica cuando termine
  window.whenLoaderDone(() => {
    syncPanel();
    window.addEventListener('popstate', syncPanel); // También salta al cambiar el hash
    document.addEventListener('click', openPanelFromLink);
  });

  return { openProject };
}
