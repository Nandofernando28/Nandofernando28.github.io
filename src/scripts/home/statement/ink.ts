/** Color de la tinta: el mismo para las letras y para los trozos que se desprenden. */
import type { GL } from './trail-field';
import { PARAMS } from './params';

/** Prepara los valores fijos de `INK_GLSL` y devuelve la función que actualiza los que cambian. */
export function bindInk(gl: GL, prog: WebGLProgram) {
  const at = (name: string) => gl.getUniformLocation(prog, name);
  gl.useProgram(prog);
  gl.uniform1f(at('uTrailBloomEdge'), PARAMS.trailBloomEdge);
  gl.uniform1f(at('uTrailBloomExponent'), PARAMS.trailBloomExponent);
  gl.uniform1f(at('uNoiseScale'), PARAMS.noiseScale);
  gl.uniform1f(at('uNoiseSpeed'), PARAMS.noiseSpeed);
  gl.uniform1f(at('uThresholdNoise'), PARAMS.thresholdNoise);
  gl.uniform1f(at('uInkNoiseAmount'), PARAMS.inkNoiseAmount);
  // Tinta #f9fafb y rampa de mecha de fósforo: #FF4D1A -> #FF9419 -> #FFE63B
  gl.uniform3f(at('uCoreColor'), 0.976, 0.98, 0.984);
  gl.uniform3f(at('uTrailColorLow'), 1.0, 0.302, 0.102);
  gl.uniform3f(at('uTrailColorMid'), 1.0, 0.58, 0.098);
  gl.uniform3f(at('uTrailColorHigh'), 1.0, 0.902, 0.231);

  const uTime = at('uTime');
  const uAspectScaleY = at('uAspectScaleY');
  return (seconds: number, aspectScaleY: number) => {
    gl.uniform1f(uTime, seconds);
    gl.uniform1f(uAspectScaleY, aspectScaleY);
  };
}
