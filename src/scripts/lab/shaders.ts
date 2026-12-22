/** Shaders del lienzo: curvatura por velocidad y aberración RGB. */
export const VERTEX_SHADER = `
  #define PI 3.1415926535897932384626433832795

  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 uModelMatrix;
  uniform mat4 uProjectionMatrix;
  uniform vec2 uStrength;
  uniform float uBend;
  uniform vec2 uViewportSizes;

  varying vec2 vUv;

  void main() {
    vec4 mv = uModelMatrix * vec4(position, 1.0);
    float wx = sin(mv.x / uViewportSizes.x * PI + PI / 2.0);
    float wy = sin(mv.y / uViewportSizes.y * PI + PI / 2.0);
    mv.z += (wx * -uStrength.x + wy * -uStrength.y) * uBend;
    vUv = uv;
    gl_Position = uProjectionMatrix * mv;
  }
`;

export const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform sampler2D uTexture;
  uniform vec3 uColor;
  uniform float uHasTexture;
  uniform float uOpacity;
  uniform vec2 uStrength;
  uniform vec2 uHover;

  varying vec2 vUv;

  #define ABERR_THRESHOLD 0.006
  #define ABERR_SCALE 0.42

  void main() {
    if (uHasTexture < 0.5) {
      gl_FragColor = vec4(uColor, uOpacity);
      return;
    }

    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );

    vec2 uv = vec2(
      vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
      vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
    );

    vec2 excess = max(abs(uStrength) - vec2(ABERR_THRESHOLD), 0.0);
    vec2 aspect = uPlaneSizes / min(uPlaneSizes.x, uPlaneSizes.y);
    vec2 off = excess * sign(uStrength) * ABERR_SCALE + uHover / aspect;

    float r = texture2D(uTexture, clamp(uv + off, 0.0, 1.0)).r;
    float g = texture2D(uTexture, clamp(uv, 0.0, 1.0)).g;
    float b = texture2D(uTexture, clamp(uv - off, 0.0, 1.0)).b;

    gl_FragColor = vec4(r, g, b, uOpacity);
  }
`;
