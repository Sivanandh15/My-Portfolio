import { useEffect, useRef } from 'react';

interface HeroGlassBackgroundProps {
  /** Drift the light, re-seed the grain and follow the pointer. When false, a single still frame is drawn. */
  animate?: boolean;
}

// Approximation shown until the shader's first frame (and kept if WebGL2 is unavailable)
const FALLBACK_BACKGROUND = [
  'repeating-linear-gradient(90deg, rgba(0,0,0,0.38) 0px, rgba(0,0,0,0) 3px, rgba(249,247,242,0.06) 7px, rgba(0,0,0,0) 12px, rgba(0,0,0,0.22) 22px)',
  'radial-gradient(ellipse 55% 45% at 30% 100%, rgba(143,156,150,0.9), rgba(60,85,78,0) 70%)',
  'radial-gradient(ellipse 35% 55% at 98% 42%, rgba(60,85,78,0.85), rgba(60,85,78,0) 70%)',
  'linear-gradient(160deg, #000000 0%, #000000 25%, #0C2B22 55%, #3C554E 100%)',
].join(', ');

const VERTEX_SRC = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;

uniform vec2 uRes;      // canvas size, device px
uniform float uTime;    // seconds
uniform vec2 uPointer;  // smoothed pointer, -1..1
uniform float uFlute;   // reed width, device px

out vec4 outColor;

const vec3 BLACK = vec3(0.0);
const vec3 FOREST = vec3(0.047, 0.169, 0.133);  // #0C2B22
const vec3 SAGE = vec3(0.235, 0.333, 0.306);    // #3C554E
const vec3 CREAM = vec3(0.976, 0.969, 0.949);   // #F9F7F2

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float s = 0.0;
  float amp = 0.5;
  for (int k = 0; k < 4; k++) {
    s += amp * vnoise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return s;
}

// The light behind the glass: black top-left, sage glow low-left and on the right edge,
// slow drifting smoke, and a slightly darker centre so the headline stays legible.
float field(vec2 p, float t) {
  float a = max(uRes.x / uRes.y, 1.1);
  float base = smoothstep(0.08, 1.12, p.x * 0.4 + p.y * 1.05);

  vec2 g1c = vec2(0.3 + 0.05 * sin(t * 0.11) + uPointer.x * 0.05, 0.92 + 0.03 * cos(t * 0.09));
  vec2 d1 = (p - g1c) * vec2(a * 0.42, 1.15);
  float g1 = exp(-dot(d1, d1) * 1.5);

  vec2 g2c = vec2(0.95 + 0.03 * cos(t * 0.13), 0.42 + 0.06 * sin(t * 0.1) + uPointer.y * 0.05);
  vec2 d2 = (p - g2c) * vec2(a * 0.75, 1.1);
  float g2 = exp(-dot(d2, d2) * 1.8);

  vec2 d3 = (p - vec2(0.08, 0.02)) * vec2(a * 0.5, 1.0);
  float shadow = exp(-dot(d3, d3) * 1.6);

  vec2 dc = (p - vec2(0.5, 0.46)) * vec2(a * 0.7, 1.7);
  float centre = exp(-dot(dc, dc) * 2.2);

  float cloud = fbm(vec2(p.x * a * 1.3 + t * 0.025, p.y * 1.6 - t * 0.015)) - 0.5;

  float f = base * 0.55 + g1 * 0.62 + g2 * 0.42;
  f += cloud * 0.62 * (0.3 + f);
  f *= 1.0 - shadow * 0.92;
  f *= 1.0 - centre * 0.16;
  return clamp(f, 0.0, 1.0);
}

// Brightness -> palette: black, forest, sage, then sage lifted toward cream
vec3 ramp(float x) {
  vec3 hi = mix(SAGE, CREAM, 0.44);
  vec3 c = mix(BLACK, FOREST, smoothstep(0.0, 0.34, x));
  c = mix(c, SAGE, smoothstep(0.28, 0.7, x));
  c = mix(c, hi, smoothstep(0.62, 1.0, x));
  return c;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float py = 1.0 - frag.y / uRes.y; // 0 at the top, like the DOM

  // Reeded glass: each reed is a cylindrical lens showing a mirrored, magnified slice of the light
  float fx = frag.x / uFlute;
  float u = fract(fx);
  float lens = u - 0.5;
  float centreX = (floor(fx) + 0.5) * uFlute;
  float sampleX = centreX - lens * uFlute * 3.2;
  vec2 sp = vec2(sampleX / uRes.x, py + lens * lens * 0.03);

  float f = field(sp, uTime);

  // Rounded reed profile: lit left shoulder, shaded right shoulder, soft groove between reeds
  float groove = smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.86, 1.0, u));
  float shoulder = mix(1.06, 0.8, smoothstep(0.1, 1.0, u));
  float s = (u - 0.3) / 0.14;
  float spec = exp(-s * s);
  float lit = clamp(f * shoulder * mix(0.62, 1.0, groove) + spec * f * f * 0.1, 0.0, 1.0);

  vec3 col = ramp(lit);

  // Film grain, re-seeded about 12 times a second
  float grain = hash12(frag + floor(uTime * 12.0) * vec2(37.0, 17.0)) - 0.5;
  col += grain * 0.05;

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[HeroGlassBackground] shader compile failed:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[HeroGlassBackground] program link failed:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

const FRAME_INTERVAL_MS = 1000 / 30; // the light drifts slowly; 30fps is plenty and kinder to batteries

export function HeroGlassBackground({ animate = true }: HeroGlassBackgroundProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return; // the CSS fallback stays visible

    const program = createProgram(gl);
    if (!program) return;

    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // One oversized triangle covers the viewport
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);

    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uPointer = gl.getUniformLocation(program, 'uPointer');
    const uFlute = gl.getUniformLocation(program, 'uFlute');

    let width = 1;
    let height = 1;
    let dpr = 1;
    let fluteCss = 16;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      fluteCss = Math.min(26, Math.max(10, rect.width / 56));
      gl.viewport(0, 0, width, height);
    };

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const startTime = performance.now();
    let raf = 0;
    let lastDraw = -Infinity;
    let inView = true;
    let lost = false;
    let shown = false;

    const draw = (now: number) => {
      if (lost) return;
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;
      gl.uniform2f(uRes, width, height);
      gl.uniform1f(uTime, animate ? (now - startTime) / 1000 : 0);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uFlute, fluteCss * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      lastDraw = now;
      if (!shown) {
        shown = true;
        canvas.style.opacity = '1';
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (now - lastDraw >= FRAME_INTERVAL_MS) draw(now);
      if (animate && inView && !document.hidden && !lost) raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!raf && !lost) raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw(performance.now());
    if (animate) start();

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(wrap);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && animate) start();
        else stop();
      },
      { threshold: 0 }
    );
    io.observe(wrap);

    const onVisibility = () => {
      if (!document.hidden && inView && animate) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (animate) window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      stop();
      canvas.style.opacity = '0'; // reveal the CSS fallback
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (!lost) {
        gl.deleteBuffer(buffer);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      }
    };
  }, [animate]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: FALLBACK_BACKGROUND }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700"
      />
    </div>
  );
}
