/** WebGL del lienzo: programa, malla, texturas, matrices y dibujo. No guarda estado de la cámara. */
import type { Vec2 } from '../shared/motion';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';
import type { LabCertificate, Tile } from './types';

const CAM_Z = 1200; // Distancia de la cámara en perspectiva
const PLANE_SEGMENTS = 20;
/** #141414 (20/255), mientras la textura no ha cargado. */
const PLANE_GRAY = 0.0784;

export interface SceneFrame {
  viewW: number;
  viewH: number;
  strength: Vec2;
  alpha: number;
  tiles: Tile[];
  /** Aberración por cursor de cada certificado. */
  hoverSplit: Vec2[];
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('[lab] Error al compilar un shader:', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function createProgram(gl: WebGLRenderingContext) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[lab] Error al enlazar los shaders:', gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);
  return prog;
}

function buildSubdividedPlane(segX: number, segY: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iy = 0; iy <= segY; iy++) {
    const y = iy / segY - 0.5;
    for (let ix = 0; ix <= segX; ix++) {
      const x = ix / segX - 0.5;
      positions.push(x, -y, 0);
      uvs.push(ix / segX, iy / segY);
      if (iy < segY && ix < segX) {
        const a = ix + iy * (segX + 1);
        const b = ix + (iy + 1) * (segX + 1);
        const c = ix + (iy + 1) * (segX + 1) + 1;
        const d = ix + iy * (segX + 1) + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
  }
  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

/** Sube la malla y conecta sus atributos. Devuelve el número de índices. */
function uploadPlane(gl: WebGLRenderingContext, prog: WebGLProgram) {
  const geo = buildSubdividedPlane(PLANE_SEGMENTS, PLANE_SEGMENTS);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.uvs, gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(prog, 'uv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

  return geo.indices.length;
}

function makePerspective(fovRad: number, aspect: number, near: number, far: number) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function makeModelMatrix(x: number, y: number, z: number, sx: number, sy: number) {
  const out = new Float32Array(16);
  out[0] = sx;
  out[5] = sy;
  out[10] = 1;
  out[12] = x;
  out[13] = y;
  out[14] = z;
  out[15] = 1;
  return out;
}

/** null si no hay WebGL o fallan los shaders. */
export function createGlScene(canvas: HTMLCanvasElement, certificates: LabCertificate[]) {
  const context = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!context) {
    console.warn('[lab] WebGL no disponible: se muestra la lista de certificados.');
    return null;
  }
  const gl: WebGLRenderingContext = context; // ya sin null dentro de las funciones
  const prog = createProgram(gl);
  if (!prog) return null;
  const indexCount = uploadPlane(gl, prog);

  const uniform = (name: string) => gl.getUniformLocation(prog, name);
  const uModelMatrix = uniform('uModelMatrix');
  const uProjectionMatrix = uniform('uProjectionMatrix');
  const uStrength = uniform('uStrength');
  const uBend = uniform('uBend');
  const uViewportSizes = uniform('uViewportSizes');
  const uImageSizes = uniform('uImageSizes');
  const uPlaneSizes = uniform('uPlaneSizes');
  const uColor = uniform('uColor');
  const uHasTexture = uniform('uHasTexture');
  const uOpacity = uniform('uOpacity');
  const uHover = uniform('uHover');
  const uTexture = uniform('uTexture');

  let materials: { cert: LabCertificate; tex: WebGLTexture; hasTexture: number; imgW: number; imgH: number }[] = [];
  let projection = new Float32Array(16);

  /**
   * Crea las texturas y carga las imágenes. `onAllSettled` llega cuando todas han
   * cargado o fallado; `onTexture`, con cada una que carga.
   */
  function loadTextures({ onAllSettled, onTexture }: { onAllSettled: () => void; onTexture: () => void }) {
    let pending = 0;
    materials = certificates.map((cert) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // 1x1 pixel placeholder mientras decodifica la imagen
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 255]));

      const mat = { cert, tex, hasTexture: 0, imgW: cert.rect.w, imgH: cert.rect.h };

      pending++;
      const img = new Image();
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        mat.imgW = img.naturalWidth || cert.rect.w;
        mat.imgH = img.naturalHeight || cert.rect.h;
        mat.hasTexture = 1;
        if (--pending === 0) onAllSettled();
        onTexture();
      };
      img.onerror = () => {
        if (--pending === 0) onAllSettled();
      };
      img.src = cert.texture;

      return mat;
    });
  }

  function resize(viewW: number, viewH: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = viewW * dpr;
    canvas.height = viewH * dpr;
    const fovRad = 2 * Math.atan(viewH / 2 / CAM_Z);
    projection = makePerspective(fovRad, viewW / viewH, 100, 2400);
  }

  function draw({ viewW, viewH, strength, alpha, tiles, hoverSplit }: SceneFrame) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.uniformMatrix4fv(uProjectionMatrix, false, projection);
    gl.uniform2f(uViewportSizes, viewW, viewH);
    gl.uniform1f(uBend, 0.85 * viewH);
    gl.uniform2f(uStrength, strength.x, strength.y);
    gl.uniform1f(uOpacity, alpha);
    gl.uniform3f(uColor, PLANE_GRAY, PLANE_GRAY, PLANE_GRAY);

    for (const tile of tiles) {
      const mat = materials[tile.index];
      const hSplit = hoverSplit[tile.index];
      if (!mat || !hSplit) continue;

      const worldX = tile.left + tile.width / 2 - viewW / 2;
      const worldY = viewH / 2 - (tile.top + tile.height / 2);

      gl.uniformMatrix4fv(uModelMatrix, false, makeModelMatrix(worldX, worldY, -CAM_Z, tile.width, tile.height));
      gl.uniform2f(uImageSizes, mat.imgW, mat.imgH);
      gl.uniform2f(uPlaneSizes, mat.cert.rect.w, mat.cert.rect.h);
      gl.uniform1f(uHasTexture, mat.hasTexture);
      gl.uniform2f(uHover, hSplit.x, hSplit.y);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mat.tex);
      gl.uniform1i(uTexture, 0);

      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    }
  }

  return { loadTextures, resize, draw };
}

export type GlScene = NonNullable<ReturnType<typeof createGlScene>>;
