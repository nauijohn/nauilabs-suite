import { fragmentShader } from './shaders';

export type SurfaceKind = 'hero' | 'silk' | 'film' | 'glass' | 'type' | 'plate';

type SurfaceOptions = {
  kind: SurfaceKind;
  texture?: TexImageSource;
  plateIndex?: number;
};

type Vec2 = { x: number; y: number };

const vertexShader = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Nacre could not create a WebGL shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'Unknown shader error';
    gl.deleteShader(shader);
    throw new Error(`Nacre shader compilation failed: ${log}`);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, kind: SurfaceKind) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShader(kind),
  );
  const program = gl.createProgram();
  if (!program) throw new Error('Nacre could not create a WebGL program.');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? 'Unknown link error';
    gl.deleteProgram(program);
    throw new Error(`Nacre shader linking failed: ${log}`);
  }
  return program;
}

function makeTexture(gl: WebGL2RenderingContext, source?: TexImageSource) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (source) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }
  return texture;
}

export function mountSurface(canvas: HTMLCanvasElement, options: SurfaceOptions) {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return () => undefined;
  }
  if (!gl) return () => undefined;
  const context = gl;

  let program: WebGLProgram;
  let buffer: WebGLBuffer;
  let texture: WebGLTexture | null;
  try {
    program = createProgram(context, options.kind);
    const nextBuffer = context.createBuffer();
    if (!nextBuffer) throw new Error('Nacre could not create a vertex buffer.');
    buffer = nextBuffer;
    texture = makeTexture(context, options.texture);
  } catch (error) {
    console.error(error);
    return () => undefined;
  }

  context.bindBuffer(context.ARRAY_BUFFER, buffer);
  context.bufferData(
    context.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    context.STATIC_DRAW,
  );
  context.useProgram(program);
  const position = context.getAttribLocation(program, 'aPosition');
  context.enableVertexAttribArray(position);
  context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);

  const uniform = (name: string) => context.getUniformLocation(program, name);
  const uniforms = {
    time: uniform('uTime'),
    resolution: uniform('uResolution'),
    pointer: uniform('uPointer'),
    velocity: uniform('uVelocity'),
    pressed: uniform('uPressed'),
    texture: uniform('uTexture'),
    textureSize: uniform('uTextureSize'),
    plate: uniform('uPlate'),
  };
  context.uniform1i(uniforms.texture, 0);
  context.uniform1f(uniforms.plate, options.plateIndex ?? 0);

  const pointer: Vec2 = { x: 0.58, y: 0.48 };
  const target: Vec2 = { ...pointer };
  const previous: Vec2 = { ...pointer };
  const velocity: Vec2 = { x: 0, y: 0 };
  let pressed = 0;
  let pressedTarget = 0;
  let dragging = false;
  let visible = true;
  let inView = true;
  let frame = 0;
  let disposed = false;
  let start = performance.now();
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dprCap = rect.width < 640 ? 1.25 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      context.viewport(0, 0, width, height);
    }
  }

  function render(now: number) {
    if (disposed) return;
    resize();
    const ease = reducedMotion ? 1 : 0.085;
    pointer.x += (target.x - pointer.x) * ease;
    pointer.y += (target.y - pointer.y) * ease;
    velocity.x += ((pointer.x - previous.x) * 18 - velocity.x) * 0.12;
    velocity.y += ((pointer.y - previous.y) * 18 - velocity.y) * 0.12;
    previous.x = pointer.x;
    previous.y = pointer.y;
    pressed += (pressedTarget - pressed) * 0.1;

    context.useProgram(program);
    context.activeTexture(context.TEXTURE0);
    context.bindTexture(context.TEXTURE_2D, texture);
    context.uniform1f(uniforms.time, reducedMotion ? 2.4 : (now - start) / 1000);
    context.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    context.uniform2f(uniforms.pointer, pointer.x, pointer.y);
    context.uniform2f(uniforms.velocity, velocity.x, velocity.y);
    context.uniform1f(uniforms.pressed, pressed);
    const width = 'width' in (options.texture ?? {}) ? Number((options.texture as HTMLImageElement).width) : 1;
    const height = 'height' in (options.texture ?? {}) ? Number((options.texture as HTMLImageElement).height) : 1;
    context.uniform2f(uniforms.textureSize, width, height);
    context.drawArrays(context.TRIANGLES, 0, 3);
  }

  function schedule() {
    if (!reducedMotion && visible && inView && !frame && !disposed) {
      frame = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    frame = 0;
    render(now);
    schedule();
  }

  function pointFromEvent(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    target.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    target.y = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
  }

  function onPointerDown(event: PointerEvent) {
    dragging = true;
    pressedTarget = 1;
    pointFromEvent(event);
    canvas.setPointerCapture?.(event.pointerId);
    if (reducedMotion) render(performance.now());
  }

  function onPointerMove(event: PointerEvent) {
    if (dragging || options.kind === 'film') {
      pointFromEvent(event);
      if (reducedMotion) render(performance.now());
    }
  }

  function onPointerUp(event: PointerEvent) {
    dragging = false;
    pressedTarget = 0;
    if (canvas.hasPointerCapture?.(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    if (reducedMotion) render(performance.now());
  }

  function onVisibilityChange() {
    visible = !document.hidden;
    if (visible) {
      start = performance.now();
      schedule();
    }
  }

  function onContextLost(event: Event) {
    event.preventDefault();
    visible = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  const resizeObserver =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          resize();
          if (reducedMotion) render(performance.now());
        });
  resizeObserver?.observe(canvas);
  if (!resizeObserver) window.addEventListener('resize', resize);

  const intersectionObserver =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            inView = entry.isIntersecting;
            if (inView) schedule();
          },
          { rootMargin: '120px' },
        );
  intersectionObserver?.observe(canvas);

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('webglcontextlost', onContextLost);
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();
  render(start);
  schedule();

  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    if (!resizeObserver) window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    context.deleteTexture(texture);
    context.deleteBuffer(buffer);
    context.deleteProgram(program);
  };
}
