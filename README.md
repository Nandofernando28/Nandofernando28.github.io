# Fernando Morán — Personal Portfolio & Engineering Lab

[![Astro](https://img.shields.io/badge/Astro-7.x-FF5D01?style=flat-square&logo=astro&logoColor=white)](https://astro.build/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![WebGL](https://img.shields.io/badge/WebGL-1.0%20%7C%202.0-990000?style=flat-square&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Portafolio personal y archivo de proyectos de **Fernando Morán** (Desarrollador Full-Stack y estudiante de Ingeniería en Ciencias de la Computación). Diseñado bajo principios de diseño editorial suizo (Swiss Grid), con shaders WebGL interactivos y animaciones tipográficas.

---

## Características y Arquitectura Visual

- **Rastro de cursor en el titular (WebGL)**:
  - Pincel con forma propia sobre las letras, con rampa de color de naranja a amarillo según la velocidad, ruido Simplex 3D y grano.
  - Usa WebGL2 con textura en punto flotante (`RGBA32F`) y, si no está, WebGL1. Sin WebGL queda el texto normal.
- **Portada con profundidad**:
  - Toda la ventana es una habitación con cuadrícula y cada proyecto es un cubo; las cajas se escalonan hacia el fondo a ambos lados de la central y el rastro del titular sale del plano y se dispersa al azar por ese mismo espacio (`src/scripts/home/statement/fragments.ts`). La barra y los recuadros de la izquierda quedan planos por delante, como cristal esmerilado. Está hecho con HTML y transformaciones 3D de CSS, sin motor 3D. Sin JavaScript, los proyectos quedan en una fila que se desplaza.
  - El punto de vista sigue al ratón o, si se activa la cámara, a la posición de la cabeza (MediaPipe Face Landmarker). El vídeo se procesa en el navegador; la librería (unos 7 MB) solo se descarga al pulsar el botón.
  - `@mediapipe/tasks-vision` está fijado a 0.10.35: las versiones 1.x envían métricas de uso a Google.
- **Evolución Humana en ASCII**:
  - Animación enmarcada en la cuadrícula, con modos desfile y caminante (`DESFILE` / `MORFO`), velocidades `0.5X`, `1X` y `1.75X`, y pausa.
- **Carrusel de Proyectos con Física Hermite**:
  - Carrusel infinito con interpolación Hermite: arrastre con inercia, rueda (en pantallas anchas), botones y flechas del teclado.
  - Aberración cromática RGB al moverse y `HoverPill` con `mix-blend-difference` que acompaña al ratón.
- **Panel lateral**:
  - Detalle de cada proyecto (con la demo de los sistemas privados, el sitio en vivo o el código en GitHub), perfil con descarga de CV y contacto: correo y enlaces a GitHub, LinkedIn y CV.
- **Laboratorio de Certificados (`/lab`)**:
  - Lienzo infinito en WebGL que se recorre arrastrando, con la rueda o con las flechas.
  - Panel de detalle, visor a pantalla completa, descarga del archivo original y enlace directo por certificado (`/lab#slug`).
  - Vista de lista como alternativa, que además es el respaldo cuando no hay JavaScript o WebGL.
- **Dos idiomas**:
  - Español en la raíz e inglés en `/en`. El selector recuerda la elección en `localStorage`; si se eligió inglés, las rutas en español llevan a `/en`.
- **Movimiento reducido**:
  - Con `prefers-reduced-motion` no hay loader ni rastro en el titular, el ASCII empieza en pausa y el carrusel y el lienzo se mueven sin inercia ni aberración.
- **Loader Arquitectónico**:
  - Animación vectorial de construcción basada en la marca `N.`, que se muestra una vez por sesión (`sessionStorage`).
- **Identidad & Open Graph**:
  - Favicons, `site.webmanifest` y tarjeta de previsualización `og:image` de 1200×630px para compartir en redes.

---

## Stack Tecnológico

- **Framework**: [Astro](https://astro.build/) (Static Site Generation - SSG)
- **Estilos**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Gráficos & Shaders**: WebGL / WebGL2, GLSL y Canvas 2D
- **Lenguajes**: TypeScript y JavaScript
- **Imágenes**: Optimización nativa con `astro:assets` (WebP)

---

## Instalación y Desarrollo Local

Requiere Node.js 22.23.4 o superior. Clona el repositorio e instala las dependencias:

```bash
git clone https://github.com/Nandofernando28/Nandofernando28.github.io.git
cd Nandofernando28.github.io
npm install
```

Inicia el servidor de desarrollo:

```bash
npm run dev
```

Visita `http://localhost:4321` en tu navegador.

Comprueba los tipos:

```bash
npm run check
```

---

## Compilación para Producción

Genera los archivos estáticos listos para desplegar:

```bash
npm run build
```

Previsualiza la compilación localmente:

```bash
npm run preview
```

Al subir a `main`, GitHub Actions comprueba los tipos, compila y despliega en GitHub Pages (`.github/workflows/deploy.yml`).

---

## Estructura del Proyecto

```text
/
├── .github/workflows/       # Comprobación, compilación y despliegue
├── public/
│   ├── brand/               # Logotipos e isotipos vectoriales (N.)
│   ├── Certificados/        # Documentos originales del /lab
│   ├── cv-fernando-moran.pdf # CV descargable
│   ├── models/              # Modelo de detección facial
│   ├── og-preview.png       # Imagen Open Graph para redes sociales
│   └── site.webmanifest     # Manifiesto web
├── src/
│   ├── assets/              # Retrato e imágenes optimizadas por Astro
│   │   └── certificates/    # Imágenes de los certificados
│   ├── components/          # Navegación, diálogo, contacto, logo y píldora
│   ├── data/                # Proyectos, certificados y datos del sitio
│   ├── i18n/
│   │   └── ui.ts            # Textos en español e inglés
│   ├── layouts/
│   │   └── Layout.astro     # Estructura base, loader y meta-etiquetas
│   ├── pages/
│   │   ├── index.astro      # Portada en español
│   │   ├── lab.astro        # Certificados en español
│   │   ├── 404.astro        # Página 404 bilingüe
│   │   └── en/              # Portada y certificados en inglés
│   ├── scripts/
│   │   ├── shared/          # Utilidades comunes (DOM, movimiento, enlaces, píldora)
│   │   ├── home/            # Carrusel, paneles, retrato, ASCII, titular y profundidad
│   │   └── lab/             # Lienzo WebGL, panel, visor y vista de lista
│   ├── styles/
│   │   └── global.css       # Sistema de rejilla suiza, tipografía y utilidades
│   └── views/               # Portada y /lab, compartidas por ambos idiomas
└── astro.config.mjs
```

---

## Créditos

- El shader del titular está adaptado de [BertovDev/cursor-shader-trail](https://github.com/BertovDev/cursor-shader-trail) (MIT). Ver [licencias de terceros](public/THIRD_PARTY_LICENSES.txt).
- La detección facial usa [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Apache 2.0). Ver [licencias de terceros](public/THIRD_PARTY_LICENSES.txt).
- El ruido simplex es de Ashima Arts (MIT). Ver [licencias de terceros](public/THIRD_PARTY_LICENSES.txt).
- La versión inicial parte del sitio de [Juan Mora Romero](https://juanmoraromero.com): de ahí derivan la composición, las interacciones y parte del código de la portada y de `/lab`. Después se añadieron la portada en 3D (la habitación, los cubos y el punto de vista con ratón o cámara), la versión en inglés y las mejoras de accesibilidad.

---

## Contacto

- **Fernando Morán**
- **Email**: [nandomorancoronel@gmail.com](mailto:nandomorancoronel@gmail.com)
- **LinkedIn**: [fernando-morán](https://www.linkedin.com/in/fernando-mor%C3%A1n)
- **GitHub**: [@Nandofernando28](https://github.com/Nandofernando28)
