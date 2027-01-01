/** Textura con las letras del titular, medidas palabra por palabra desde el DOM real. */
import type { GL } from './trail-field';
import { PARAMS } from './params';

// Padding amplio alrededor del H1 para que el UV warp (warpStrength = 0.5) nunca se recorte
const PAD = 68;

interface TextElements {
  heading: HTMLElement;
  inner: HTMLElement;
  canvas: HTMLCanvasElement;
}

export function createStatementText(gl: GL, { heading, inner, canvas }: TextElements) {
  const sourceCanvas = document.createElement('canvas');
  const sourceCtx = sourceCanvas.getContext('2d');
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  /**
   * Pinta las letras y ajusta el lienzo al titular. `resizeGrid` recibe el aspecto
   * antes de medir. Devuelve null si no se pudo pintar.
   */
  function paint(resizeGrid: (aspectScaleY: number) => void) {
    if (gl.isContextLost() || !sourceCtx) return null;
    const hRect = heading.getBoundingClientRect();
    if (hRect.width <= 0 || hRect.height <= 0) return null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fullW = Math.round(hRect.width + PAD * 2);
    const fullH = Math.round(hRect.height + PAD * 2);

    // Ajustar la cuadrícula para mantener celdas cuadradas proporcionales a un stage 16:10
    const rawAspect = fullW / Math.max(1, fullH);
    resizeGrid(rawAspect / 1.6);

    canvas.hidden = false; // Nace oculto: sin tamaño ni posición movería la página
    canvas.style.left = `${-PAD}px`;
    canvas.style.top = `${-PAD}px`;
    canvas.style.width = `${fullW}px`;
    canvas.style.height = `${fullH}px`;
    canvas.width = Math.round(fullW * dpr);
    canvas.height = Math.round(fullH * dpr);

    sourceCanvas.width = canvas.width;
    sourceCanvas.height = canvas.height;
    sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sourceCtx.clearRect(0, 0, fullW, fullH);

    const cs = window.getComputedStyle(heading);
    sourceCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in sourceCtx && cs.letterSpacing && cs.letterSpacing !== 'normal') {
      sourceCtx.letterSpacing = cs.letterSpacing;
    }
    sourceCtx.fillStyle = '#ffffff';
    // Línea base real de la fuente: 'top' depende de cada tipografía y desplazaba las letras respecto al DOM
    sourceCtx.textBaseline = 'alphabetic';
    const ascent = sourceCtx.measureText('H').fontBoundingBoxAscent;

    // Medir cada fragmento desde el nodo de texto del DOM para alineación tipográfica exacta.
    // Se separa tras los guiones: "full-stack" puede partirse entre dos líneas
    const textNode = inner.firstChild;
    const innerRect = inner.getBoundingClientRect();
    if (textNode && textNode.nodeType === Node.TEXT_NODE) {
      const raw = textNode.textContent || '';
      const range = document.createRange();
      const regex = /[^\s-]*-+|[^\s-]+/g;
      let match;
      while ((match = regex.exec(raw)) !== null) {
        range.setStart(textNode, match.index);
        range.setEnd(textNode, match.index + match[0].length);
        const r = range.getBoundingClientRect();
        const wx = r.left - innerRect.left;
        const wy = r.top - innerRect.top;
        sourceCtx.fillText(match[0], PAD + wx, PAD + wy + ascent);
      }
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);

    const cRect = canvas.getBoundingClientRect();
    return {
      left: cRect.left,
      top: cRect.top,
      width: Math.max(1, cRect.width),
      height: Math.max(1, cRect.height),
    };
  }

  /** Alto de la rejilla para que las celdas sigan siendo cuadradas. */
  const gridHeight = (aspectScaleY: number) => Math.max(72, Math.round(PARAMS.grid / Math.max(1, aspectScaleY)));

  return { texture, source: sourceCanvas, paint, gridHeight };
}
