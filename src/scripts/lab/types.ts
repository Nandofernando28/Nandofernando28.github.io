import type { Dictionary } from '../../i18n/ui';

/** Certificado con los textos resueltos al idioma y las variantes WebP ya generadas. */
export interface LabCertificate {
  slug: string;
  title: string;
  fullTitle: string;
  issuer: string;
  year: string;
  file: string;
  description: string;
  rect: { x: number; y: number; w: number; h: number };
  texture: string;
  full: string;
  thumb: string;
}

/** Solo los textos que usan los scripts. */
export type LabStrings = Pick<
  Dictionary,
  'certificate' | 'openCredential' | 'credentialEyebrow' | 'contactEyebrow' | 'viewAsList' | 'viewAsCanvas'
>;

export interface LabPageData {
  certificates: LabCertificate[];
  /** Tamaño del bloque de certificados que se repite sin fin. */
  cluster: { w: number; h: number };
  strings: LabStrings;
}

/** Una repetición visible de un certificado, en píxeles del lienzo. */
export interface Tile {
  index: number;
  left: number;
  top: number;
  width: number;
  height: number;
}
