import { Color, ShaderMaterial, Vector3 } from 'three';

import { ERA_COLOURS, GROUND, INK } from '../app/palette';

/**
 * The one material the whole island is drawn with.
 *
 * Every vertex carries the year its building rises (`aYear`). The timeline is
 * the single number `uYear`: a building grows over the year before its own,
 * and anything not yet begun is thrown outside the view. So dragging the
 * slider changes one uniform, and no building is touched from script.
 *
 * The mesh has no normals. Each face works out its own from how its position
 * changes across the screen, which gives the flat-sided look of a massing
 * model and lets walls and roofs share their corners.
 */
/** The vertex shader that raises the buildings. Shared with the picker (pick.ts), so what is pointed at is what is drawn. */
export const RISE_VERTEX = /* glsl */ `
  uniform float uYear;
  attribute float aYear;
  attribute float aEra;
  attribute float aId;
  varying vec3 vWorld;
  varying float vEra;
  varying float vId;

  void main() {
    float grow = clamp(uYear - aYear + 1.0, 0.0, 1.0);
    // Quick at first, settling at full height.
    float risen = 1.0 - pow(1.0 - grow, 3.0);
    vec3 placed = vec3(position.x, position.y * risen, position.z);
    vWorld = placed;
    vEra = aEra;
    vId = aId;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(placed, 1.0);
    // Not begun yet: outside the clip volume, so it costs no pixels.
    if (grow <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uPalette[8];
  uniform vec3 uSun;
  uniform vec3 uHaze;
  uniform float uHazeFrom;
  uniform float uHazeTo;
  uniform float uPicked;
  uniform vec3 uInk;
  varying vec3 vWorld;
  varying float vEra;
  varying float vId;

  void main() {
    vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    float sun = max(dot(normal, uSun), 0.0);
    float sky = 0.5 + 0.5 * normal.y;
    // Walls darken towards the street, as they do between real buildings.
    float street = mix(0.8, 1.0, clamp(vWorld.y / 45.0, 0.0, 1.0));
    float shade = (0.5 + 0.36 * sun + 0.2 * sky) * mix(street, 1.0, normal.y);
    // A little difference from one building to the next, so a block of one era still reads as many.
    float own = 0.95 + 0.09 * fract(sin(vId * 12.9898) * 43758.5453);

    vec3 colour = uPalette[int(vEra + 0.5)] * shade * own;
    // The picked building turns the page's slate ink: the one colour no era uses, so it reads against all of them and the ground.
    if (abs(vId - uPicked) < 0.5) colour = mix(colour, uInk * (0.7 + 0.9 * shade), 0.94);

    float far = smoothstep(uHazeFrom, uHazeTo, distance(vWorld, cameraPosition));
    gl_FragColor = vec4(mix(colour, uHaze, far * 0.5), 1.0);
    #include <colorspace_fragment>
  }
`;

export function createCityMaterial(year: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: RISE_VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uYear: { value: year },
      uPicked: { value: -1 },
      uInk: { value: new Color(INK) },
      uPalette: { value: ERA_COLOURS.map((colour) => new Color(colour)) },
      // From the south-west and well up: afternoon light along the avenues.
      uSun: { value: new Vector3(-0.45, 0.78, 0.44).normalize() },
      uHaze: { value: new Color(GROUND.water) },
      uHazeFrom: { value: 14000 },
      uHazeTo: { value: 48000 },
    },
  });
}

/** Moves the whole city to a point on the timeline. Fractions of a year are what make buildings rise smoothly. */
export function showYear(material: ShaderMaterial, year: number): void {
  material.uniforms['uYear']!.value = year;
}

/** Lights one building up, or none with null. */
export function showPicked(material: ShaderMaterial, id: number | null): void {
  material.uniforms['uPicked']!.value = id ?? -1;
}
