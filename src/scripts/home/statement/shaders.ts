/**
 * Shaders del rastro del titular.
 * Adaptado de BertovDev/cursor-shader-trail — Copyright (c) 2026 Bautista Berto,
 * licencia MIT. Ver /THIRD_PARTY_LICENSES.txt
 */
export const VS_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

// Tinta: ruido simplex 3D, rampa de color y bloom. La comparten las letras y sus trozos (ver ink.ts)
const INK_GLSL = `
  uniform float uTime;
  uniform float uTrailBloomEdge;
  uniform float uTrailBloomExponent;
  uniform float uNoiseScale;
  uniform float uNoiseSpeed;
  uniform float uThresholdNoise;
  uniform float uInkNoiseAmount;
  uniform float uAspectScaleY;
  uniform vec3 uCoreColor;
  uniform vec3 uTrailColorLow;
  uniform vec3 uTrailColorMid;
  uniform vec3 uTrailColorHigh;

  // Simplex noise 3D: Ian McEwan, Ashima Arts. Copyright (C) 2011 Ashima Arts. MIT License.
  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }
  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }
  float snoise3(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 1.0 / 7.0;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  vec3 inkColor(vec2 uv, vec2 jitterUv, float speed) {
    // 4. Simplex 3D noise + per-fragment hash jitter
    vec2 noiseUv = vec2(uv.x, uv.y / max(uAspectScaleY, 0.001));
    float noiseCentre = snoise3(vec3(noiseUv * uNoiseScale, uTime * uNoiseSpeed)) * 0.5 + 0.5;
    vec2 jitterSeed = jitterUv + vec2(uTime * 0.013, uTime * 0.017);
    float jitter = (fract(sin(dot(jitterSeed, vec2(91.534, 47.871))) * 43758.5453) - 0.5) * uThresholdNoise;
    float tField = noiseCentre + jitter;
    float inkRaw = clamp(tField, 0.0, 1.0);
    float ink = mix(1.0, inkRaw, uInkNoiseAmount);

    // Tinta base en reposo (#f9fafb con sutil textura editorial)
    vec3 restingInk = uCoreColor * mix(0.92, 1.0, ink);

    // 5. 3-stop coloured trail by speed (Mecha de fósforo: Naranja vivo -> Ámbar -> Amarillo incandescente) + Bloom
    // Re-escalamos tSpeed tras el 9-tap blur para que el núcleo alcance siempre el amarillo brillante
    float tSpeed = clamp(speed, 0.0, 1.0);
    float flameSpeed = clamp(tSpeed * 2.4, 0.0, 1.0);
    float tLowMid = smoothstep(0.0, 0.42, flameSpeed);
    float tMidHigh = smoothstep(0.38, 0.88, flameSpeed);
    vec3 trailColor = mix(mix(uTrailColorLow, uTrailColorMid, tLowMid), uTrailColorHigh, tMidHigh);

    float bloomPattern = max(1.0 - flameSpeed, 0.001);
    float bloomGlow = clamp(pow(uTrailBloomEdge / bloomPattern, uTrailBloomExponent), 0.0, 4.0);

    // Textura granulada cálida (brasa naranja-rojiza en los valles del grano y llama amarilla/naranja brillante en las crestas)
    vec3 warmEmberBase = uTrailColorLow * (0.68 + 0.32 * ink);
    float colorDrive = clamp(flameSpeed * 1.35, 0.0, 1.0);
    float inkGrainMod = mix(0.78, 1.22, ink);
    vec3 trailLit = mix(warmEmberBase, trailColor * inkGrainMod, colorDrive)
                  + uTrailColorHigh * (bloomGlow * 0.38 * flameSpeed);
    trailLit = clamp(trailLit, 0.0, 1.0);

    // Transición rápida y luminosa desde la letra blanca hacia la llama del rastro
    float trailPresence = smoothstep(0.002, 0.055, tSpeed);
    return mix(restingInk, trailLit, trailPresence);
  }
`;

// Letra deformada, con el desenfoque de entrada y un halo sutil según la velocidad
const MASK_GLSL = `
  uniform sampler2D uSourceTex;
  uniform float uIntroReveal;
  uniform float uIntroBlur;

  float letterMask(vec2 warpedUv, float speed) {
    vec2 srcUv = vec2(warpedUv.x, 1.0 - warpedUv.y);
    float introBlurRadius = max(uIntroBlur * (1.0 - uIntroReveal), 0.0) + speed * 0.0022;
    vec2 bRad = vec2(introBlurRadius) * vec2(1.0, uAspectScaleY);
    float s0 = texture2D(uSourceTex, srcUv).a;
    float s1 = texture2D(uSourceTex, srcUv + vec2(bRad.x, bRad.y)).a;
    float s2 = texture2D(uSourceTex, srcUv + vec2(-bRad.x, bRad.y)).a;
    float s3 = texture2D(uSourceTex, srcUv + vec2(bRad.x, -bRad.y)).a;
    float s4 = texture2D(uSourceTex, srcUv + vec2(-bRad.x, -bRad.y)).a;
    return (s0 + s1 + s2 + s3 + s4) * 0.2 * clamp(uIntroReveal, 0.0, 1.0);
  }
`;

// Pipeline GLSL: color, ruido simplex 3D y bloom
export const FS_SRC = `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTrailTex;
  uniform float uWarpStrength;
  uniform float uLiftSpeed; // Con habitación: desde esta velocidad la celda la dibuja fragments.ts
  uniform vec2 uGrid;
  uniform float uTrailBlurRadius;
  uniform float uIsFloatTex;

  ${INK_GLSL}
  ${MASK_GLSL}
  void main() {
    vec2 _uv = vUv;
    vec2 aspectVec = vec2(1.0, uAspectScaleY);

    // 1. 9-tap Gaussian blur of the trail (1,2,1 / 2,4,2 / 1,2,1)
    // Con habitación se lee en el centro de la celda, igual que TrailField.blurred: así casan sin huecos
    vec2 r = vec2(uTrailBlurRadius) * aspectVec;
    vec2 tapUv = _uv;
    if (uLiftSpeed > 0.0) {
      tapUv = (floor(_uv * uGrid) + 0.5) / uGrid;
      r = floor(r * uGrid + 0.5) / uGrid;
    }
    vec4 t00 = texture2D(uTrailTex, tapUv + vec2(-r.x, -r.y));
    vec4 t10 = texture2D(uTrailTex, tapUv + vec2(0.0, -r.y));
    vec4 t20 = texture2D(uTrailTex, tapUv + vec2(r.x, -r.y));
    vec4 t01 = texture2D(uTrailTex, tapUv + vec2(-r.x, 0.0));
    vec4 t11 = texture2D(uTrailTex, tapUv);
    vec4 t21 = texture2D(uTrailTex, tapUv + vec2(r.x, 0.0));
    vec4 t02 = texture2D(uTrailTex, tapUv + vec2(-r.x, r.y));
    vec4 t12 = texture2D(uTrailTex, tapUv + vec2(0.0, r.y));
    vec4 t22 = texture2D(uTrailTex, tapUv + vec2(r.x, r.y));
    vec4 trailBlurred = (
      t00 + t20 + t02 + t22 +
      (t10 + t01 + t21 + t12) * 2.0 +
      t11 * 4.0
    ) / 16.0;

    vec2 flow = uIsFloatTex > 0.5
      ? trailBlurred.rg
      : (trailBlurred.rg - 0.5) * 4.0;
    float speed = clamp(trailBlurred.b, 0.0, 1.0);

    // 2. Warp UVs by the trail flow
    vec2 warpedUv = _uv + flow * uWarpStrength * aspectVec;

    if (uLiftSpeed > 0.0 && speed > uLiftSpeed) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // 3. Sample source texture at warped UV
    float textMask = letterMask(warpedUv, speed);
    if (textMask <= 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec3 finalColor = inkColor(warpedUv, _uv, speed);

    // Premultiplied alpha output
    gl_FragColor = vec4(finalColor * textMask, textMask);
  }
`;

// Una celda del rastro con lo que dibuja FS_SRC en ella, sacada del plano y vista con el ojo de la escena
export const FRAGMENT_VS_SRC = `
  attribute vec2 aCorner;
  attribute vec3 aPosition;
  attribute float aSpeed;
  attribute vec4 aSpin;
  attribute vec2 aHome;
  attribute vec2 aWarp;
  uniform vec2 uCell;
  uniform vec2 uCellPx;
  uniform vec3 uView; // Ancho, alto y fondo de la habitación
  uniform vec3 uEye; // x, y, perspectiva
  varying vec2 vUv;
  varying vec2 vWarpedUv;
  varying float vSpeed;
  varying float vShade;

  void main() {
    vec2 bleed = aCorner * (1.0 + 1.2 / uCellPx); // Medio píxel de más por lado: sin rayas entre celdas vecinas
    vec3 corner = vec3(bleed * uCellPx, 0.0);
    float c = cos(aSpin.w);
    float s = sin(aSpin.w);
    vec3 turned = corner * c + cross(aSpin.xyz, corner) * s + aSpin.xyz * dot(aSpin.xyz, corner) * (1.0 - c);
    vec3 p = aPosition + turned;
    float scale = uEye.z / max(uEye.z - p.z, 1.0);
    vec2 screen = uEye.xy + (p.xy - uEye.xy) * scale;
    vec2 clip = screen / uView.xy * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, clamp(-p.z / (uView.z * 2.0), -1.0, 1.0), 1.0);

    vUv = aHome + vec2(bleed.x, -bleed.y) * uCell; // Crece hacia arriba, como en FS_SRC
    vWarpedUv = vUv + aWarp;
    vSpeed = aSpeed;
    vShade = mix(1.0, 0.6, clamp(-p.z / uView.z, 0.0, 1.0));
  }
`;

export const FRAGMENT_FS_SRC = `
  precision highp float;
  varying vec2 vUv;
  varying vec2 vWarpedUv;
  varying float vSpeed;
  varying float vShade;
  ${INK_GLSL}
  ${MASK_GLSL}
  void main() {
    float mask = letterMask(vWarpedUv, vSpeed);
    if (mask < 0.02) discard;
    gl_FragColor = vec4(inkColor(vWarpedUv, vUv, vSpeed) * vShade * mask, mask);
  }
`;
