import type { ImageMetadata } from 'astro';
import type { Localized } from '../i18n/ui';
import awsCloudPractitioner from '../assets/certificates/aws-cloud-practitioner.png';
import awsInfraGenai from '../assets/certificates/aws-infra-genai.png';
import awsPromptEngineering from '../assets/certificates/aws-prompt-engineering.png';
import ciscoIntroCybersecurityBadge from '../assets/certificates/cisco-intro-cybersecurity-badge.png';
import ciscoExploringNetworking from '../assets/certificates/cisco-exploring-networking.png';
import awsWorkshopGenai from '../assets/certificates/aws-workshop-genai.png';
import awsResponsibleAi from '../assets/certificates/aws-responsible-ai.png';
import ciscoGettingStarted from '../assets/certificates/cisco-getting-started.png';
import awsGenaiExecutives from '../assets/certificates/aws-genai-executives.png';
import ciscoCybersecPacketTracer from '../assets/certificates/cisco-cybersec-packet-tracer.png';
import toeflJunior from '../assets/certificates/toefl-junior.png';

export interface Certificate {
  slug: string;
  title: string | Localized;
  fullTitle: string | Localized;
  issuer: string;
  year: string;
  /** Archivo original servido desde public/. */
  file: string;
  image: ImageMetadata;
  description: Localized;
  rect: { x: number; y: number; w: number; h: number };
}

export const labCertificates: Certificate[] = [
  {
    slug: 'aws-cloud-practitioner',
    title: 'AWS Cloud Practitioner',
    fullTitle: 'AWS Cloud Practitioner Essentials',
    issuer: 'Amazon Web Services',
    year: '2026',
    file: '/Certificados/AWS Cloud Practitioner Essentials.pdf',
    image: awsCloudPractitioner,
    description: {
      es: 'Amazon Web Services, 2026 — Fundamentos de arquitectura en la nube, cómputo EC2/Lambda, almacenamiento S3, redes VPC, seguridad IAM y modelos de costos en AWS.',
      en: 'Amazon Web Services, 2026 — Fundamentals of cloud architecture, EC2/Lambda compute, S3 storage, VPC networking, IAM security and AWS cost models.',
    },
    rect: { x: 80, y: 80, w: 440, h: 340 },
  },
  {
    slug: 'aws-infra-genai',
    title: {
      es: 'Charla: Infraestructura con GenAI',
      en: 'Talk: Infrastructure with GenAI',
    },
    fullTitle: {
      es: 'Charla: AWS — Generación de Infraestructura con IA Generativa',
      en: 'Talk: AWS — Infrastructure Generation with Generative AI',
    },
    issuer: 'Universidad Católica de Santiago de Guayaquil',
    year: '2025',
    file: '/Certificados/AWS - Generacion de Infrestructura con Inteligencia Artificial Generativa.png',
    image: awsInfraGenai,
    description: {
      es: 'Universidad Católica de Santiago de Guayaquil, 2025 — Asistencia a una charla de 2 horas sobre generación de infraestructura en AWS con Inteligencia Artificial Generativa.',
      en: 'Universidad Católica de Santiago de Guayaquil, 2025 — Attendance at a 2-hour talk on infrastructure generation on AWS with Generative Artificial Intelligence.',
    },
    rect: { x: 870, y: 60, w: 450, h: 318 },
  },
  {
    slug: 'aws-prompt-engineering',
    title: 'Prompt Engineering',
    fullTitle: 'AWS Essentials of Prompt Engineering',
    issuer: 'Amazon Web Services',
    year: '2025',
    file: '/Certificados/AWS Essentials of Prompt Engineering.pdf',
    image: awsPromptEngineering,
    description: {
      es: 'Amazon Web Services, 2025 — Diseño estructurado de prompts, técnicas Zero-Shot, Few-Shot y Chain-of-Thought para optimización de modelos fundacionales.',
      en: 'Amazon Web Services, 2025 — Structured prompt design, Zero-Shot, Few-Shot and Chain-of-Thought techniques for optimizing foundation models.',
    },
    rect: { x: 1680, y: 70, w: 430, h: 332 },
  },
  {
    slug: 'cisco-intro-cybersecurity-badge',
    title: {
      es: 'Insignia de Ciberseguridad',
      en: 'Cybersecurity Badge',
    },
    fullTitle: 'Introduction to Cybersecurity (Cisco Badge)',
    issuer: 'Cisco Networking Academy',
    year: '2026',
    file: '/Certificados/introduction-to-cybersecurity.png',
    image: ciscoIntroCybersecurityBadge,
    description: {
      es: 'Cisco Networking Academy, 2026 — Insignia oficial verificada en defensa de activos, análisis de amenazas cibernéticas y seguridad operativa.',
      en: 'Cisco Networking Academy, 2026 — Official verified badge in asset defense, cyber threat analysis and operational security.',
    },
    rect: { x: 2240, y: 95, w: 300, h: 300 },
  },
  {
    slug: 'cisco-exploring-networking',
    title: 'Exploring Networking',
    fullTitle: 'Exploring Networking with Cisco Packet Tracer',
    issuer: 'Cisco Networking Academy',
    year: '2026',
    file: '/Certificados/Exploring_Networking_with_Cisco_Packet_Tracer.pdf',
    image: ciscoExploringNetworking,
    description: {
      es: 'Cisco Networking Academy, 2026 — Diseño, simulación y diagnóstico de redes LAN/WAN, direccionamiento IP y protocolos de enrutamiento en Cisco Packet Tracer.',
      en: 'Cisco Networking Academy, 2026 — Design, simulation and troubleshooting of LAN/WAN networks, IP addressing and routing protocols in Cisco Packet Tracer.',
    },
    rect: { x: 120, y: 540, w: 470, h: 318 },
  },
  {
    slug: 'aws-workshop-genai',
    title: {
      es: 'Workshop: App con GenAI',
      en: 'Workshop: App with GenAI',
    },
    fullTitle: {
      es: 'Workshop: Crea tu primera aplicación con Gen AI en AWS',
      en: 'Workshop: Build your first app with Gen AI on AWS',
    },
    issuer: 'Universidad Católica de Santiago de Guayaquil',
    year: '2025',
    file: '/Certificados/Workshop Crea tu primera aplicacion con Gen Al en AWS.png',
    image: awsWorkshopGenai,
    description: {
      es: 'Universidad Católica de Santiago de Guayaquil, 2025 — Taller de 4 horas sobre creación de aplicaciones con IA Generativa y servicios en la nube de AWS, dentro de la Semana de la Internacionalización.',
      en: 'Universidad Católica de Santiago de Guayaquil, 2025 — 4-hour workshop on building applications with Generative AI and AWS cloud services, as part of Internationalization Week.',
    },
    rect: { x: 890, y: 490, w: 455, h: 320 },
  },
  {
    slug: 'aws-responsible-ai',
    title: 'Responsible AI',
    fullTitle: 'AWS Introduction to Responsible AI',
    issuer: 'Amazon Web Services',
    year: '2025',
    file: '/Certificados/AWS Introduction to Responsible AI.pdf',
    image: awsResponsibleAi,
    description: {
      es: 'Amazon Web Services, 2025 — Marcos de equidad, explicabilidad, privacidad, seguridad y gobernanza responsable en sistemas de Inteligencia Artificial.',
      en: 'Amazon Web Services, 2025 — Frameworks for fairness, explainability, privacy, security and responsible governance in Artificial Intelligence systems.',
    },
    rect: { x: 1650, y: 510, w: 430, h: 332 },
  },
  {
    slug: 'cisco-getting-started',
    title: 'Cisco Packet Tracer',
    fullTitle: 'Getting Started with Cisco Packet Tracer',
    issuer: 'Cisco Networking Academy',
    year: '2026',
    file: '/Certificados/Getting_Started_with_Cisco_Packet_Tracer.pdf',
    image: ciscoGettingStarted,
    description: {
      es: 'Cisco Networking Academy, 2026 — Configuración de dispositivos de red virtuales, switches, routers y telemetría de paquetes en entornos simulados.',
      en: 'Cisco Networking Academy, 2026 — Configuration of virtual network devices, switches, routers and packet telemetry in simulated environments.',
    },
    rect: { x: 2200, y: 500, w: 465, h: 315 },
  },
  {
    slug: 'aws-genai-executives',
    title: {
      es: 'Estrategia GenAI',
      en: 'GenAI Strategy',
    },
    fullTitle: 'AWS Generative AI for Executives',
    issuer: 'Amazon Web Services',
    year: '2025',
    file: '/Certificados/AWS Generative AI for Executives.pdf',
    image: awsGenaiExecutives,
    description: {
      es: 'Amazon Web Services, 2025 — Curso introductorio sobre la adopción de Inteligencia Artificial Generativa en empresas y sus casos de uso.',
      en: 'Amazon Web Services, 2025 — Introductory course on adopting Generative Artificial Intelligence in companies and its use cases.',
    },
    rect: { x: 240, y: 980, w: 430, h: 332 },
  },
  {
    slug: 'cisco-cybersec-packet-tracer',
    title: {
      es: 'Certificado de Ciberseguridad',
      en: 'Cybersecurity Certificate',
    },
    fullTitle: {
      es: 'Introducción a Ciberseguridad',
      en: 'Introduction to Cybersecurity',
    },
    issuer: 'Cisco Networking Academy',
    year: '2026',
    file: '/Certificados/Introducción_a_Ciberseguridad_with_Cisco_Packet_Tracer.pdf',
    image: ciscoCybersecPacketTracer,
    description: {
      es: 'Cisco Networking Academy, 2026 — Curso introductorio de ciberseguridad ofrecido por la Universidad Católica de Santiago de Guayaquil.',
      en: 'Cisco Networking Academy, 2026 — Introductory cybersecurity course offered by Universidad Católica de Santiago de Guayaquil.',
    },
    rect: { x: 820, y: 950, w: 465, h: 315 },
  },
  {
    slug: 'toefl-junior',
    title: 'TOEFL Junior (B1)',
    fullTitle: 'TOEFL Junior Standard',
    issuer: 'ETS',
    year: '2024',
    file: '/Certificados/TOEFL Junior.pdf',
    image: toeflJunior,
    description: {
      es: 'ETS, 2024 — Examen TOEFL Junior Standard con 825 puntos: nivel B1 en comprensión auditiva, gramática y vocabulario, y lectura.',
      en: 'ETS, 2024 — TOEFL Junior Standard exam with 825 points: B1 level in listening comprehension, grammar and vocabulary, and reading.',
    },
    rect: { x: 1440, y: 960, w: 448, h: 320 },
  },
];

export const cluster = { w: 2800, h: 1420 };
