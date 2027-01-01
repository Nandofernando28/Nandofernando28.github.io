/**
 * Rastro de cursor con forma propia sobre el titular.
 * Adaptado de BertovDev/cursor-shader-trail — Copyright (c) 2026 Bautista Berto,
 * licencia MIT. Ver /THIRD_PARTY_LICENSES.txt
 */
import { byId } from '../../shared/dom';
import type { Vec2 } from '../../shared/motion';
import type { DepthSpace } from '../depth/scene';
import { createFragments, LIFT_SPEED } from './fragments';
import { bindInk } from './ink';
import { PARAMS } from './params';
import { linkProgram } from './program';
import { FS_SRC, VS_SRC } from './shaders';
import { createStatementText } from './text';
import { createTrailField, type GL } from './trail-field';

const UNIFORMS = [
  'uTrailTex',
  'uSourceTex',
  'uWarpStrength',
  'uLiftSpeed',
  'uGrid',
  'uTrailBlurRadius',
  'uIntroReveal',
  'uIntroBlur',
  'uIsFloatTex',
] as const;

/** Programa del titular sobre un quad a pantalla completa, o null si falla. */
function createProgram(gl: GL) {
  const prog = linkProgram(gl, VS_SRC, FS_SRC);
  if (!prog) return null;

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  return prog;
}

export function initStatementTrail({ reduceMotion, space }: { reduceMotion: boolean; space: DepthSpace }): void {
  // Queda el texto del DOM. Con colores forzados no hay habitación y un lienzo no respetaría los del usuario
  if (reduceMotion || window.matchMedia('(forced-colors: active)').matches) return;
  const headingEl = byId('statement-heading', HTMLHeadingElement);
  const innerEl = byId('statement-text-inner', HTMLSpanElement);
  const canvas = byId('statement-trail-canvas', HTMLCanvasElement);

  const options = { alpha: true, antialias: false, premultipliedAlpha: true };
  // El tipo se indica a mano: con dos intentos TypeScript lo ensancha a RenderingContext
  const gl = (canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)) as GL | null;
  if (!gl) return;
  const prog = createProgram(gl);
  if (!prog) return;

  const uLoc = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(prog, name)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;

  const setInk = bindInk(gl, prog);
  const field = createTrailField(gl);
  const text = createStatementText(gl, { heading: headingEl, inner: innerEl, canvas });

  const fragments = createFragments(space);

  let aspectScaleY = 1.0;
  let canvasBounds = { left: 0, top: 0, width: 1, height: 1 };

  function paintStatementTexture() {
    const painted = text.paint((scaleY) => {
      aspectScaleY = scaleY;
      field.resize(PARAMS.grid, text.gridHeight(scaleY));
    });
    if (!painted) return;
    canvasBounds = painted;
    fragments?.setLetters(text.source, field.grid());
    // Ocultar el texto DOM visualmente (manteniéndolo accesible y ocupando su flujo)
    headingEl.style.opacity = '0';
  }

  // Estado del rastro y cursor virtual de intro
  let rawPointer: Vec2 | null = null;
  let hasReceivedPointer = false;
  let introT = 0;
  const startTime = performance.now();
  let lastFrame = performance.now();
  let rafId: number | null = null;

  // Si se pierde el contexto, se vuelve al texto del DOM (no se intenta restaurar)
  canvas.addEventListener('webglcontextlost', () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    canvas.hidden = true;
    headingEl.style.opacity = '';
    fragments?.clear();
  });

  function updateBoundsOnly() {
    const cRect = canvas.getBoundingClientRect();
    if (cRect.width > 0) {
      canvasBounds = { left: cRect.left, top: cRect.top, width: cRect.width, height: cRect.height };
    }
  }

  window.addEventListener('pointermove', (e) => {
    const x = (e.clientX - canvasBounds.left) / canvasBounds.width;
    const y = (e.clientY - canvasBounds.top) / canvasBounds.height;
    if (x >= -0.02 && x <= 1.02 && y >= -0.02 && y <= 1.02) {
      const ndcX = Math.max(0, Math.min(2, x * 2));
      const ndcY = Math.max(0, Math.min(2, y * 2));
      if (!hasReceivedPointer) {
        field.jumpTo({ x: ndcX, y: ndcY });
        hasReceivedPointer = true;
      }
      rawPointer = { x: ndcX, y: ndcY };
      ensureTrailLoop();
    } else if (rawPointer !== null) {
      rawPointer = null;
      hasReceivedPointer = false;
    }
  });

  function renderStatementTrail(now: number) {
    if (!gl || gl.isContextLost()) return;
    const dt = Math.min((now - lastFrame) / 1000, 1 / 24);
    lastFrame = now;
    const seconds = (now - startTime) * 0.001;

    // Barrido virtual inicial (intro)
    let activePtr = rawPointer;
    let introReveal = 1;
    if (introT < 1) {
      introT = Math.min(1, introT + dt / PARAMS.introDuration);
      const p = introT;
      introReveal = p * p * (3 - 2 * p);
      const t = 1 - Math.pow(1 - p, 3);
      const rad = (PARAMS.introDirectionDeg * Math.PI) / 180;
      const dirX = Math.cos(rad);
      const dirY = Math.sin(rad);
      const span = Math.abs(dirX) + Math.abs(dirY);
      const swing = Math.sin(t * Math.PI * 2) * PARAMS.introWave * 0.5;
      const uvX = 0.5 + dirX * (t - 0.5) * span - dirY * swing;
      const uvY = 0.5 + dirY * (t - 0.5) * span + dirX * swing;
      const vx = Math.max(0, Math.min(2, uvX * 2));
      const vy = Math.max(0, Math.min(2, (1 - uvY) * 2));
      if (!hasReceivedPointer) {
        field.jumpTo({ x: vx, y: vy });
        hasReceivedPointer = true;
      }
      activePtr = { x: vx, y: vy };
      if (introT >= 1 && rawPointer === null) {
        hasReceivedPointer = false;
      }
    }

    const maxEnergy = field.step(activePtr, dt);
    if (fragments) updateBoundsOnly(); // El titular se desplaza con el punto de vista
    const scattered = fragments?.draw(field, canvasBounds, { seconds, dt, aspectScaleY, introReveal }) ?? false;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(prog);
    setInk(seconds, aspectScaleY);
    gl.uniform1f(uLoc.uWarpStrength, PARAMS.warpStrength);
    gl.uniform1f(uLoc.uLiftSpeed, fragments ? LIFT_SPEED : 0);
    const grid = field.grid();
    gl.uniform2f(uLoc.uGrid, grid.width, grid.height);
    gl.uniform1f(uLoc.uTrailBlurRadius, PARAMS.trailBlurRadius);
    gl.uniform1f(uLoc.uIntroReveal, introReveal);
    gl.uniform1f(uLoc.uIntroBlur, PARAMS.introBlur);
    gl.uniform1f(uLoc.uIsFloatTex, field.floatTex ? 1.0 : 0.0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, field.texture);
    gl.uniform1i(uLoc.uTrailTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, text.texture);
    gl.uniform1i(uLoc.uSourceTex, 1);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    if (introT < 1 || rawPointer !== null || maxEnergy > 0.002 || scattered) {
      rafId = requestAnimationFrame(renderStatementTrail);
    } else {
      rafId = null;
    }
  }

  function ensureTrailLoop() {
    if (!gl || gl.isContextLost()) return;
    if (rafId === null) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(renderStatementTrail);
    }
  }

  function bootStatementShader() {
    paintStatementTexture();
    // Se observa desde aquí para no consumir la intro detrás del loader
    new ResizeObserver(() => {
      paintStatementTexture();
      ensureTrailLoop();
    }).observe(headingEl);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        paintStatementTexture();
        ensureTrailLoop();
      });
    }
    ensureTrailLoop();
  }

  window.whenLoaderDone(bootStatementShader);

  window.addEventListener('scroll', updateBoundsOnly, { passive: true });
}
