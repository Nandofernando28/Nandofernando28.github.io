import type { Localized } from '../i18n/ui';

export interface Project {
  slug: string;
  title: string;
  client: string;
  role: Localized;
  year: string;
  color: string;
  ink: string;
  badge: string;
  summary: Localized;
  details: Localized<string[]>;
  stack: string[];
  /** 'demo' es la copia pública, con datos inventados, de un sistema privado. */
  link?: { kind: 'external' | 'demo'; href: string };
  githubUrl?: string;
}

export const projects: Project[] = [
  {
    slug: 'controlatumaquina',
    title: 'ControlaTuMaquina',
    client: 'ControlaTuMaquina',
    role: { es: 'Desarrollador Full-Stack', en: 'Full-Stack Developer' },
    year: '2026',
    color: '#FFCC00',
    ink: 'var(--color-ink)',
    badge: 'SERVERLESS // CLOUDFLARE',
    summary: {
      es: 'Sistema web full-stack para gestión interna con arquitectura serverless sobre Cloudflare Workers, D1 y R2.',
      en: 'Full-stack web system for internal management with a serverless architecture on Cloudflare Workers, D1 and R2.',
    },
    details: {
      es: [
        'Revisiones, mantenimientos, reparaciones, inventario y combustible de cada máquina, con avisos de lo que está por vencer.',
        'Arquitectura serverless con React + Vite en frontend y Hono sobre Cloudflare Workers en backend.',
        'Persistencia distribuida en la nube utilizando Cloudflare D1 (SQLite en el edge) y almacenamiento R2.',
        'Autenticación segura basada en JWT con manejo de sesiones y validaciones estrictas de formularios.',
        'Operaciones CRUD completas con validación de esquemas en cliente y servidor.',
      ],
      en: [
        'Inspections, maintenance, repairs, inventory and fuel for each machine, with alerts for what is about to be due.',
        'Serverless architecture with React + Vite on the frontend and Hono on Cloudflare Workers on the backend.',
        'Distributed cloud persistence using Cloudflare D1 (SQLite at the edge) and R2 storage.',
        'Secure JWT-based authentication with session handling and strict form validation.',
        'Complete CRUD operations with schema validation on client and server.',
      ],
    },
    stack: ['React', 'Vite', 'Hono', 'Serverless', 'Cloudflare Workers', 'Cloudflare D1 & R2', 'JWT'],
    link: { kind: 'demo', href: 'https://controlatumaquina-demo.jfernandomc.workers.dev' },
  },
  {
    slug: 'controlatuobra',
    title: 'ControlaTuObra',
    client: 'ControlaTuObra',
    role: { es: 'Desarrollador Full-Stack', en: 'Full-Stack Developer' },
    year: '2026',
    color: '#A8480F',
    ink: 'var(--color-ink)',
    badge: 'NEXT.JS // CLOUDFLARE',
    summary: {
      es: 'Control de costos de obras civiles: registros diarios, caja chica y margen de cada obra, en lugar de un Excel por obra.',
      en: 'Cost control for civil works: daily logs, petty cash and the margin of each project, replacing one Excel file per project.',
    },
    details: {
      es: [
        'Registro diario de equipos, mano de obra, materiales y transporte, pensado para llenarse desde el celular en la obra.',
        'Fórmulas de costo en un solo módulo, con enteros exactos en lugar de decimales y pruebas que comparan el resultado con el Excel original.',
        'Reglas del negocio en la base de datos: un día cerrado no se modifica sin reabrirlo con un motivo.',
        'Importación de Excel históricos con revisión previa y exportación de los informes a Excel.',
      ],
      en: [
        'Daily log of equipment, labor, materials and transport, designed to be filled in on a phone at the site.',
        'Cost formulas in a single module, using exact integers instead of decimals, with tests that compare the results with the original Excel file.',
        'Business rules in the database: a closed day cannot be changed without reopening it with a reason.',
        'Import of historical Excel files with a review step, and export of reports to Excel.',
      ],
    },
    stack: ['Next.js 16', 'TypeScript', 'React 19', 'Cloudflare Workers', 'Cloudflare D1 & R2', 'Vitest', 'Playwright'],
    link: { kind: 'demo', href: 'https://controlatuobra-demo.jfernandomc.workers.dev' },
  },
  {
    slug: 'alquilatumaquina',
    title: 'alquilatumaquina.com',
    client: 'AlquilaTuMaquina',
    role: { es: 'Desarrollador Full-Stack', en: 'Full-Stack Developer' },
    year: '2026',
    color: '#2F6B4F',
    ink: 'var(--color-ink)',
    badge: 'WEBSITE // ASTRO',
    summary: {
      es: 'Sitio de una empresa de alquiler de maquinaria y obra civil, con catálogo, cotización en línea y panel de administración.',
      en: 'Website for a machinery rental and civil works company, with a catalog, online quote requests and an admin panel.',
    },
    details: {
      es: [
        'Catálogo de maquinaria, obras e importados servido con Astro desde Cloudflare Workers, con los datos en D1 y las fotos en R2.',
        'Carrito de cotización que arma la solicitud y la envía por WhatsApp.',
        'Panel privado para editar el catálogo, sus fotos y las solicitudes, protegido con Cloudflare Access.',
        'Pruebas automáticas de la lógica y de las pantallas en celular y computadora.',
      ],
      en: [
        'Catalog of machinery, works and imported goods served with Astro from Cloudflare Workers, with data in D1 and photos in R2.',
        'Quote cart that builds the request and sends it through WhatsApp.',
        'Private panel to edit the catalog, its photos and the requests, protected with Cloudflare Access.',
        'Automated tests of the logic and of the screens on phone and desktop.',
      ],
    },
    stack: ['Astro 7', 'TypeScript', 'Cloudflare Workers', 'Cloudflare D1 & R2', 'GSAP', 'Playwright'],
    link: { kind: 'external', href: 'https://alquilatumaquina.com' },
  },
  {
    slug: 'cortafuegos-manta',
    title: 'Cortafuegos Manta',
    client: 'SpookyThon 2026 · Track B',
    role: { es: 'Desarrollador Cloud y Full-Stack', en: 'Cloud & Full-Stack Developer' },
    year: '2026',
    color: 'var(--color-accent)',
    ink: 'var(--color-ink)',
    badge: 'SIMULATION // AWS SERVERLESS',
    summary: {
      es: 'Simulador epidemiológico SEIR sobre red de contactos con intervenciones optimizadas por ROI y arquitectura serverless en AWS.',
      en: 'SEIR epidemic simulator over a contact network with ROI-optimized interventions and a serverless architecture on AWS.',
    },
    details: {
      es: [
        'Simulador estocástico SEIR sobre red de contactos multicapa (hogares, hubs urbanos y transporte) calibrado con simulaciones Monte Carlo.',
        "Algoritmo voraz ('Escudo Manta') para asignación óptima de recursos diarios: vacunación en anillo, brigadas de aislamiento y cortafuegos en hubs.",
        'Arquitectura serverless distribuida en AWS: orquestación con Step Functions Express, workers paralelos en AWS Lambda, caché en DynamoDB y almacenamiento en S3.',
        'Consola web interactiva en React 19 + TypeScript + Tailwind CSS con mapa animado en Leaflet, métricas en Recharts y reportes con IA (Amazon Bedrock).',
      ],
      en: [
        'Stochastic SEIR simulator over a multilayer contact network (households, urban hubs and transport) calibrated with Monte Carlo simulations.',
        "Greedy algorithm ('Escudo Manta') for optimal allocation of daily resources: ring vaccination, isolation brigades and firebreaks at hubs.",
        'Distributed serverless architecture on AWS: orchestration with Step Functions Express, parallel workers on AWS Lambda, caching in DynamoDB and storage in S3.',
        'Interactive web console in React 19 + TypeScript + Tailwind CSS with an animated Leaflet map, Recharts metrics and AI reports (Amazon Bedrock).',
      ],
    },
    stack: ['AWS Step Functions', 'AWS Lambda', 'Python 3.12', 'React 19', 'DynamoDB', 'Tailwind CSS', 'Monte Carlo'],
    githubUrl: 'https://github.com/Nandofernando28/jawollin',
  },
  {
    slug: 'bot-telegram-agenda',
    title: 'Telegram Agenda Bot',
    client: 'Open Source · MIT',
    role: { es: 'Desarrollador', en: 'Developer' },
    year: '2026',
    color: '#3A52A8',
    ink: 'var(--color-ink)',
    badge: 'AUTOMATION // APPS SCRIPT',
    summary: {
      es: 'Bot de Telegram que envía cada mañana una nota de voz con el clima, la agenda del día y las tareas de Moodle.',
      en: 'Telegram bot that sends a voice note every morning with the weather, the day’s agenda and Moodle assignments.',
    },
    details: {
      es: [
        'Funciona en Google Apps Script con planes gratuitos: no necesita servidor ni una computadora encendida.',
        'Lee todos los calendarios de Google Calendar y copia las tareas de Moodle a uno propio, con aviso el día anterior.',
        'Voz natural con Gemini, VoiceRSS como respaldo y texto si las dos fallan.',
        'Se configura con comandos desde el chat; con un webhook opcional responde en segundos.',
        'Pruebas automáticas con los servicios de Google simulados.',
      ],
      en: [
        'Runs on Google Apps Script within free plans: no server and no computer left on.',
        'Reads every Google Calendar and copies Moodle assignments to its own calendar, with a reminder the day before.',
        'Natural voice with Gemini, VoiceRSS as a fallback, and plain text if both fail.',
        'Configured with chat commands; an optional webhook makes it reply within seconds.',
        'Automated tests with simulated Google services.',
      ],
    },
    stack: ['Google Apps Script', 'JavaScript', 'Telegram Bot API', 'Gemini', 'Google Calendar', 'Moodle', 'Open-Meteo'],
    githubUrl: 'https://github.com/Nandofernando28/bot-telegram-agenda',
  },
];
