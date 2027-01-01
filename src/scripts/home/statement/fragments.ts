/**
 * El rastro del titular, con volumen. Por donde pasa el cursor, cada celda de la rejilla dibuja lo mismo
 * que el titular (letra deformada, tinta y brillo) y además sale del plano: cuanto más rastro, más se
 * aleja, en una dirección al azar. Al apagarse el rastro vuelve a su sitio y el titular la recupera.
 */
import type { DepthSpace } from '../depth/scene';
import { bindInk } from './ink';
import { PARAMS } from './params';
import { linkProgram } from './program';
import { FRAGMENT_FS_SRC, FRAGMENT_VS_SRC } from './shaders';
import type { TrailField, TrailSample } from './trail-field';

/** Velocidad del rastro a partir de la cual la celda la dibuja este lienzo y no el titular. */
export const LIFT_SPEED = 0.012;
const FULL_SPEED = 0.42; // Con esta velocidad la celda llega a su distancia máxima
const RISE_RATE = 7; // 1/s: el rastro aparece de golpe, el salto no
const NEARNESS = 5; // Exponente del alcance: la mayoría queda junto a la letra y unas pocas se van lejos
const REACH = 320; // Px que se alejan de la letra
const FRONT_REACH = 340; // Hacia quien mira, delante de la pantalla
const BACK_SHARE = 0.75; // Parte de la habitación que alcanzan hacia el fondo
const DRIFT = 40; // Px de deriva mientras están sueltas
const MAX_SPIN = Math.PI * 1.5;

// Por celda: dirección por alcance (3), deriva (6: frecuencia y fase por eje), eje y ángulo de giro (4), alcance
const RANDOMS = 14;
const STRIDE = 12; // x, y, z, velocidad, giro (4), celda (2), deformación (2)

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Frame {
  seconds: number;
  dt: number;
  aspectScaleY: number;
  introReveal: number;
}

/** Vector unitario con dirección uniforme en la esfera. */
function randomDirection() {
  const z = Math.random() * 2 - 1;
  const angle = Math.random() * Math.PI * 2;
  const ring = Math.sqrt(1 - z * z);
  return { x: ring * Math.cos(angle), y: ring * Math.sin(angle), z };
}

function overlay(className: string) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

/** Devuelve null sin WebGL2: el rastro queda entonces sobre las letras, sin trozos que salgan por la habitación. */
export function createFragments(space: DepthSpace) {
  // Los que se alejan van detrás de las cajas; los que se acercan, delante de todo
  const back = overlay('depth-fragments');
  const front = overlay('depth-fragments depth-fragments-front');
  const gl = back.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  const frontCtx = front.getContext('2d');
  if (!gl || !frontCtx) return null;
  const prog = linkProgram(gl, FRAGMENT_VS_SRC, FRAGMENT_FS_SRC);
  if (!prog) return null;
  space.room.after(back, front);

  const setInk = bindInk(gl, prog);
  const at = (name: string) => gl.getUniformLocation(prog, name);
  const uCell = at('uCell');
  const uCellPx = at('uCellPx');
  const uView = at('uView');
  const uEye = at('uEye');
  const uIntroReveal = at('uIntroReveal');
  gl.uniform1f(at('uIntroBlur'), PARAMS.introBlur);

  const attribute = (name: string, size: number, stride: number, offset: number, divisor: number) => {
    const loc = gl.getAttribLocation(prog, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(loc, divisor);
  };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  attribute('aCorner', 2, 2, 0, 0);
  const liveBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, liveBuffer);
  attribute('aPosition', 3, STRIDE, 0, 1);
  attribute('aSpeed', 1, STRIDE, 3, 1);
  attribute('aSpin', 4, STRIDE, 4, 1);
  attribute('aHome', 2, STRIDE, 8, 1);
  attribute('aWarp', 2, STRIDE, 10, 1);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let grid = { width: 0, height: 0 };
  let randoms = new Float32Array(0);
  let lift = new Float32Array(0); // 0 en la letra, 1 en su punto más lejano
  let behind = new Float32Array(0);
  let ahead = new Float32Array(0);
  let dirty = false;
  const sample: TrailSample = { x: 0, y: 0, speed: 0 };

  /** Nuevo rumbo al azar: la misma celda no repite recorrido. */
  function reroll(i: number) {
    const o = i * RANDOMS;
    const dir = randomDirection();
    const axis = randomDirection();
    const reach = Math.random() ** NEARNESS;
    randoms[o] = dir.x * reach;
    randoms[o + 1] = dir.y * reach;
    randoms[o + 2] = dir.z * reach;
    for (let k = 0; k < 3; k++) {
      randoms[o + 3 + k * 2] = 1.2 + Math.random() * 3; // rad/s
      randoms[o + 4 + k * 2] = Math.random() * Math.PI * 2;
    }
    randoms[o + 9] = axis.x;
    randoms[o + 10] = axis.y;
    randoms[o + 11] = axis.z;
    randoms[o + 12] = (Math.random() * 2 - 1) * MAX_SPIN * reach; // Las cercanas siguen rectas
    randoms[o + 13] = reach;
  }

  function clear() {
    if (!dirty) return;
    dirty = false;
    frontCtx!.clearRect(0, 0, front.width, front.height);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
  }

  function resize(width: number, height: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    for (const canvas of [back, front]) {
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
  }

  function render(data: Float32Array, count: number) {
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    if (count === 0) return;
    gl!.bufferData(gl!.ARRAY_BUFFER, data.subarray(0, count * STRIDE), gl!.DYNAMIC_DRAW);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, count);
  }

  return {
    clear,

    setLetters(source: HTMLCanvasElement, size: { width: number; height: number }) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (size.width === grid.width && size.height === grid.height) return;
      grid = size;
      const count = size.width * size.height;
      lift = new Float32Array(count);
      randoms = new Float32Array(count * RANDOMS);
      behind = new Float32Array(count * STRIDE);
      ahead = new Float32Array(count * STRIDE);
    },

    /** `box` es el lienzo del titular en la ventana. Devuelve si queda alguna celda fuera de su sitio. */
    draw(field: TrailField, box: Box, { seconds, dt, aspectScaleY, introReveal }: Frame): boolean {
      if (gl.isContextLost()) return false;
      const { width, height, depth } = space.size();
      const eye = space.view();
      const origin = space.room.getBoundingClientRect();
      const left = box.left - origin.left;
      const top = box.top - origin.top;
      const rise = 1 - Math.exp(-RISE_RATE * dt);
      let behindCount = 0;
      let aheadCount = 0;

      for (let row = 0, i = 0; row < grid.height; row++) {
        for (let col = 0; col < grid.width; col++, i++) {
          field.blurred(col, row, aspectScaleY, sample);
          if (sample.speed <= LIFT_SPEED) {
            lift[i] = 0;
            continue;
          }
          const before = lift[i]!;
          if (before === 0) reroll(i);
          const t = Math.min(1, (sample.speed - LIFT_SPEED) / (FULL_SPEED - LIFT_SPEED));
          const target = t * t * (3 - 2 * t); // Sale de la letra y vuelve a ella con suavidad
          const away = target > before ? before + (target - before) * rise : target;
          lift[i] = away;

          const o = i * RANDOMS;
          const loose = away * randoms[o + 13]!;
          const drift = (axis: number) =>
            Math.sin(seconds * randoms[o + 3 + axis * 2]! + randoms[o + 4 + axis * 2]!) * DRIFT * loose;
          const u = (col + 0.5) / grid.width;
          const v = (row + 0.5) / grid.height; // Crece hacia arriba
          const dirZ = randoms[o + 2]!;
          const z = away * dirZ * (dirZ > 0 ? FRONT_REACH : depth * BACK_SHARE) + drift(2);

          const isAhead = z > 0;
          const out = isAhead ? ahead : behind;
          const w = (isAhead ? aheadCount++ : behindCount++) * STRIDE;
          out[w] = left + u * box.width + away * randoms[o]! * REACH + drift(0);
          out[w + 1] = top + (1 - v) * box.height + away * randoms[o + 1]! * REACH + drift(1);
          out[w + 2] = z;
          out[w + 3] = sample.speed;
          out[w + 4] = randoms[o + 9]!;
          out[w + 5] = randoms[o + 10]!;
          out[w + 6] = randoms[o + 11]!;
          out[w + 7] = randoms[o + 12]! * away;
          out[w + 8] = u;
          out[w + 9] = v;
          out[w + 10] = sample.x * PARAMS.warpStrength;
          out[w + 11] = sample.y * PARAMS.warpStrength * aspectScaleY;
        }
      }

      if (behindCount + aheadCount === 0) {
        clear();
        return false;
      }

      resize(width, height);
      gl.viewport(0, 0, back.width, back.height);
      gl.uniform2f(uCell, 1 / grid.width, 1 / grid.height);
      gl.uniform2f(uCellPx, box.width / grid.width, box.height / grid.height);
      gl.uniform3f(uView, width, height, depth);
      gl.uniform3f(uEye, eye.x, eye.y, eye.perspective);
      gl.uniform1f(uIntroReveal, introReveal);
      setInk(seconds, aspectScaleY);

      frontCtx.clearRect(0, 0, front.width, front.height);
      if (aheadCount > 0) {
        render(ahead, aheadCount);
        frontCtx.drawImage(back, 0, 0);
      }
      render(behind, behindCount);
      dirty = true;
      return true;
    },
  };
}
