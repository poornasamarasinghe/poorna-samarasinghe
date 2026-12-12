'use client';

import { useEffect, useRef } from 'react';

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

interface PointerState {
  texcoordX: number;
  texcoordY: number;
  prevTexcoordX: number;
  prevTexcoordY: number;
  deltaX: number;
  deltaY: number;
  moved: boolean;
  color: RGB;
}

const PALETTE: RGB[] = [
  { r: 0.28, g: 0.32, b: 0.92 }, // Indigo
  { r: 0.56, g: 0.25, b: 0.88 }, // Purple
  { r: 0.85, g: 0.26, b: 0.62 }, // Pink
  { r: 0.18, g: 0.62, b: 0.92 }, // Sky cyan
  { r: 0.42, g: 0.22, b: 0.86 }, // Violet
];

const SIM_CONFIG = {
  SIM_RESOLUTION: 128,
  DYE_RESOLUTION: 768,
  DENSITY_DISSIPATION: 1.35,
  VELOCITY_DISSIPATION: 0.45,
  PRESSURE: 0.8,
  PRESSURE_ITERATIONS: 18,
  CURL: 28,
  SPLAT_RADIUS: 0.22,
  SPLAT_FORCE: 5200,
};

const pickPaletteColor = (): RGB => {
  const base = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  const boost = 0.24;
  return {
    r: base.r * boost,
    g: base.g * boost,
    b: base.b * boost,
  };
};

const BASE_VERTEX_SHADER = `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;

  void main () {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const CLEAR_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  uniform sampler2D uTexture;
  uniform float value;

  void main () {
    gl_FragColor = value * texture2D(uTexture, vUv);
  }
`;

const DISPLAY_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTexture;

  void main () {
    vec3 c = texture2D(uTexture, vUv).rgb;
    float intensity = max(c.r, max(c.g, c.b));
    float alpha = clamp(intensity * 0.92, 0.0, 0.85);
    gl_FragColor = vec4(c, alpha);
  }
`;

const SPLAT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    vec3 splat = exp(-dot(p, p) / radius) * color;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`;

const ADVECTION_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float dissipation;

  void main () {
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
    vec4 result = texture2D(uSource, coord);
    float decay = 1.0 + dissipation * dt;
    gl_FragColor = result / decay;
  }
`;

const DIVERGENCE_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;
    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vL.x < 0.0) { L = -C.x; }
    if (vR.x > 1.0) { R = -C.x; }
    if (vT.y > 1.0) { T = -C.y; }
    if (vB.y < 0.0) { B = -C.y; }
    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const CURL_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).y;
    float R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x;
    float B = texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const VORTICITY_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float curl;
  uniform float dt;

  void main () {
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * dt;
    velocity = min(max(velocity, -1000.0), 1000.0);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const PRESSURE_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const GRADIENT_SUBTRACT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

class GLProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null> = {};
  private gl: WebGLRenderingContext | WebGL2RenderingContext;

  constructor(
    gl: WebGLRenderingContext | WebGL2RenderingContext,
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader
  ) {
    this.gl = gl;
    const program = gl.createProgram();
    if (!program) {
      throw new Error('Failed to create WebGL program');
    }
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(info || 'Failed to link WebGL program');
    }

    this.program = program;
    const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < uniformCount; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) {
        this.uniforms[info.name] = gl.getUniformLocation(program, info.name);
      }
    }
  }

  bind() {
    this.gl.useProgram(this.program);
  }
}

const compileShader = (
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader => {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create WebGL shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(info || 'Failed to compile WebGL shader');
  }
  return shader;
};

const supportsRenderTarget = (
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  internalFormat: number,
  format: number,
  type: number
): boolean => {
  const texture = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!texture || !fbo) return false;

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0
  );

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fbo);
  gl.deleteTexture(texture);
  return status === gl.FRAMEBUFFER_COMPLETE;
};

const startCanvas2DFallback = (canvas: HTMLCanvasElement): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const blobs: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    life: number;
    maxLife: number;
  }> = [];

  const colors = [
    'rgba(99, 102, 241, 0.22)',
    'rgba(168, 85, 247, 0.20)',
    'rgba(236, 72, 153, 0.18)',
    'rgba(56, 189, 248, 0.18)',
  ];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const spawn = (x: number, y: number, vx: number, vy: number) => {
    blobs.push({
      x,
      y,
      vx,
      vy,
      radius: 90 + Math.random() * 80,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 0,
      maxLife: 85 + Math.random() * 45,
    });
    if (blobs.length > 42) blobs.shift();
  };

  let lastX = window.innerWidth * 0.5;
  let lastY = window.innerHeight * 0.5;

  const onMouseMove = (e: MouseEvent) => {
    const dx = (e.clientX - lastX) * 0.18;
    const dy = (e.clientY - lastY) * 0.18;
    spawn(e.clientX, e.clientY, dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
  };

  const ambientTimer = window.setInterval(() => {
    if (document.hidden) return;
    const angle = Math.random() * Math.PI * 2;
    spawn(
      Math.random() * window.innerWidth,
      Math.random() * window.innerHeight,
      Math.cos(angle) * 2.5,
      Math.sin(angle) * 2.5
    );
  }, 1400);

  let rafId = 0;
  const render = () => {
    rafId = window.requestAnimationFrame(render);
    if (document.hidden) return;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = blobs.length - 1; i >= 0; i--) {
      const b = blobs[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.98;
      b.vy *= 0.98;
      b.radius += 0.4;
      b.life += 1;

      const progress = b.life / b.maxLife;
      const alpha = Math.sin(progress * Math.PI);
      if (b.life >= b.maxLife) {
        blobs.splice(i, 1);
        continue;
      }

      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius);
      grad.addColorStop(0, b.color);
      grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  rafId = window.requestAnimationFrame(render);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.clearInterval(ambientTimer);
    window.removeEventListener('resize', resize);
    window.removeEventListener('mousemove', onMouseMove);
  };
};

export default function FluidBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const contextParams: WebGLContextAttributes = {
      alpha: true,
      premultipliedAlpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: false,
    };

    const webgl2 = canvas.getContext('webgl2', contextParams);
    const isWebGL2 = Boolean(webgl2);
    const gl: WebGLRenderingContext | WebGL2RenderingContext | null =
      webgl2 || canvas.getContext('webgl', contextParams);

    if (!gl) {
      return startCanvas2DFallback(canvas);
    }

    let internalFormat: number = gl.RGBA;
    const format: number = gl.RGBA;
    let texType: number = gl.UNSIGNED_BYTE;
    let filtering: number = gl.LINEAR;

    if (isWebGL2 && webgl2) {
      webgl2.getExtension('EXT_color_buffer_float');
      internalFormat = webgl2.RGBA16F;
      texType = webgl2.HALF_FLOAT;
      filtering = gl.LINEAR;
    } else {
      const halfFloat = gl.getExtension('OES_texture_half_float');
      const halfFloatLinear = gl.getExtension('OES_texture_half_float_linear');
      gl.getExtension('EXT_color_buffer_half_float');
      if (halfFloat) {
        texType = halfFloat.HALF_FLOAT_OES;
        filtering = halfFloatLinear ? gl.LINEAR : gl.NEAREST;
      }
    }

    if (!supportsRenderTarget(gl, internalFormat, format, texType)) {
      return startCanvas2DFallback(canvas);
    }

    const getResolution = (resolution: number) => {
      let aspectRatio = gl.drawingBufferWidth / Math.max(1, gl.drawingBufferHeight);
      if (aspectRatio < 1) aspectRatio = 1 / aspectRatio;
      const min = Math.round(resolution);
      const max = Math.round(resolution * aspectRatio);
      return gl.drawingBufferWidth > gl.drawingBufferHeight
        ? { width: max, height: min }
        : { width: min, height: max };
    };

    const resizeCanvas = (): 'none' | 'minor' | 'major' => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.floor(window.innerWidth * dpr));
      const height = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        const widthChanged = Math.abs(canvas.width - width) > 2;
        const bigHeightChange = Math.abs(canvas.height - height) > 160;
        canvas.width = width;
        canvas.height = height;
        return widthChanged || bigHeightChange ? 'major' : 'minor';
      }
      return 'none';
    };

    resizeCanvas();

    let vertexShader: WebGLShader;
    let clearProgram: GLProgram;
    let displayProgram: GLProgram;
    let splatProgram: GLProgram;
    let advectionProgram: GLProgram;
    let divergenceProgram: GLProgram;
    let curlProgram: GLProgram;
    let vorticityProgram: GLProgram;
    let pressureProgram: GLProgram;
    let gradientSubtractProgram: GLProgram;

    try {
      vertexShader = compileShader(gl, gl.VERTEX_SHADER, BASE_VERTEX_SHADER);
      clearProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, CLEAR_SHADER)
      );
      displayProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, DISPLAY_SHADER)
      );
      splatProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, SPLAT_SHADER)
      );
      advectionProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, ADVECTION_SHADER)
      );
      divergenceProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, DIVERGENCE_SHADER)
      );
      curlProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, CURL_SHADER)
      );
      vorticityProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, VORTICITY_SHADER)
      );
      pressureProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, PRESSURE_SHADER)
      );
      gradientSubtractProgram = new GLProgram(
        gl,
        vertexShader,
        compileShader(gl, gl.FRAGMENT_SHADER, GRADIENT_SUBTRACT_SHADER)
      );
    } catch {
      return startCanvas2DFallback(canvas);
    }

    const quadBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]),
      gl.STATIC_DRAW
    );
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array([0, 1, 2, 0, 2, 3]),
      gl.STATIC_DRAW
    );
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const blit = (target: FBO | null) => {
      if (target === null) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } else {
        gl.viewport(0, 0, target.width, target.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      }
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    };

    const createFBO = (w: number, h: number, filter: number): FBO => {
      gl.activeTexture(gl.TEXTURE0);
      const texture = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        internalFormat,
        w,
        h,
        0,
        format,
        texType,
        null
      );

      const fbo = gl.createFramebuffer() as WebGLFramebuffer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0
      );
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);

      return {
        texture,
        fbo,
        width: w,
        height: h,
        texelSizeX: 1 / w,
        texelSizeY: 1 / h,
        attach(id: number) {
          gl.activeTexture(gl.TEXTURE0 + id);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          return id;
        },
      };
    };

    const createDoubleFBO = (
      w: number,
      h: number,
      filter: number
    ): DoubleFBO => {
      let fbo1 = createFBO(w, h, filter);
      let fbo2 = createFBO(w, h, filter);
      return {
        width: w,
        height: h,
        texelSizeX: fbo1.texelSizeX,
        texelSizeY: fbo1.texelSizeY,
        get read() {
          return fbo1;
        },
        set read(value: FBO) {
          fbo1 = value;
        },
        get write() {
          return fbo2;
        },
        set write(value: FBO) {
          fbo2 = value;
        },
        swap() {
          const temp = fbo1;
          fbo1 = fbo2;
          fbo2 = temp;
        },
      };
    };

    const getDyeResolution = () =>
      window.innerWidth < 768 ? 512 : SIM_CONFIG.DYE_RESOLUTION;

    const simRes = getResolution(SIM_CONFIG.SIM_RESOLUTION);
    const dyeRes = getResolution(getDyeResolution());

    let dye = createDoubleFBO(dyeRes.width, dyeRes.height, filtering);
    let velocity = createDoubleFBO(simRes.width, simRes.height, filtering);
    let divergence = createFBO(simRes.width, simRes.height, gl.NEAREST);
    let curl = createFBO(simRes.width, simRes.height, gl.NEAREST);
    let pressure = createDoubleFBO(simRes.width, simRes.height, gl.NEAREST);

    const initFramebuffers = () => {
      const nextSim = getResolution(SIM_CONFIG.SIM_RESOLUTION);
      const nextDye = getResolution(getDyeResolution());
      dye = createDoubleFBO(nextDye.width, nextDye.height, filtering);
      velocity = createDoubleFBO(nextSim.width, nextSim.height, filtering);
      divergence = createFBO(nextSim.width, nextSim.height, gl.NEAREST);
      curl = createFBO(nextSim.width, nextSim.height, gl.NEAREST);
      pressure = createDoubleFBO(nextSim.width, nextSim.height, gl.NEAREST);
    };

    const correctRadius = (radius: number) => {
      const aspectRatio = canvas.width / Math.max(1, canvas.height);
      return aspectRatio > 1 ? radius * aspectRatio : radius;
    };

    const splat = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      color: RGB
    ) => {
      splatProgram.bind();
      gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
      gl.uniform1f(
        splatProgram.uniforms.aspectRatio,
        canvas.width / Math.max(1, canvas.height)
      );
      gl.uniform2f(splatProgram.uniforms.point, x, y);
      gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
      gl.uniform1f(
        splatProgram.uniforms.radius,
        correctRadius(SIM_CONFIG.SPLAT_RADIUS / 100)
      );
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
      gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
      blit(dye.write);
      dye.swap();
    };

    const multipleSplats = (count: number) => {
      for (let i = 0; i < count; i++) {
        const color = pickPaletteColor();
        color.r *= 3.2;
        color.g *= 3.2;
        color.b *= 3.2;
        const x = 0.15 + Math.random() * 0.7;
        const y = 0.15 + Math.random() * 0.7;
        const angle = Math.random() * Math.PI * 2;
        const speed = 280 + Math.random() * 380;
        splat(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color);
      }
    };

    const pointer: PointerState = {
      texcoordX: 0.5,
      texcoordY: 0.5,
      prevTexcoordX: 0.5,
      prevTexcoordY: 0.5,
      deltaX: 0,
      deltaY: 0,
      moved: false,
      color: pickPaletteColor(),
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const x = clientX / Math.max(1, window.innerWidth);
      const y = 1 - clientY / Math.max(1, window.innerHeight);
      const aspectRatio = canvas.width / Math.max(1, canvas.height);

      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.texcoordX = x;
      pointer.texcoordY = y;

      let dx = pointer.texcoordX - pointer.prevTexcoordX;
      let dy = pointer.texcoordY - pointer.prevTexcoordY;
      if (aspectRatio < 1) dx *= aspectRatio;
      if (aspectRatio > 1) dy /= aspectRatio;

      pointer.deltaX = dx;
      pointer.deltaY = dy;
      pointer.moved = Math.abs(dx) > 0 || Math.abs(dy) > 0;
    };

    let colorFlipTick = 0;
    const onMouseMove = (e: MouseEvent) => {
      colorFlipTick += 1;
      if (colorFlipTick % 12 === 0) {
        pointer.color = pickPaletteColor();
      }
      updatePointer(e.clientX, e.clientY);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const touch = e.touches[0];
      const x = touch.clientX / Math.max(1, window.innerWidth);
      const y = 1 - touch.clientY / Math.max(1, window.innerHeight);
      pointer.texcoordX = x;
      pointer.texcoordY = y;
      pointer.prevTexcoordX = x;
      pointer.prevTexcoordY = y;
      pointer.moved = false;
      pointer.color = pickPaletteColor();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const touch = e.touches[0];
      updatePointer(touch.clientX, touch.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      const x = e.clientX / Math.max(1, window.innerWidth);
      const y = 1 - e.clientY / Math.max(1, window.innerHeight);
      const burst = pickPaletteColor();
      burst.r *= 2.4;
      burst.g *= 2.4;
      burst.b *= 2.4;
      const angle = Math.random() * Math.PI * 2;
      splat(x, y, Math.cos(angle) * 320, Math.sin(angle) * 320, burst);
    };

    const onResize = () => {
      if (resizeCanvas() === 'major') {
        initFramebuffers();
      }
    };

    // Initial welcoming fluid swirl + subtle periodic ambient movement
    multipleSplats(5);
    const ambientInterval = window.setInterval(() => {
      if (!document.hidden) {
        multipleSplats(1);
      }
    }, 3600);

    let lastTime = performance.now();
    let rafId = 0;

    const step = (dt: number) => {
      gl.disable(gl.BLEND);

      curlProgram.bind();
      gl.uniform2f(
        curlProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
      blit(curl);

      vorticityProgram.bind();
      gl.uniform2f(
        vorticityProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(
        vorticityProgram.uniforms.uVelocity,
        velocity.read.attach(0)
      );
      gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
      gl.uniform1f(vorticityProgram.uniforms.curl, SIM_CONFIG.CURL);
      gl.uniform1f(vorticityProgram.uniforms.dt, dt);
      blit(velocity.write);
      velocity.swap();

      divergenceProgram.bind();
      gl.uniform2f(
        divergenceProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(
        divergenceProgram.uniforms.uVelocity,
        velocity.read.attach(0)
      );
      blit(divergence);

      clearProgram.bind();
      gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
      gl.uniform1f(clearProgram.uniforms.value, SIM_CONFIG.PRESSURE);
      blit(pressure.write);
      pressure.swap();

      pressureProgram.bind();
      gl.uniform2f(
        pressureProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(
        pressureProgram.uniforms.uDivergence,
        divergence.attach(0)
      );
      for (let i = 0; i < SIM_CONFIG.PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(
          pressureProgram.uniforms.uPressure,
          pressure.read.attach(1)
        );
        blit(pressure.write);
        pressure.swap();
      }

      gradientSubtractProgram.bind();
      gl.uniform2f(
        gradientSubtractProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      gl.uniform1i(
        gradientSubtractProgram.uniforms.uPressure,
        pressure.read.attach(0)
      );
      gl.uniform1i(
        gradientSubtractProgram.uniforms.uVelocity,
        velocity.read.attach(1)
      );
      blit(velocity.write);
      velocity.swap();

      advectionProgram.bind();
      gl.uniform2f(
        advectionProgram.uniforms.texelSize,
        velocity.texelSizeX,
        velocity.texelSizeY
      );
      const velocityId = velocity.read.attach(0);
      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
      gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
      gl.uniform1f(advectionProgram.uniforms.dt, dt);
      gl.uniform1f(
        advectionProgram.uniforms.dissipation,
        SIM_CONFIG.VELOCITY_DISSIPATION
      );
      blit(velocity.write);
      velocity.swap();

      gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
      gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
      gl.uniform1f(
        advectionProgram.uniforms.dissipation,
        SIM_CONFIG.DENSITY_DISSIPATION
      );
      blit(dye.write);
      dye.swap();
    };

    const render = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.016667);
      lastTime = now;

      if (!document.hidden) {
        if (pointer.moved) {
          pointer.moved = false;
          splat(
            pointer.texcoordX,
            pointer.texcoordY,
            pointer.deltaX * SIM_CONFIG.SPLAT_FORCE,
            pointer.deltaY * SIM_CONFIG.SPLAT_FORCE,
            pointer.color
          );
        }

        step(dt);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        displayProgram.bind();
        gl.uniform1i(displayProgram.uniforms.uTexture, dye.read.attach(0));
        blit(null);
      }

      rafId = window.requestAnimationFrame(render);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize);

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(ambientInterval);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 opacity-80"
    />
  );
}
