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
  /** 'lab' apunta a la página de certificados del idioma activo. */
  link?: { kind: 'external'; href: string } | { kind: 'lab' };
  githubUrl?: string;
}

export const projects: Project[] = [
  {
    slug: 'veritask',
    title: 'VeriTask.Cloud',
    client: 'VeriTask.cloud',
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
        'Arquitectura serverless con React + Vite en frontend y Hono sobre Cloudflare Workers en backend.',
        'Persistencia distribuida en la nube utilizando Cloudflare D1 (SQLite en el edge) y almacenamiento R2.',
        'Autenticación segura basada en JWT con manejo de sesiones y validaciones estrictas de formularios.',
        'Operaciones CRUD completas con validación de esquemas en cliente y servidor.',
      ],
      en: [
        'Serverless architecture with React + Vite on the frontend and Hono on Cloudflare Workers on the backend.',
        'Distributed cloud persistence using Cloudflare D1 (SQLite at the edge) and R2 storage.',
        'Secure JWT-based authentication with session handling and strict form validation.',
        'Complete CRUD operations with schema validation on client and server.',
      ],
    },
    stack: ['React', 'Vite', 'Hono', 'Serverless', 'Cloudflare Workers', 'Cloudflare D1 & R2', 'JWT'],
    link: { kind: 'external', href: 'https://veritask.cloud' },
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
    slug: 'aws-genai',
    title: 'AWS & GenAI Architecture',
    client: 'AWS Training · UCSG',
    role: { es: 'Formación en Cloud e IA', en: 'Cloud & AI Training' },
    year: '2025—2026',
    color: '#3A52A8',
    ink: 'var(--color-ink)',
    badge: 'CLOUD // GENERATIVE AI',
    summary: {
      es: 'Infraestructura en la nube, ingeniería de prompts y aplicaciones impulsadas por Inteligencia Artificial Generativa en AWS.',
      en: 'Cloud infrastructure, prompt engineering and applications powered by Generative Artificial Intelligence on AWS.',
    },
    details: {
      es: [
        'AWS Cloud Practitioner Essentials y charla (UCSG) sobre Generación de Infraestructura con IA Generativa.',
        'Workshop de 4 horas (UCSG): construcción de aplicaciones con IA Generativa en Amazon Web Services.',
        'AWS Essentials of Prompt Engineering & Introduction to Responsible AI.',
      ],
      en: [
        'AWS Cloud Practitioner Essentials and a talk (UCSG) on Infrastructure Generation with Generative AI.',
        '4-hour workshop (UCSG): building applications with Generative AI on Amazon Web Services.',
        'AWS Essentials of Prompt Engineering & Introduction to Responsible AI.',
      ],
    },
    stack: ['AWS Cloud', 'Generative AI', 'Prompt Engineering', 'Cloud Architecture'],
    link: { kind: 'lab' },
  },
  {
    slug: 'networking-security',
    title: 'Cisco Net & CyberSec',
    client: 'Cisco Networking Academy',
    role: { es: 'Formación en redes y seguridad', en: 'Networking & Security Training' },
    year: '2025—2026',
    color: '#1A7A82',
    ink: 'var(--color-ink)',
    badge: 'INFRASTRUCTURE // SECURITY',
    summary: {
      es: 'Simulación de topologías de red, protocolos de enrutamiento y fundamentos de ciberseguridad defensiva.',
      en: 'Network topology simulation, routing protocols and fundamentals of defensive cybersecurity.',
    },
    details: {
      es: [
        'Exploring Networking with Cisco Packet Tracer & Configuración de topologías LAN/WAN.',
        'Introducción a la Ciberseguridad: protección de activos, análisis de vulnerabilidades y entornos Linux (Fedora, Ubuntu, Kali).',
        'Integración de hardware/software con C++ y Arduino IDE.',
      ],
      en: [
        'Exploring Networking with Cisco Packet Tracer & configuration of LAN/WAN topologies.',
        'Introduction to Cybersecurity: asset protection, vulnerability analysis and Linux environments (Fedora, Ubuntu, Kali).',
        'Hardware/software integration with C++ and Arduino IDE.',
      ],
    },
    stack: ['Cisco Packet Tracer', 'Cybersecurity', 'Linux (Fedora/Kali)', 'C++'],
    link: { kind: 'lab' },
  },
];
