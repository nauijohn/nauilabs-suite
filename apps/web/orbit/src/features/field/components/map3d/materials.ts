import { AdditiveBlending, BackSide, CanvasTexture, Color, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three'

import { TONE_HUES } from '../../lib/map3d'

/**
 * How the bodies on the 3D map are painted. Nothing here is a picture: every
 * surface is worked out on the graphics card from a planet's colour and a
 * seed, so each planet looks like itself and there are no image files.
 */

/** Where the light comes from, for every body: from the left and a little above, so each has a day side and a night side. */
export const SUN = new Vector3(-0.9, 0.32, 0.18).normalize()

/** Smooth 3D noise, layered: the raw material for continents, cloud bands and grain. */
const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }
  float fbm(vec3 p) {
    float amplitude = 0.5;
    float sum = 0.0;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * noise(p);
      p = p * 2.02 + vec3(13.1, 7.7, 3.3);
      amplitude *= 0.5;
    }
    return sum;
  }
`

const VERTEX = /* glsl */ `
  varying vec3 vObject;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying mat3 vTurn;
  void main() {
    vObject = position;
    // The body's rotation alone, without its size: for turning directions worked out on its surface.
    vTurn = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

/**
 * A planet's surface. The noise is read in the body's own space, so the
 * pattern turns with it; the light is in world space, so the day side stays
 * facing the sun while the body spins underneath.
 */
const SURFACE = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uLight;
  uniform vec3 uAtmosphere;
  uniform vec3 uSun;
  uniform float uSeed;
  uniform float uBands;
  varying vec3 vObject;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying mat3 vTurn;
  ${NOISE}
  void main() {
    vec3 unit = normalize(vObject);
    vec3 p = unit * 2.2 + uSeed * 37.0;
    float warp = fbm(p * 1.3);
    // Rocky worlds: blotches of high and low ground.
    float terrain = fbm(p * 1.6 + warp * 1.4);
    // Gas worlds: bands by latitude, stirred at the edges, with finer streaks inside them.
    float latitude = unit.y * 4.5 + warp * 1.1;
    float bands = 0.62 * fbm(vec3(warp * 0.8, latitude, uSeed * 9.0)) + 0.38 * fbm(vec3(warp * 2.0, latitude * 3.1, uSeed * 5.0));
    float height = mix(terrain, bands, uBands);

    vec3 colour = mix(uDeep, uMid, smoothstep(0.3, 0.5, height));
    colour = mix(colour, uLight, smoothstep(0.52, 0.74, height));
    colour *= 0.78 + 0.44 * fbm(p * 6.0);

    // Relief: lean the surface where the ground rises, so ridges catch the light. Gas has none.
    float e = 0.04;
    vec3 slope = vec3(
      fbm((unit + vec3(e, 0, 0)) * 3.6 + uSeed * 37.0),
      fbm((unit + vec3(0, e, 0)) * 3.6 + uSeed * 37.0),
      fbm((unit + vec3(0, 0, e)) * 3.6 + uSeed * 37.0)
    ) - fbm(unit * 3.6 + uSeed * 37.0);
    vec3 normal = normalize(vNormalWorld);
    vec3 rough = normalize(normal - vTurn * (slope - dot(slope, unit) * unit) * (7.0 * (1.0 - uBands)));

    float facing = dot(rough, uSun);
    // A soft line between day and night, as an atmosphere gives; full night stays almost black.
    float day = smoothstep(-0.1, 0.25, dot(normal, uSun)) * (0.18 + 0.82 * max(facing, 0.0));
    vec3 toEye = normalize(cameraPosition - vWorld);
    float rim = pow(1.0 - max(dot(normal, toEye), 0.0), 3.5);

    vec3 lit = colour * (0.012 + 1.3 * day);
    lit += uAtmosphere * rim * smoothstep(-0.25, 0.4, dot(normal, uSun)) * 0.5;
    gl_FragColor = vec4(lit, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/**
 * The glow around a planet: a slightly larger shell drawn from the inside,
 * brightest against the planet's edge and gone by its own, lit on the day side.
 */
const HALO = /* glsl */ `
  uniform vec3 uAtmosphere;
  uniform vec3 uSun;
  uniform float uReach;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  void main() {
    vec3 normal = normalize(vNormalWorld);
    vec3 toEye = normalize(cameraPosition - vWorld);
    float depth = clamp(-dot(normal, toEye) / uReach, 0.0, 1.0);
    float day = smoothstep(-0.35, 0.5, dot(normal, uSun));
    float glow = pow(depth, 2.2) * (0.06 + 0.94 * day) * 1.1;
    gl_FragColor = vec4(uAtmosphere * glow, glow);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const hsl = (hue: number, saturation: number, lightness: number) =>
  new Color().setHSL((((hue % 360) + 360) % 360) / 360, saturation, lightness)

/** How much bigger than its planet the halo shell is. */
export const HALO_SCALE = 1.16

/** The surface of a planet of this tone. `seed` (0 to 1) picks its pattern, and whether it is rock or gas. */
export function surfaceMaterial(tone: number, seed: number): ShaderMaterial {
  const hue = TONE_HUES[tone % TONE_HUES.length] ?? TONE_HUES[0]
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: SURFACE,
    uniforms: {
      uDeep: { value: hsl(hue - 14, 0.5, 0.07) },
      uMid: { value: hsl(hue, 0.42, 0.26) },
      uLight: { value: hsl(hue + 16, 0.36, 0.56) },
      uAtmosphere: { value: hsl(hue, 0.55, 0.66) },
      uSun: { value: SUN },
      uSeed: { value: seed },
      uBands: { value: seed > 0.5 ? 1 : 0 },
    },
  })
}

/** The halo for a planet of this tone. */
export function haloMaterial(tone: number): ShaderMaterial {
  const hue = TONE_HUES[tone % TONE_HUES.length] ?? TONE_HUES[0]
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: HALO,
    uniforms: {
      uAtmosphere: { value: hsl(hue, 0.55, 0.66) },
      uSun: { value: SUN },
      // The shell's own edge, seen from outside: where the glow must have faded to nothing.
      uReach: { value: Math.sqrt(1 - 1 / HALO_SCALE ** 2) },
    },
    side: BackSide,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
}

/** Orbit's bronze and its warm white, as the scene's own colours (styles.css: --bronze, --foreground, dark). */
export const BRONZE = hsl(38, 0.42, 0.62)
export const WARM_WHITE = hsl(36, 0.45, 0.94)

/** A soft round glow, for launches: bright in the middle, nothing at the edge. */
export function glowTexture(): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(255, 244, 224, 1)')
    gradient.addColorStop(0.18, 'rgba(240, 200, 140, 0.75)')
    gradient.addColorStop(0.5, 'rgba(200, 150, 90, 0.18)')
    gradient.addColorStop(1, 'rgba(200, 150, 90, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A line of small type as a picture, for the age rings' labels. Returns the texture and its width over its height. */
export function labelTexture(text: string): { texture: CanvasTexture; aspect: number } {
  const height = 64
  const font = '500 34px "JetBrains Mono Variable", ui-monospace, monospace'
  const canvas = document.createElement('canvas')
  const measure = canvas.getContext('2d')
  if (measure) measure.font = font
  canvas.width = Math.ceil((measure?.measureText(text).width ?? text.length * 20) + 24)
  canvas.height = height
  // Resizing a canvas clears its settings, so the font is set again.
  const context = canvas.getContext('2d')
  if (context) {
    context.font = font
    context.textBaseline = 'middle'
    context.fillStyle = 'rgba(247, 241, 233, 0.62)'
    context.fillText(text, 12, height / 2 + 2)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, aspect: canvas.width / height }
}
