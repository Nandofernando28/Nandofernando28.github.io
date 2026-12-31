export const LANGS = ['es', 'en'] as const;
export type Lang = (typeof LANGS)[number];
/** Clave de localStorage con el idioma elegido. */
export const LANG_STORAGE_KEY = 'nando_lang';
/** Las rutas en inglés llevan este prefijo. */
export const EN_PATH = '/en';
export const EN_PREFIX = /^\/en(?=\/|$)/;
export type Localized<T = string> = Record<Lang, T>;
/** Un texto por cada especie de la animación ASCII. */
type EraLabels = [string, string, string, string, string];

const es = {
  homeTitle: 'Fernando Morán | Desarrollador Full-Stack',
  homeDescription:
    'Fernando Morán es desarrollador full-stack y estudiante de Ingeniería en Ciencias de la Computación, enfocado en crear sistemas web con precisión.',
  labTitle: 'Certificados | Fernando Morán',
  labDescription: 'Certificados y formación técnica de Fernando Morán en AWS, redes, ciberseguridad e inglés.',
  notFoundTitle: '404 — Página no encontrada | Fernando Morán',
  notFoundDescription: 'La ruta solicitada no existe dentro del archivo de Fernando Morán.',
  notFoundHomeLabel: 'Inicio — Fernando Morán',
  notFoundStatus: 'ESTADO // 404 NO ENCONTRADO',
  notFoundReturnHome: 'Volver al inicio ↗',
  notFoundExplanation: 'La coordenada solicitada no existe o fue reubicada dentro del portafolio.',
  notFoundMessage: 'Esta página no existe.',
  notFoundGoHome: 'Ir al Portafolio Principal',
  notFoundBrowse: 'Explorar Certificados',
  loading: 'Cargando',

  navWork: 'Trabajo',
  navAbout: 'Perfil',
  navCertificates: 'Certificados',
  navContact: 'Contacto',
  languageGroup: 'Idioma',

  statement:
    'Soy Fernando Morán, desarrollador full-stack en formación. Construí VeriTask, una plataforma web para gestionar flotas de maquinaria pesada, y busco una pasantía.',
  portraitAlt: 'Retrato de Fernando Morán',
  servicesLabel: 'Servicios:',
  servicesValue: 'Full-Stack, Cloud e IA',
  availabilityLabel: 'Disponibilidad:',
  availabilityValue: 'Disponible para pasantías',
  scrollHint: 'Desliza / Arrastra →',
  depthOn: 'Activar cámara 3D',
  depthOff: 'Apagar cámara',
  depthNote: 'El vídeo no sale de tu equipo',
  depthAsking: 'Acepta el permiso de la cámara',
  depthLoading: 'Preparando…',
  depthActive: 'Mueve la cabeza',
  depthUnseen: 'No veo tu cara con «{camera}»',
  depthSwitch: 'Probar otra cámara',
  depthOnlyCamera: 'No hay otra cámara disponible',
  depthDenied: 'Permiso de cámara denegado',
  depthMissing: 'Cámara no disponible',
  depthFailed: 'No se pudo iniciar la cámara',
  client: 'Cliente',
  role: 'Rol',
  viewDetail: 'Ver detalle',
  prevProject: 'Proyecto anterior',
  nextProject: 'Proyecto siguiente',
  projectPosition: '{title}, {n} de {total}',
  viewProject: 'Ver proyecto',
  close: 'Cerrar [ESC]',
  contributions: 'Aportes clave y arquitectura',
  techStack: 'Tecnologías',
  detailEyebrow: 'DETALLE // VISTA',
  projectEyebrow: 'PROYECTO // 0',
  aboutEyebrow: '01 // PERFIL Y CV',
  contactEyebrow: '02 // CONTACTO',
  visitLive: 'Visitar aplicación en vivo ({client}) ↗',
  exploreCertificates: 'Explorar Certificados ↗',
  githubCode: 'Código en GitHub ↗',

  aboutDegree: 'Ingeniería en Ciencias de la Computación · UCSG (6to Semestre)',
  downloadCvPdf: 'Descargar CV (PDF) ↗',
  goToCertificates: 'Ir a Certificados ↗',
  aboutBio:
    'Desarrollador full-stack con experiencia construyendo sistemas web modernos en producción (React, Hono, Cloudflare Workers, D1/R2 y Node.js). Enfocado en diseñar arquitecturas limpias, autenticación segura con JWT, bases de datos relacionales normalizadas e interfaces con precisión editorial.',
  aboutLanguagesWebTitle: '01. Lenguajes & Web',
  aboutDataTitle: '02. Bases de Datos & Cloud',
  aboutDataText: 'SQLite, Cloudflare D1 & R2, Normalización SQL, AWS Cloud & Generative AI.',
  aboutToolsTitle: '03. Entornos & Herramientas',
  aboutSpokenTitle: '04. Idiomas',
  aboutSpokenText: 'Español (Nativo) · Inglés Intermedio B1 (TOEFL Junior, 2024).',

  contactHeading: 'Trabajemos juntos.',
  contactText:
    'Disponible para oportunidades de desarrollo Full-Stack, pasantías de ingeniería de software y proyectos web a medida.',
  email: 'Correo',
  profilesAndCv: 'Perfiles y CV',
  downloadCv: 'Descargar CV',

  evolutionTitle: 'Evolución del coder',
  parade: 'DESFILE',
  morph: 'MORFO',
  modeTitle: 'Cambiar modo: Desfile / Caminante individual (Metamorfosis)',
  speedTitle: 'Ajustar velocidad',
  pause: 'PAUSA',
  asciiLabel: 'Animación ASCII de la evolución del ser humano caminando hacia la derecha',
  epoch: '3.8M a. C. → 2026 d. C. // LA MARCHA DEL PROGRESO',
  eraLabels: [
    '3.8M a. C. · Pan troglodytes (marcha sobre nudillos)',
    '2.4M a. C. · Australopithecus (primeros pasos bípedos)',
    '1.5M a. C. · Homo erectus (fuego y herramientas)',
    '200K a. C. · Homo sapiens (lenguaje, arte y razón)',
    '2026 d. C. · Desarrollador Full-Stack (construyendo en la terminal)',
  ] satisfies EraLabels as EraLabels,

  certificate: 'Certificado',
  certificates: 'Certificados',
  labHint: 'Arrastra o desplázate en cualquier dirección',
  credentialEyebrow: 'CERTIFICADO // ',
  credentialEyebrowDefault: 'CERTIFICADO // VISTA',
  viewFullscreen: 'Ver en pantalla completa',
  downloadOriginal: 'Descargar original ↗',
  previewHint: 'Vista previa (clic para ampliar)',
  previewAlt: 'Vista previa del certificado',
  enlargePreview: 'Ampliar certificado',
  openOriginal: 'Abrir archivo original ↗',
  fullscreenAlt: 'Certificado en pantalla completa',
  fullscreenHint: 'Presiona ESC o haz clic fuera para salir de pantalla completa',
  openCredential: 'abrir certificado',
  viewAsList: 'Ver como lista',
  viewAsCanvas: 'Ver como lienzo',
};

export type Dictionary = typeof es;

const en: Dictionary = {
  homeTitle: 'Fernando Morán | Full-Stack Developer',
  homeDescription:
    'Fernando Morán is a full-stack developer and computer science student building precise web systems.',
  labTitle: 'Certificates | Fernando Morán',
  labDescription: 'Certificates and technical training of Fernando Morán in AWS, networking, cybersecurity and English.',
  notFoundTitle: '404 — Page Not Found | Fernando Morán',
  notFoundDescription: "The requested route does not exist in Fernando Morán's archive.",
  notFoundHomeLabel: 'Home — Fernando Morán',
  notFoundStatus: 'STATUS // 404 NOT FOUND',
  notFoundReturnHome: 'Return Home ↗',
  notFoundExplanation: 'The requested coordinate does not exist or was moved within the portfolio.',
  notFoundMessage: 'Route not found in the current workspace.',
  notFoundGoHome: 'Go to the main portfolio',
  notFoundBrowse: 'Browse certificates',
  loading: 'Loading',

  navWork: 'Work',
  navAbout: 'About',
  navCertificates: 'Certificates',
  navContact: 'Contact',
  languageGroup: 'Language',

  statement:
    "I'm Fernando Morán, a full-stack developer in training. I built VeriTask, a web platform for managing heavy-machinery fleets, and I'm looking for an internship.",
  portraitAlt: 'Portrait of Fernando Morán',
  servicesLabel: 'Services:',
  servicesValue: 'Full-Stack, Cloud & AI',
  availabilityLabel: 'Availability:',
  availabilityValue: 'Open to internships',
  scrollHint: 'Scroll / Drag →',
  depthOn: 'Turn on 3D camera',
  depthOff: 'Turn off camera',
  depthNote: 'Video never leaves your device',
  depthAsking: 'Allow the camera permission',
  depthLoading: 'Getting ready…',
  depthActive: 'Move your head',
  depthUnseen: 'No face found with “{camera}”',
  depthSwitch: 'Try another camera',
  depthOnlyCamera: 'No other camera available',
  depthDenied: 'Camera permission denied',
  depthMissing: 'Camera not available',
  depthFailed: 'The camera could not start',
  client: 'Client',
  role: 'Role',
  viewDetail: 'View Detail',
  prevProject: 'Previous project',
  nextProject: 'Next project',
  projectPosition: '{title}, {n} of {total}',
  viewProject: 'View Project',
  close: 'Close [ESC]',
  contributions: 'Key Contributions & Architecture',
  techStack: 'Tech Stack',
  detailEyebrow: 'DETAIL // VIEW',
  projectEyebrow: 'PROJECT // 0',
  aboutEyebrow: '01 // ABOUT & CV',
  contactEyebrow: '02 // CONTACT',
  visitLive: 'Visit live application ({client}) ↗',
  exploreCertificates: 'Explore Certificates ↗',
  githubCode: 'Code on GitHub ↗',

  aboutDegree: 'Computer Science Engineering · UCSG (6th semester)',
  downloadCvPdf: 'Download CV (PDF) ↗',
  goToCertificates: 'Go to Certificates ↗',
  aboutBio:
    'Full-stack developer with experience building modern web systems in production (React, Hono, Cloudflare Workers, D1/R2 and Node.js). Focused on designing clean architectures, secure JWT authentication, normalized relational databases and interfaces with editorial precision.',
  aboutLanguagesWebTitle: '01. Languages & Web',
  aboutDataTitle: '02. Databases & Cloud',
  aboutDataText: 'SQLite, Cloudflare D1 & R2, SQL normalization, AWS Cloud & Generative AI.',
  aboutToolsTitle: '03. Environments & Tools',
  aboutSpokenTitle: '04. Spoken languages',
  aboutSpokenText: 'Spanish (native) · English, intermediate B1 (TOEFL Junior, 2024).',

  contactHeading: "Let's work together.",
  contactText:
    'Available for Full-Stack development opportunities, software engineering internships and custom web projects.',
  email: 'Email',
  profilesAndCv: 'Profiles & CV',
  downloadCv: 'Download CV',

  evolutionTitle: "Coder's Evolution",
  parade: 'PARADE',
  morph: 'MORPH',
  modeTitle: 'Change mode: Parade / Single walker (Morph)',
  speedTitle: 'Adjust speed',
  pause: 'PAUSED',
  asciiLabel: 'ASCII animation of human evolution walking to the right',
  epoch: '3.8M BCE → 2026 CE // MARCH OF PROGRESS',
  eraLabels: [
    '3.8M BCE · Pan troglodytes (Knuckle-walking)',
    '2.4M BCE · Australopithecus (First bipedal steps)',
    '1.5M BCE · Homo erectus (Fire & tool discovery)',
    '200K BCE · Homo sapiens (Language, art & reason)',
    '2026 CE · Full-Stack Developer (Building in terminal)',
  ],

  certificate: 'Certificate',
  certificates: 'Credentials',
  labHint: 'Drag or scroll in any direction',
  credentialEyebrow: 'CREDENTIAL // ',
  credentialEyebrowDefault: 'CREDENTIAL // VIEW',
  viewFullscreen: 'View full screen',
  downloadOriginal: 'Download original ↗',
  previewHint: 'Preview (click to enlarge)',
  previewAlt: 'Certificate preview',
  enlargePreview: 'Enlarge certificate',
  openOriginal: 'Open original file ↗',
  fullscreenAlt: 'Certificate in full screen',
  fullscreenHint: 'Press ESC or click outside to exit full screen',
  openCredential: 'open credential',
  viewAsList: 'View as list',
  viewAsCanvas: 'View as canvas',
};

export const ui: Record<Lang, Dictionary> = { es, en };

/** Resuelve un valor que puede ser igual en ambos idiomas o localizado. */
export function pick(value: string | Localized, lang: Lang): string {
  return typeof value === 'string' ? value : value[lang];
}

/** Ruta interna en el idioma dado: '/', '/lab', '/en/', '/en/lab'. */
export function localePath(lang: Lang, path: '/' | '/lab'): string {
  if (lang === 'es') return path;
  return path === '/' ? `${EN_PATH}/` : `${EN_PATH}${path}`;
}

/** La misma ruta sin el prefijo /en. */
export function stripEnPrefix(pathname: string): string {
  return pathname.replace(EN_PREFIX, '') || '/';
}
