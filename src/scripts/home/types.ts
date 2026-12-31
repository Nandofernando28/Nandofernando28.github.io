import type { Project } from '../../data/projects';
import type { Dictionary } from '../../i18n/ui';

/** Proyecto con los textos ya resueltos al idioma de la página. */
export type HomeProject = Omit<Project, 'role' | 'summary' | 'details'> & {
  role: string;
  summary: string;
  details: string[];
};

/** Solo los textos que usan los scripts. */
export type HomeStrings = Pick<
  Dictionary,
  | 'viewDetail'
  | 'projectPosition'
  | 'visitLive'
  | 'exploreCertificates'
  | 'aboutEyebrow'
  | 'contactEyebrow'
  | 'projectEyebrow'
  | 'eraLabels'
  | 'epoch'
  | 'pause'
  | 'parade'
  | 'morph'
  | 'depthOn'
  | 'depthOff'
  | 'depthNote'
  | 'depthAsking'
  | 'depthLoading'
  | 'depthActive'
  | 'depthUnseen'
  | 'depthOnlyCamera'
  | 'depthDenied'
  | 'depthMissing'
  | 'depthFailed'
>;

export interface HomePageData {
  projects: HomeProject[];
  strings: HomeStrings;
  labHref: string;
}
