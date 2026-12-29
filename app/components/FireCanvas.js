'use client';

/**
 * FireCanvas — the fire itself, on the GPU.
 *
 * WHY A SHADER AND NOT A LIBRARY
 *
 * The realistic options were weighed and this won on both counts. A Lottie
 * animation means shipping someone else's artwork with its own licence to
 * honour; a canvas particle system (tsparticles and friends) draws thousands
 * of little sprites, which reads as SPARKS rather than flame — the one thing
 * flame does that particles cannot is form continuous, splitting, curling
 * sheets. And both are a dependency for something that is ~90 lines of GLSL.
 *
 * This is the technique real-time fire actually uses:
 *
 *   fBm          five octaves of value noise summed at halving amplitude,
 *                which gives detail at every scale the way turbulence does.
 *   domain warp  the noise is sampled at a position that has ITSELF been
 *                displaced by another noise lookup. This is the whole trick.
 *                Plain fBm scrolling upward looks like moving clouds; warping
 *                the lookup is what makes the field curl back into itself and
 *                produces the licking, tearing, re-merging edges of fire.
 *   rise mask    heat falls off with height on a curve, so flame is dense at
 *                the base and tears into separate tongues as it weakens.
 *   colour ramp  four stacked smoothsteps from deep red through orange and
 *                gold to white-hot, mapped from heat rather than from
 *                position — so the brightest parts are the hottest parts,
 *                wherever they happen to be, which is why the colour moves
 *                with the flame instead of sitting in a fixed gradient.
 *
 * It runs for the ~4 seconds the set piece lasts and then tears the context
 * down. Nothing here persists.
 *
 * WebGL is assumed to work and checked anyway: `onUnsupported` fires when the
 * context cannot be had, and PokeInferno falls back to its SVG fire. That
 * path is real — remote desktops, locked-down VMs and software rendering all
 * refuse WebGL, and this console is run over tunnels into exactly that sort
 * of machine.
 */

import { useEffect, useRef } from 'react';

const VERTEX_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `
precision highp float;

uniform vec2  u_res;
uniform float u_time;
uniform float u_fade;

/* Cheap hash. Not cryptographic and not trying to be — it only has to be
   stable per-coordinate and free of visible structure. */
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

/* Value noise with a smoothstep fade, so cell boundaries do not show as a
   grid — the single most common artefact in a hand-rolled noise. */
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

/* 2.02 rather than 2.0 between octaves: an exact doubling lines the lattices
   up and the sum develops visible repeats. */
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;

  /* Wider than tall in noise space, so tongues are narrow and vertical
     rather than square blobs. */
  vec2 p = vec2(uv.x * 3.4, uv.y * 1.7);

  float t = u_time * 0.62;

  /* THE DOMAIN WARP. Two independent fBm lookups become the offset for the
     third. Remove this and the whole thing is just clouds sliding upward. */
  vec2 q = vec2(
    fbm(p + vec2(0.0, -t)),
    fbm(p + vec2(5.2, 1.3) + vec2(0.0, -t * 1.27))
  );
  float n = fbm(p + q * 0.95 + vec2(0.0, -t * 1.08));

  /* Dense at the base, tearing apart as it climbs. */
  float rise = pow(max(0.0, 1.0 - uv.y), 1.55);

  /* Soften the left and right edges so the wall does not end on a hard
     vertical line at the viewport border. */
  float sides = smoothstep(0.0, 0.14, uv.x) * smoothstep(0.0, 0.14, 1.0 - uv.x);

  float heat = n * rise * 2.65 * sides * u_fade;
  heat = smoothstep(0.16, 1.12, heat);

  /* Stacked ramps rather than a mix chain: each band adds light on top of
     the one below, which is how a real emission spectrum stacks and why the
     core goes white without the mid-tones washing out. */
  vec3 col = vec3(0.0);
  col += vec3(0.92, 0.13, 0.02) * smoothstep(0.04, 0.42, heat);
  col += vec3(1.00, 0.46, 0.05) * smoothstep(0.26, 0.70, heat);
  col += vec3(1.00, 0.88, 0.42) * smoothstep(0.56, 0.94, heat);
  col += vec3(1.00, 1.00, 0.97) * smoothstep(0.86, 1.00, heat);

  gl_FragColor = vec4(col, clamp(heat * 1.2, 0.0, 1.0) * u_fade);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(log || 'shader failed to compile');
  }
  return shader;
}

/**
 * @param {number} durationMs  how long the effect runs, for the fade curve
 * @param {() => void} onUnsupported  called when WebGL cannot be obtained
 */
export default function FireCanvas({ durationMs = 4200, onUnsupported }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    // `premultipliedAlpha: false` so the shader's own alpha is not multiplied
    // into colours that are already additive; `antialias: false` because this
    // draws two triangles and never a hard edge.
    const gl =
      canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false }) ||
      canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });

    if (!gl) {
      if (onUnsupported) onUnsupported();
      return undefined;
    }

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SRC));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'program failed to link');
      }
    } catch (err) {
      // A driver that advertises WebGL and then refuses the shader is a real
      // case on virtualised GPUs. Fall back rather than show a blank canvas.
      console.warn(`[fire] ${err.message}`);
      if (onUnsupported) onUnsupported();
      return undefined;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // Two triangles covering clip space. No geometry beyond this — every
    // shape on screen is produced in the fragment shader.
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uFade = gl.getUniformLocation(program, 'u_fade');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); // additive: fire emits, it does not cover

    /* DPR capped at 1.5. A full-screen five-octave fBm at native retina
       resolution is four times the fragment work for a difference nobody can
       see on something this bright and this fast-moving. */
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const started = performance.now();
    let frame = 0;

    const draw = (now) => {
      const elapsed = now - started;
      const progress = Math.min(1, elapsed / durationMs);

      /* Up fast, hold, then die back — the fire arrives before the dragon
         does and is still burning as it leaves frame. */
      const fade =
        progress < 0.14
          ? progress / 0.14
          : progress > 0.78
            ? Math.max(0, 1 - (progress - 0.78) / 0.22)
            : 1;

      gl.uniform1f(uTime, elapsed / 1000);
      gl.uniform1f(uFade, fade);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      // Hand the GPU memory back now rather than waiting for GC. Browsers cap
      // live WebGL contexts and silently drop the oldest, so a screen that can
      // create these repeatedly has to clean up after itself.
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={canvasRef} className="pk-fire-gl" aria-hidden="true" />;
}
