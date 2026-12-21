import type { SurfaceKind } from './gl';

const prelude = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec2 uVelocity;
uniform float uPressed;
uniform sampler2D uTexture;
uniform vec2 uTextureSize;
uniform float uPlate;
const float PI = 3.14159265359;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}
float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amplitude *= 0.5;
  }
  return value;
}
vec2 coverUv(vec2 uv) {
  float screenAspect = uResolution.x / uResolution.y;
  float textureAspect = uTextureSize.x / max(uTextureSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (screenAspect > textureAspect) scale.y = textureAspect / screenAspect;
  else scale.x = screenAspect / textureAspect;
  return (uv - 0.5) * scale + 0.5;
}
`;

const silk = `
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 mouse = (uPointer - 0.5) * vec2(aspect, 1.0);
  float d = length(p - mouse);
  float pull = exp(-d * 5.0) * (0.09 + uPressed * 0.18);
  p += normalize(p - mouse + 0.0001) * pull;
  p += uVelocity * exp(-d * 4.0) * 0.13;
  float t = uTime * 0.12;
  float flow = fbm(p * 2.1 + vec2(t, -t * 0.7));
  float fold = sin(p.x * 8.0 + p.y * 4.0 + flow * 6.0 + t * 3.0);
  fold += 0.45 * sin(p.x * 17.0 - p.y * 7.0 + flow * 4.0);
  float height = fold * 0.5 + 0.5;
  float sheen = pow(max(0.0, sin(fold * 1.8 + p.y * 2.0 + 0.8)), 7.0);
  float thread = sin((p.x + p.y * 0.16) * uResolution.y * 0.7) * 0.018;
  vec3 ink = vec3(0.025, 0.022, 0.04);
  vec3 pearl = vec3(0.72, 0.65, 0.86);
  vec3 champagne = vec3(0.88, 0.65, 0.39);
  vec3 spectrum = 0.52 + 0.25 * cos(vec3(0.0, 2.0, 4.0) + fold * 0.7 + flow);
  vec3 color = mix(ink, mix(pearl, champagne, height * 0.4), height * 0.55);
  color += spectrum * sheen * 0.55 + thread;
  float vignette = 1.0 - smoothstep(0.2, 1.15, length((uv - 0.5) * vec2(1.1, 1.0)));
  color *= 0.52 + vignette * 0.6;
  fragColor = vec4(color, 1.0);
}`;

const hero = `
float heroHeight(vec2 q) {
  float t = uTime * 0.1;
  float f = fbm(q * 2.3 + vec2(t, -t * 0.7));
  float fold = sin(q.x * 5.0 + q.y * 3.6 + f * 6.0 + t * 2.0);
  fold += 0.42 * sin(q.x * 11.0 - q.y * 6.5 + f * 3.5);
  float crease = abs(fold);
  return f * 0.55 + (1.0 - crease) * 0.42;
}
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv - vec2(0.66, 0.47)) * vec2(aspect, 1.0);
  vec2 mouse = (uPointer - 0.5) * vec2(aspect, 1.0);
  float d = length(p - mouse);
  p += (p - mouse) * exp(-d * 5.0) * (0.10 + uPressed * 0.22);
  p += uVelocity * exp(-d * 4.0) * 0.20;

  float e = 0.006;
  float h = heroHeight(p);
  float hx = heroHeight(p + vec2(e, 0.0));
  float hy = heroHeight(p + vec2(0.0, e));
  vec2 grad = vec2(hx - h, hy - h) / e;
  vec3 n = normalize(vec3(-grad * 0.085, 1.0));

  vec3 lightDir = normalize(vec3(-0.45, 0.55, 0.7));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  float diffuse = clamp(dot(n, lightDir) * 0.5 + 0.5, 0.0, 1.0);
  vec3 halfVec = normalize(lightDir + viewDir);
  float spec = pow(max(dot(n, halfVec), 0.0), 46.0);
  float sheen = pow(1.0 - max(dot(n, viewDir), 0.0), 2.2);

  float weave = sin((p.x * 0.94 + p.y * 0.34) * uResolution.y * 0.85) * 0.5 + 0.5;
  weave = pow(weave, 3.0) * 0.05;

  vec3 ink = vec3(0.022, 0.020, 0.034);
  vec3 pearl = vec3(0.58, 0.52, 0.72);
  vec3 champagne = vec3(0.80, 0.63, 0.42);
  vec3 spectral = 0.5 + 0.5 * cos(vec3(0.1, 2.1, 4.0) + h * 3.0 + diffuse * 1.6);
  vec3 tone = mix(pearl, champagne, smoothstep(0.25, 0.85, diffuse) * 0.55);
  vec3 color = mix(ink, tone, smoothstep(0.08, 0.85, diffuse));
  color += spectral * sheen * 0.30;
  color += mix(vec3(0.95, 0.90, 0.82), spectral, 0.35) * spec * 0.85;
  color += weave * (0.15 + diffuse);

  float mass = smoothstep(-1.05, 0.25, p.x);
  color *= mix(0.25, 1.0, mass);
  float vignette = smoothstep(1.35, 0.25, length((uv - vec2(0.62, 0.5)) * vec2(1.25, 1.0)));
  color *= 0.35 + vignette * 0.8;
  color = color / (1.0 + color * 0.35);
  fragColor = vec4(color, 1.0);
}`;

const film = `
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float t = uTime * 0.16;
  float field = fbm(p * 2.4 + vec2(t, -t * 0.5));
  float thickness = 0.55 + field * 0.75 + sin(p.x * 5.0 + p.y * 3.0 + t) * 0.12;
  float angle = clamp(length(uPointer - 0.5) * 1.8 + uPressed * 0.2, 0.0, 1.0);
  float opticalPath = thickness * (1.0 + angle * 1.7);
  vec3 interference = 0.5 + 0.5 * cos(2.0 * PI * opticalPath / vec3(0.65, 0.51, 0.44) + vec3(0.0, 0.7, 1.4));
  float contour = abs(sin((field + thickness) * 18.0));
  interference *= 0.72 + contour * 0.34;
  float light = pow(max(0.0, 1.0 - length(p - (uPointer - 0.5) * vec2(aspect, 1.0))), 3.0);
  vec3 color = interference * (0.28 + light * 0.9) + vec3(0.025, 0.02, 0.04);
  color += pow(contour, 18.0) * 0.18;
  fragColor = vec4(color, 1.0);
}`;

const glass = `
void main() {
  vec2 uv = vUv;
  vec2 center = uPointer + vec2(sin(uTime * 0.35), cos(uTime * 0.28)) * 0.025 * (1.0 - uPressed);
  float aspect = uResolution.x / uResolution.y;
  vec2 delta = (uv - center) * vec2(aspect, 1.0);
  float radius = length(delta);
  float lens = 1.0 - smoothstep(0.17, 0.31, radius);
  float dome = sqrt(max(0.0, 1.0 - pow(radius / 0.31, 2.0)));
  vec2 direction = normalize(delta + 0.0001) * lens * (1.0 - dome) * 0.12;
  direction += uVelocity * lens * 0.012;
  vec2 base = coverUv(uv);
  float red = texture(uTexture, base + direction * 1.25).r;
  float green = texture(uTexture, base + direction).g;
  float blue = texture(uTexture, base + direction * 0.72).b;
  vec3 color = vec3(red, green, blue);
  float fresnel = pow(1.0 - dome, 3.0) * lens;
  color += vec3(0.78, 0.82, 1.0) * fresnel * 0.38;
  color += vec3(1.0, 0.88, 0.7) * pow(max(0.0, 1.0 - length(delta - vec2(-0.08, 0.1)) * 7.0), 12.0) * lens;
  color *= 0.72 + lens * 0.35;
  fragColor = vec4(color, 1.0);
}`;

const type = `
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 delta = (uv - uPointer) * vec2(aspect, 1.0);
  float d = length(delta);
  float ripple = sin(d * 48.0 - uTime * 3.0) * exp(-d * 8.0);
  ripple *= 0.008 + uPressed * 0.025 + length(uVelocity) * 0.015;
  uv += normalize(delta + 0.0001) * ripple;
  uv.x += sin(uv.y * 25.0 + uTime * 0.5) * 0.0015;
  float ink = texture(uTexture, uv).r;
  float echo = texture(uTexture, uv + normalize(delta + 0.0001) * ripple * 1.8).r;
  vec3 background = vec3(0.055, 0.048, 0.07) + fbm(uv * 5.0 + uTime * 0.03) * 0.025;
  vec3 pearl = mix(vec3(0.91, 0.87, 0.8), vec3(0.68, 0.62, 0.88), uv.x * 0.35 + ripple * 8.0);
  vec3 color = mix(background, pearl, ink);
  color += vec3(0.35, 0.22, 0.45) * max(0.0, echo - ink) * 0.8;
  fragColor = vec4(color, 1.0);
}`;

const plate = `
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 delta = (uv - uPointer) * vec2(aspect, 1.0);
  float d = length(delta);
  float ripple = sin(d * 42.0 - uTime * 2.2) * exp(-d * 7.0);
  ripple *= 0.002 + uPressed * 0.012 + length(uVelocity) * 0.005;
  uv += normalize(delta + 0.0001) * ripple;
  vec2 sampleUv = coverUv(uv);
  vec3 color = texture(uTexture, sampleUv).rgb;
  float sheen = pow(max(0.0, sin((uv.x + uv.y) * 5.0 + uPlate + uTime * 0.12)), 18.0);
  color += vec3(0.78, 0.73, 0.9) * sheen * exp(-d * 2.5) * 0.13;
  color *= 0.82 + uPressed * exp(-d * 4.0) * 0.2;
  fragColor = vec4(color, 1.0);
}`;

export function fragmentShader(kind: SurfaceKind) {
  const body = { hero, silk, film, glass, type, plate }[kind];
  return `${prelude}${body}`;
}
