import {
  type BufferGeometry,
  Color,
  type IUniform,
  Mesh,
  type PerspectiveCamera,
  ShaderMaterial,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

import { RISE_VERTEX } from './materials';

/**
 * Finds the building under a point on the canvas by drawing the city once
 * more, into a single pixel, with each building's id as its colour. The
 * graphics card does the search, so pointing never walks 45,000 buildings on
 * the main thread, and the answer always matches what is on screen: the same
 * vertex shader raises the buildings, from the same year.
 */
export type Picker = {
  /** The id of the building at this canvas position (CSS pixels from its top left), or null for none. */
  at(x: number, y: number): number | null;
  dispose(): void;
};

const FRAGMENT = /* glsl */ `
  varying float vId;

  void main() {
    // Zero is "nothing here", so ids are stored one up, a byte per channel.
    float stored = vId + 1.0;
    gl_FragColor = vec4(mod(stored, 256.0), mod(floor(stored / 256.0), 256.0), floor(stored / 65536.0), 255.0) / 255.0;
  }
`;

export function createPicker(
  gl: WebGLRenderer,
  camera: PerspectiveCamera,
  geometry: BufferGeometry,
  year: IUniform<number>,
): Picker {
  const material = new ShaderMaterial({ vertexShader: RISE_VERTEX, fragmentShader: FRAGMENT, uniforms: { uYear: year } });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const target = new WebGLRenderTarget(1, 1);
  const pixel = new Uint8Array(4);
  const before = new Color();

  return {
    at(x, y) {
      const canvas = gl.domElement;
      // Narrow the camera to the one pixel under the pointer.
      camera.setViewOffset(canvas.clientWidth, canvas.clientHeight, Math.floor(x), Math.floor(y), 1, 1);
      gl.getClearColor(before);
      const alpha = gl.getClearAlpha();
      gl.setRenderTarget(target);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(mesh, camera);
      gl.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
      gl.setRenderTarget(null);
      gl.setClearColor(before, alpha);
      camera.clearViewOffset();
      const stored = pixel[0]! + pixel[1]! * 256 + pixel[2]! * 65536;
      return stored === 0 ? null : stored - 1;
    },
    dispose() {
      material.dispose();
      target.dispose();
    },
  };
}
