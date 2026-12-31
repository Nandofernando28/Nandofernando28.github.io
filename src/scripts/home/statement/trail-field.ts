/**
 * Campo del rastro: rejilla en CPU donde el pincel deposita desplazamiento y velocidad,
 * subida cada frame a una textura.
 * Adaptado de BertovDev/cursor-shader-trail — Copyright (c) 2026 Bautista Berto,
 * licencia MIT. Ver /THIRD_PARTY_LICENSES.txt
 */
import type { Vec2 } from '../../shared/motion';
import { PARAMS } from './params';

export type GL = WebGLRenderingContext | WebGL2RenderingContext;

export const isWebGL2 = (gl: GL): gl is WebGL2RenderingContext =>
  typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

/** Rastro de una celda: desplazamiento (en uv, crece hacia arriba) y velocidad de 0 a 1. */
export interface TrailSample {
  x: number;
  y: number;
  speed: number;
}

export type TrailField = ReturnType<typeof createTrailField>;

export function createTrailField(gl: GL) {
  // Sin texturas float se codifica en bytes
  const floatTex = isWebGL2(gl) || Boolean(gl.getExtension('OES_texture_float'));

  let gridW = PARAMS.grid;
  let gridH = PARAMS.grid;
  let trailData = new Float32Array(gridW * gridH * 4);
  let trailBytes = !floatTex ? new Uint8Array(gridW * gridH * 4) : null;
  const pointerPos: Vec2 = { x: 0, y: 0 };

  // Textura Float32 del campo de rastro (NearestFilter)
  const texture = gl.createTexture();

  function allocate(newW: number, newH: number) {
    gridW = Math.max(64, newW);
    gridH = Math.max(48, newH);
    trailData = new Float32Array(gridW * gridH * 4);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (isWebGL2(gl)) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, gridW, gridH, 0, gl.RGBA, gl.FLOAT, trailData);
    } else if (floatTex) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridW, gridH, 0, gl.RGBA, gl.FLOAT, trailData);
    } else {
      trailBytes = new Uint8Array(gridW * gridH * 4);
      for (let i = 0; i < gridW * gridH; i++) {
        trailBytes[i * 4] = 128;
        trailBytes[i * 4 + 1] = 128;
        trailBytes[i * 4 + 2] = 0;
        trailBytes[i * 4 + 3] = 255;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridW, gridH, 0, gl.RGBA, gl.UNSIGNED_BYTE, trailBytes);
    }
  }

  function stampBrushAt(cellX: number, cellY: number, vxGrid: number, vyGrid: number, stepScale: number) {
    const w = gridW;
    const h = gridH;
    const mouseRadius = w * PARAMS.radius;
    const distMax = mouseRadius * mouseRadius;
    const SPEED_SATURATION = 1.0;

    const speedGrid = Math.hypot(vxGrid, vyGrid);
    if (speedGrid <= 0.0001) return false;

    const gamma = PARAMS.influenceGamma;
    const vxCurved = Math.sign(vxGrid) * Math.pow(Math.abs(vxGrid), gamma);
    const vyCurved = Math.sign(vyGrid) * Math.pow(Math.abs(vyGrid), gamma);
    const speedCurved = Math.pow(speedGrid, gamma);
    const len = Math.hypot(vxCurved, vyCurved) || 1;
    const ndx = vxCurved / len;
    const ndy = vyCurved / len;

    const minX = Math.max(0, Math.floor(cellX - mouseRadius - 1));
    const maxX = Math.min(w - 1, Math.ceil(cellX + mouseRadius + 1));
    const minY = Math.max(0, Math.floor(cellY - mouseRadius - 1));
    const maxY = Math.min(h - 1, Math.ceil(cellY + mouseRadius + 1));

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const dx = x + 0.5 - cellX;
        const dy = y + 0.5 - cellY;
        const distSq = dx * dx + dy * dy;
        if (distSq >= distMax || distSq <= 0) continue;

        // Pincel: cruz invertida con esquinas en diagonal
        const lx = dx / mouseRadius;
        const ly = dy / mouseRadius;
        const rNorm = Math.sqrt(distSq) / mouseRadius;
        const vL = Math.abs(lx) <= PARAMS.patternThickness ? 1 : 0;
        const hL = Math.abs(ly) <= PARAMS.patternThickness ? 1 : 0;
        const cross = Math.max(0, Math.min(1, vL + hL));
        const invertedCross = 1 - cross;
        const ruX = (lx - ly) * Math.SQRT1_2;
        const ruY = (lx + ly) * Math.SQRT1_2;
        const cvL = 1 - Math.abs(ruX) >= PARAMS.patternWidth ? 1 : 0;
        const chL = 1 - Math.abs(ruY) >= PARAMS.patternWidth ? 1 : 0;
        const diag = Math.max(0, Math.min(1, cvL + chL));
        const patternMask = Math.max(0, Math.min(1, invertedCross + diag));

        const envelope = Math.pow(1 - rNorm, PARAMS.brushFalloff);
        const force = envelope * patternMask * PARAMS.brushScale;
        if (force <= 0) continue;

        const idx = 4 * (x + w * y);
        const scale = PARAMS.influenceGain * PARAMS.strength * force * stepScale;
        const dispBase = scale * speedCurved;

        // idx está dentro de la rejilla: los índices no pueden quedar sin definir
        trailData[idx]! += dispBase * -ndx;
        trailData[idx + 1]! += dispBase * ndy;
        const nextSpd = trailData[idx + 2]! + scale * speedCurved;
        trailData[idx + 2] = nextSpd > SPEED_SATURATION ? SPEED_SATURATION : nextSpd;
        trailData[idx + 3] = 1.0;
      }
    }
    return true;
  }

  /** Amortigua el campo, pinta el trazo y sube la textura. Devuelve la energía máxima. */
  function step(activePointer: Vec2 | null, dt: number) {
    const decay = Math.pow(PARAMS.decay, dt * 60);
    let maxEnergy = 0;

    for (let i = 0; i < trailData.length; i += 4) {
      trailData[i]! *= decay;
      trailData[i + 1]! *= decay;
      trailData[i + 2]! *= decay;
      const e = Math.abs(trailData[i]!) + Math.abs(trailData[i + 1]!) + trailData[i + 2]!;
      if (e > maxEnergy) maxEnergy = e;
    }

    if (activePointer) {
      // Suavizado ligero para continuidad entre eventos de ratón y pantallas de 120Hz+
      const lerp = 0.65;
      const nextX = pointerPos.x + (activePointer.x - pointerPos.x) * lerp;
      const nextY = pointerPos.y + (activePointer.y - pointerPos.y) * lerp;
      const dxNdc = nextX - pointerPos.x;
      const dyNdc = nextY - pointerPos.y;

      const startCellX = pointerPos.x * 0.5 * gridW;
      const startCellY = (2 - pointerPos.y) * 0.5 * gridH;
      const endCellX = nextX * 0.5 * gridW;
      const endCellY = (2 - nextY) * 0.5 * gridH;

      pointerPos.x = nextX;
      pointerPos.y = nextY;

      const vxGrid = dxNdc * (gridW / 2);
      const vyGrid = -dyNdc * (gridH / 2);
      const cellStepDist = Math.hypot(endCellX - startCellX, endCellY - startCellY);
      const maxStep = Math.max(1.5, gridW * PARAMS.radius * 0.35);
      const steps = Math.min(8, Math.max(1, Math.ceil(cellStepDist / maxStep)));

      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const cx = startCellX + (endCellX - startCellX) * t;
        const cy = startCellY + (endCellY - startCellY) * t;
        if (stampBrushAt(cx, cy, vxGrid, vyGrid, 1 / Math.sqrt(steps))) {
          maxEnergy = 1;
        }
      }
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (floatTex) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gridW, gridH, gl.RGBA, gl.FLOAT, trailData);
    } else if (trailBytes) {
      for (let i = 0; i < trailData.length; i += 4) {
        trailBytes[i] = Math.round(Math.max(0, Math.min(1, trailData[i]! * 0.25 + 0.5)) * 255);
        trailBytes[i + 1] = Math.round(Math.max(0, Math.min(1, trailData[i + 1]! * 0.25 + 0.5)) * 255);
        trailBytes[i + 2] = Math.round(Math.max(0, Math.min(1, trailData[i + 2]!)) * 255);
      }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gridW, gridH, gl.RGBA, gl.UNSIGNED_BYTE, trailBytes);
    }

    return maxEnergy;
  }

  allocate(PARAMS.grid, PARAMS.grid);

  return {
    texture,
    floatTex,
    step,
    grid: () => ({ width: gridW, height: gridH }),
    /** El mismo desenfoque de 9 muestras que hace el shader, en el centro de una celda. */
    blurred(col: number, row: number, aspectScaleY: number, out: TrailSample) {
      const dx = Math.floor(PARAMS.trailBlurRadius * gridW + 0.5);
      const dy = Math.floor(PARAMS.trailBlurRadius * aspectScaleY * gridH + 0.5);
      let x = 0;
      let y = 0;
      let speed = 0;
      for (let j = -1; j <= 1; j++) {
        const r = Math.max(0, Math.min(gridH - 1, row + j * dy));
        for (let i = -1; i <= 1; i++) {
          const c = Math.max(0, Math.min(gridW - 1, col + i * dx));
          const weight = (i === 0 ? 2 : 1) * (j === 0 ? 2 : 1);
          const idx = 4 * (r * gridW + c);
          x += trailData[idx]! * weight;
          y += trailData[idx + 1]! * weight;
          speed += trailData[idx + 2]! * weight;
        }
      }
      out.x = x / 16;
      out.y = y / 16;
      out.speed = speed / 16;
    },
    /** Reasigna la textura solo si cambia el tamaño de la rejilla. */
    resize(width: number, height: number) {
      if (width !== gridW || height !== gridH) allocate(width, height);
    },
    /** Coloca el puntero suavizado sin trazar desde la posición anterior. */
    jumpTo(point: Vec2) {
      pointerPos.x = point.x;
      pointerPos.y = point.y;
    },
  };
}
