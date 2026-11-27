// WebGL "Slat" Renderer + Shared Video Pool + Procedural Textures (Savarra Engine)

export const CF_BASE =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';

export function imgWrap(file: string, w = 2048): string {
  const full = CF_BASE + file;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(full)}&w=${w}&q=90`;
}

export const ASSETS = {
  dolly: CF_BASE + 'hf_20261127_075326_45e42d39-00f4-4c74-9c90-5ba233fb43f4.mp4',
  herd: CF_BASE + 'hf_20261127_075332_3402758d-81b7-4c2f-a15e-4af2c1d39f3b.mp4',
  grow: CF_BASE + 'hf_20261127_075342_e4d5673d-dce5-4f3a-bbf6-b954479997e2.mp4',
  egrets: CF_BASE + 'hf_20261127_075346_035c9c3b-fa18-4c20-8e09-5b3ab8ae5c0b.mp4',
  plate1400: imgWrap('hf_20261127_075131_03af1295-d235-4be2-98ac-3762e8b10de0.png', 1400),
  plate2048: imgWrap('hf_20261127_075131_03af1295-d235-4be2-98ac-3762e8b10de0.png', 2048),
  acacia: imgWrap('hf_20261127_075134_28bc20a4-7a98-45c6-8c50-9ab46dfa7187.png', 1400),
  hills: imgWrap('hf_20261127_090756_1f4f07e2-2ea7-49d7-b623-a0587dd288f5.png', 1600),
  ridge: imgWrap('hf_20261127_090759_edf571ce-eb55-4986-96dd-4ece3a90470a.png', 1600),
  huts: imgWrap('hf_20261127_090801_6b5e67c6-077f-4ba6-9179-86abaebda375.png', 1200),
  cloud: imgWrap('hf_20261127_090805_2a28cc34-c9b1-448e-aba8-6abc89cc2de6.png', 1400),
  cards: imgWrap('hf_20261127_075144_175f1302-11c1-4f72-b7ef-35320b7d50e1.png', 2048),
} as const;

export function makeSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// =========================================================================
// Shared Video Pool (1 <video> element per URL, reference-counted playback)
// =========================================================================
interface SharedVideoEntry {
  el: HTMLVideoElement;
  loop: boolean;
  refs: number;
  endedOnce: boolean;
  ready: boolean;
}

const videoPool = new Map<string, SharedVideoEntry>();

function getSharedVideo(src: string, loop: boolean): SharedVideoEntry {
  const key = `${src}::${loop ? 'loop' : 'once'}`;
  const existing = videoPool.get(key);
  if (existing) return existing;

  const video = document.createElement('video');
  video.src = src;
  video.muted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.crossOrigin = 'anonymous';
  video.preload = 'auto';
  video.loop = loop;

  const entry: SharedVideoEntry = {
    el: video,
    loop,
    refs: 0,
    endedOnce: false,
    ready: false,
  };

  video.addEventListener('loadeddata', () => {
    entry.ready = true;
  });

  if (!loop) {
    video.addEventListener('ended', () => {
      entry.endedOnce = true;
      video.pause();
    });
  }

  video.load();
  videoPool.set(key, entry);
  return entry;
}

function retainVideo(entry: SharedVideoEntry) {
  entry.refs += 1;
  if (entry.refs === 1 && !entry.endedOnce) {
    entry.el.play().catch(() => {
      // Autoplay fallback handled silently
    });
  }
}

function releaseVideo(entry: SharedVideoEntry) {
  entry.refs = Math.max(0, entry.refs - 1);
  if (entry.refs === 0) {
    entry.el.pause();
  }
}

// =========================================================================
// Repeated-halving Grid Averager
// =========================================================================
function averageToSmallCanvas(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  targetW: number,
  targetH: number,
  outCanvas: HTMLCanvasElement,
  scratchA: HTMLCanvasElement,
  scratchB: HTMLCanvasElement
): HTMLCanvasElement | null {
  const sw =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
        ? source.naturalWidth
        : source.width;
  const sh =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
        ? source.naturalHeight
        : source.height;

  if (!sw || !sh) return null;

  const tw = Math.max(4, Math.round(targetW));
  const th = Math.max(4, Math.round(targetH));

  let curSource: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement = source;
  let cw = sw;
  let ch = sh;
  let useA = true;

  // Repeatedly halve down until within 2x of target dimensions
  while (cw * 0.5 > tw && ch * 0.5 > th) {
    const nw = Math.max(tw, Math.floor(cw * 0.5));
    const nh = Math.max(th, Math.floor(ch * 0.5));
    const dest = useA ? scratchA : scratchB;
    if (dest.width !== nw || dest.height !== nh) {
      dest.width = nw;
      dest.height = nh;
    }
    const ctx = dest.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, nw, nh);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(curSource, 0, 0, cw, ch, 0, 0, nw, nh);
    curSource = dest;
    cw = nw;
    ch = nh;
    useA = !useA;
  }

  if (outCanvas.width !== tw || outCanvas.height !== th) {
    outCanvas.width = tw;
    outCanvas.height = th;
  }
  const octx = outCanvas.getContext('2d');
  if (!octx) return null;
  octx.fillStyle = '#000000';
  octx.fillRect(0, 0, tw, th);
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(curSource, 0, 0, cw, ch, 0, 0, tw, th);
  return outCanvas;
}

// =========================================================================
// Unit Parsing (% of canvas or vw relative to canvas CSS width)
// =========================================================================
function parseUnit(
  val: number | string | undefined,
  axisSize: number,
  canvasWidth: number,
  fallback = 0
): number {
  if (val === undefined) return fallback;
  if (typeof val === 'number') return val;
  const trimmed = val.trim();
  if (trimmed.endsWith('vw')) {
    return (parseFloat(trimmed) / 100) * canvasWidth;
  }
  if (trimmed.endsWith('%')) {
    return (parseFloat(trimmed) / 100) * axisSize;
  }
  const n = parseFloat(trimmed);
  return Number.isNaN(n) ? fallback : n;
}

function parsePctNumber(val: number | string | undefined, fallback: number): number {
  if (val === undefined) return fallback;
  if (typeof val === 'number') return val;
  const trimmed = val.trim();
  if (trimmed.endsWith('%')) return parseFloat(trimmed) / 100;
  const n = parseFloat(trimmed);
  return Number.isNaN(n) ? fallback : n;
}

function hexToRgbNorm(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

// =========================================================================
// Slat Layer & Controller Types
// =========================================================================
export interface SlatLayerConfig {
  gamma?: number;
  blackPoint?: number;
  whitePoint?: number;
  threshold?: number;
  xSquares?: number;
  ySquares?: number;
  minSquareWidth?: number | string;
  maxSquareWidth?: number | string;
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  bgOpacity?: number;
  fillOpacity?: number;
}

export interface SlatLayerInput {
  type: 'image' | 'video' | 'canvas';
  src?: string;
  el?: HTMLCanvasElement;
  flipX?: boolean;
  flipY?: boolean;
  loop?: boolean;
  cut?: number;
  fade?: number;
  config?: SlatLayerConfig;
}

export interface SlatRuntimeLayer {
  type: 'image' | 'video' | 'canvas';
  flipX: boolean;
  flipY: boolean;
  loop: boolean;
  cut: number;
  fade: number;
  config: Required<SlatLayerConfig>;
  tex: WebGLTexture | null;
  ready: boolean;
  videoEntry?: SharedVideoEntry;
  lastVideoTime: number;
  avgCanvas: HTMLCanvasElement;
  scratchA: HTMLCanvasElement;
  scratchB: HTMLCanvasElement;
  sourceEl?: HTMLImageElement | HTMLCanvasElement;
}

export interface SlatController {
  layers: SlatRuntimeLayer[];
  renderOnce: () => void;
  destroy: () => void;
}

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;

uniform sampler2D uTex;
uniform vec2 uCanvasSize;
uniform vec4 uRect; // x, by, w, h in GL pixels
uniform vec2 uGrid; // xSquares, ySquares
uniform vec2 uTexSize; // averaged texture dimensions
uniform float uFlipX;
uniform float uFlipY;
uniform float uCut;
uniform float uGamma;
uniform float uBlackPoint;
uniform float uWhitePoint;
uniform float uThreshold;
uniform float uMinW;
uniform float uMaxW;
uniform float uFade;
uniform vec3 uBg;
uniform vec3 uFill;
uniform float uBgOpacity;
uniform float uFillOpacity;

bool isCut(vec4 c) {
  return (c.a < 0.01) || (c.r < uCut && c.g < uCut && c.b < uCut);
}

void main() {
  vec2 p = gl_FragCoord.xy;
  if (p.x < uRect.x || p.x > uRect.x + uRect.z || p.y < uRect.y || p.y > uRect.y + uRect.w) {
    discard;
  }

  vec2 lc = (p - uRect.xy) / uRect.zw; // 0..1, bottom=0, top=1
  vec2 ci = floor(lc * uGrid);
  vec2 cc0 = (ci + 0.5) / uGrid;

  // Texture UV: flip Y because HTML canvas 0,0 is top-left while GL y=0 is bottom
  vec2 uv = vec2(
    uFlipX > 0.5 ? (1.0 - cc0.x) : cc0.x,
    uFlipY > 0.5 ? cc0.y : (1.0 - cc0.y)
  );

  vec4 texel = texture2D(uTex, uv);
  if (isCut(texel)) {
    discard;
  }

  // 8-neighbor erosion (1 texel radius)
  vec2 stepUv = 1.0 / max(uTexSize, vec2(1.0));
  for (int ox = -1; ox <= 1; ox++) {
    for (int oy = -1; oy <= 1; oy++) {
      if (ox == 0 && oy == 0) continue;
      vec2 nuv = uv + vec2(float(ox), float(oy)) * stepUv;
      if (nuv.x < 0.0 || nuv.x > 1.0 || nuv.y < 0.0 || nuv.y > 1.0) continue;
      if (isCut(texture2D(uTex, nuv))) {
        discard;
      }
    }
  }

  vec3 rgb = texel.rgb;
  if (abs(uGamma - 1.0) > 0.001) {
    rgb = pow(max(rgb, vec3(0.0001)), vec3(uGamma));
  }

  float denom = uWhitePoint - uBlackPoint;
  if (abs(denom) < 0.0001) {
    denom = denom >= 0.0 ? 0.0001 : -0.0001;
  }
  rgb = clamp((rgb * 255.0 - uBlackPoint) / denom, 0.0, 1.0);

  float br = ((rgb.r + rgb.g + rgb.b) / 3.0) * texel.a;

  if (uFade > 0.0001) {
    br = mix(br, 1.0, 1.0 - smoothstep(0.0, uFade, lc.y));
  }

  if (br > uThreshold / 255.0) {
    if (uBgOpacity <= 0.001) discard;
    gl_FragColor = vec4(uBg, uBgOpacity);
    return;
  }

  float lw = (1.0 - br) * (uMaxW - uMinW) + uMinW;
  float cellLocalX = fract(lc.x * uGrid.x);

  if (abs(cellLocalX - 0.5) < lw * 0.5) {
    if (uFillOpacity <= 0.001) discard;
    gl_FragColor = vec4(uFill, uFillOpacity);
  } else {
    if (uBgOpacity <= 0.001) discard;
    gl_FragColor = vec4(uBg, uBgOpacity);
  }
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('Slat shader compile error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function slatCanvas(
  canvas: HTMLCanvasElement,
  layerInputs: SlatLayerInput[],
  options: { bg: string; fill: string }
): SlatController {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
  });

  const bgRgb = hexToRgbNorm(options.bg);
  const fillRgb = hexToRgbNorm(options.fill);

  if (!gl) {
    return {
      layers: [],
      renderOnce: () => {},
      destroy: () => {},
    };
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    return { layers: [], renderOnce: () => {}, destroy: () => {} };
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const uniforms = {
    uTex: gl.getUniformLocation(prog, 'uTex'),
    uCanvasSize: gl.getUniformLocation(prog, 'uCanvasSize'),
    uRect: gl.getUniformLocation(prog, 'uRect'),
    uGrid: gl.getUniformLocation(prog, 'uGrid'),
    uTexSize: gl.getUniformLocation(prog, 'uTexSize'),
    uFlipX: gl.getUniformLocation(prog, 'uFlipX'),
    uFlipY: gl.getUniformLocation(prog, 'uFlipY'),
    uCut: gl.getUniformLocation(prog, 'uCut'),
    uGamma: gl.getUniformLocation(prog, 'uGamma'),
    uBlackPoint: gl.getUniformLocation(prog, 'uBlackPoint'),
    uWhitePoint: gl.getUniformLocation(prog, 'uWhitePoint'),
    uThreshold: gl.getUniformLocation(prog, 'uThreshold'),
    uMinW: gl.getUniformLocation(prog, 'uMinW'),
    uMaxW: gl.getUniformLocation(prog, 'uMaxW'),
    uFade: gl.getUniformLocation(prog, 'uFade'),
    uBg: gl.getUniformLocation(prog, 'uBg'),
    uFill: gl.getUniformLocation(prog, 'uFill'),
    uBgOpacity: gl.getUniformLocation(prog, 'uBgOpacity'),
    uFillOpacity: gl.getUniformLocation(prog, 'uFillOpacity'),
  };

  let destroyed = false;
  let visible = false;
  let rafId: number | null = null;
  let cssW = canvas.clientWidth || 1;
  let cssH = canvas.clientHeight || 1;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const createTexture = (): WebGLTexture | null => {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  };

  const uploadLayerSource = (
    layer: SlatRuntimeLayer,
    src: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
  ) => {
    if (destroyed || !layer.tex) return;
    const tw = Math.max(8, Math.round(layer.config.xSquares * 3));
    const th = Math.max(8, Math.round(layer.config.ySquares * 3));
    const averaged = averageToSmallCanvas(
      src,
      tw,
      th,
      layer.avgCanvas,
      layer.scratchA,
      layer.scratchB
    );
    if (!averaged) return;
    gl.bindTexture(gl.TEXTURE_2D, layer.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, averaged);
    layer.ready = true;
  };

  const layers: SlatRuntimeLayer[] = layerInputs.map((inp) => {
    const cfg = inp.config ?? {};
    const runtime: SlatRuntimeLayer = {
      type: inp.type,
      flipX: Boolean(inp.flipX),
      flipY: Boolean(inp.flipY),
      loop: inp.loop ?? true,
      cut: inp.cut ?? (inp.type === 'video' ? 0.01 : 0.035),
      fade: inp.fade ?? 0,
      config: {
        gamma: cfg.gamma ?? 1,
        blackPoint: cfg.blackPoint ?? 0,
        whitePoint: cfg.whitePoint ?? 255,
        threshold: cfg.threshold ?? 255,
        xSquares: cfg.xSquares ?? 100,
        ySquares: cfg.ySquares ?? 100,
        minSquareWidth: cfg.minSquareWidth ?? '-2%',
        maxSquareWidth: cfg.maxSquareWidth ?? '102%',
        x: cfg.x ?? 0,
        y: cfg.y ?? 0,
        width: cfg.width ?? '100%',
        height: cfg.height ?? '100%',
        bgOpacity: cfg.bgOpacity ?? 1,
        fillOpacity: cfg.fillOpacity ?? 1,
      },
      tex: createTexture(),
      ready: false,
      lastVideoTime: -1,
      avgCanvas: document.createElement('canvas'),
      scratchA: document.createElement('canvas'),
      scratchB: document.createElement('canvas'),
    };

    if (inp.type === 'canvas' && inp.el) {
      runtime.sourceEl = inp.el;
      uploadLayerSource(runtime, inp.el);
    } else if (inp.type === 'image' && inp.src) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        if (destroyed) return;
        runtime.sourceEl = img;
        uploadLayerSource(runtime, img);
        renderOnce();
      };
      img.src = inp.src;
    } else if (inp.type === 'video' && inp.src) {
      const entry = getSharedVideo(inp.src, runtime.loop);
      runtime.videoEntry = entry;
      const onFrameReady = () => {
        if (destroyed) return;
        if (entry.el.readyState >= 2) {
          uploadLayerSource(runtime, entry.el);
          runtime.lastVideoTime = entry.el.currentTime;
          renderOnce();
        }
      };
      entry.el.addEventListener('loadeddata', onFrameReady, { once: true });
      if (entry.el.readyState >= 2) {
        onFrameReady();
      }
      // 8s timeout stops waiting without rejecting late arrivals
      window.setTimeout(() => {
        if (!destroyed && !runtime.ready && entry.el.readyState >= 2) {
          onFrameReady();
        }
      }, 8000);
    }

    return runtime;
  });

  const syncSize = () => {
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(1, rect.width || canvas.clientWidth || 1);
    cssH = Math.max(1, rect.height || canvas.clientHeight || 1);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    gl.viewport(0, 0, pw, ph);
  };

  const renderOnce = () => {
    if (destroyed) return;
    if (canvas.width === 0 || canvas.height === 0) syncSize();

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform2f(uniforms.uCanvasSize, canvas.width, canvas.height);
    gl.uniform3f(uniforms.uBg, bgRgb[0], bgRgb[1], bgRgb[2]);
    gl.uniform3f(uniforms.uFill, fillRgb[0], fillRgb[1], fillRgb[2]);

    for (const layer of layers) {
      if (layer.type === 'video' && layer.videoEntry) {
        const v = layer.videoEntry.el;
        if (v.readyState >= 2 && (v.currentTime !== layer.lastVideoTime || !layer.ready)) {
          uploadLayerSource(layer, v);
          layer.lastVideoTime = v.currentTime;
        }
      }

      if (!layer.ready || !layer.tex) continue;

      const cfg = layer.config;
      const rxCss = parseUnit(cfg.x, cssW, cssW, 0);
      const ryCss = parseUnit(cfg.y, cssH, cssW, 0);
      const rwCss = parseUnit(cfg.width, cssW, cssW, cssW);
      const rhCss = parseUnit(cfg.height, cssH, cssW, cssH);

      const xPx = rxCss * dpr;
      const wPx = rwCss * dpr;
      const hPx = rhCss * dpr;
      const byPx = canvas.height - (ryCss * dpr + hPx);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, layer.tex);
      gl.uniform1i(uniforms.uTex, 0);
      gl.uniform4f(uniforms.uRect, xPx, byPx, wPx, hPx);
      gl.uniform2f(uniforms.uGrid, cfg.xSquares, cfg.ySquares);
      gl.uniform2f(
        uniforms.uTexSize,
        layer.avgCanvas.width || cfg.xSquares * 3,
        layer.avgCanvas.height || cfg.ySquares * 3
      );
      gl.uniform1f(uniforms.uFlipX, layer.flipX ? 1 : 0);
      gl.uniform1f(uniforms.uFlipY, layer.flipY ? 1 : 0);
      gl.uniform1f(uniforms.uCut, layer.cut);
      gl.uniform1f(uniforms.uGamma, cfg.gamma);
      gl.uniform1f(uniforms.uBlackPoint, cfg.blackPoint);
      gl.uniform1f(uniforms.uWhitePoint, cfg.whitePoint);
      gl.uniform1f(uniforms.uThreshold, cfg.threshold);
      gl.uniform1f(uniforms.uMinW, parsePctNumber(cfg.minSquareWidth, -0.02));
      gl.uniform1f(uniforms.uMaxW, parsePctNumber(cfg.maxSquareWidth, 1.02));
      gl.uniform1f(uniforms.uFade, layer.fade);
      gl.uniform1f(uniforms.uBgOpacity, cfg.bgOpacity);
      gl.uniform1f(uniforms.uFillOpacity, cfg.fillOpacity);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  };

  const loop = () => {
    if (destroyed || !visible) {
      rafId = null;
      return;
    }
    renderOnce();
    rafId = window.requestAnimationFrame(loop);
  };

  const setVisible = (next: boolean) => {
    if (next === visible) return;
    visible = next;
    for (const layer of layers) {
      if (layer.videoEntry) {
        if (visible) retainVideo(layer.videoEntry);
        else releaseVideo(layer.videoEntry);
      }
    }
    if (visible && rafId === null) {
      rafId = window.requestAnimationFrame(loop);
    }
  };

  const ro = new ResizeObserver(() => {
    if (destroyed) return;
    syncSize();
    renderOnce();
  });
  ro.observe(canvas);
  syncSize();

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.target === canvas) {
          setVisible(e.isIntersecting);
        }
      }
    },
    { rootMargin: '20% 0px 20% 0px' }
  );
  io.observe(canvas);

  return {
    layers,
    renderOnce,
    destroy: () => {
      destroyed = true;
      setVisible(false);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      for (const layer of layers) {
        if (layer.tex) gl.deleteTexture(layer.tex);
      }
      if (buf) gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

// =========================================================================
// Procedural Arabic Wordmark Canvas ("سفاري") with Seeded LCG Vertical Drips
// Matches the exact visual signature of the SAVARRA vertical-slat wordmark
// =========================================================================
export function createArabicWordmarkCanvas(text = 'سفاري', cols = 240): HTMLCanvasElement {
  const W = 2400;
  const H = 440;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  // Render raw Arabic glyph into scratch canvas to measure tight bounding box
  const scratch = document.createElement('canvas');
  scratch.width = 2400;
  scratch.height = 540;
  const sctx = scratch.getContext('2d')!;
  sctx.fillStyle = '#000000';
  sctx.fillRect(0, 0, scratch.width, scratch.height);
  sctx.fillStyle = '#ffffff';
  sctx.direction = 'rtl';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.font = '800 330px "Changa", "Cairo", sans-serif';
  sctx.fillText(text, scratch.width / 2, scratch.height / 2);

  // Measure tight non-black bounds
  const imgData = sctx.getImageData(0, 0, scratch.width, scratch.height).data;
  let minX = scratch.width;
  let maxX = 0;
  let minY = scratch.height;
  let maxY = 0;

  for (let y = 0; y < scratch.height; y += 2) {
    for (let x = 0; x < scratch.width; x += 2) {
      const idx = (y * scratch.width + x) * 4;
      if (imgData[idx] > 40) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const glyphW = Math.max(10, maxX - minX + 1);
  const glyphH = Math.max(10, maxY - minY + 1);

  // Target box leaves generous top (66px) and bottom (96px) room for iconic drips
  const targetTop = 66;
  const targetH = 266;
  // Wide bold stretch mirroring Syncopate's 98% horizontal & 1.08 vertical presence
  const targetW = Math.min(W * 0.9, Math.max(W * 0.62, glyphW * 1.48));
  const targetLeft = (W - targetW) / 2;

  // Blit stretched crisp Arabic wordmark onto working buffer
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = W;
  maskCanvas.height = H;
  const mctx = maskCanvas.getContext('2d')!;
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, W, H);
  mctx.drawImage(
    scratch,
    minX,
    minY,
    glyphW,
    glyphH,
    targetLeft,
    targetTop,
    targetW,
    targetH
  );

  const maskData = mctx.getImageData(0, 0, W, H).data;
  const rand = makeSeededRandom(7);
  const colW = W / cols;

  for (let c = 0; c < cols; c++) {
    const x0 = Math.floor(c * colW);
    const x1 = Math.max(x0 + 1, Math.floor((c + 1) * colW));
    const sampleX = Math.min(W - 1, Math.floor((x0 + x1) * 0.5));

    const brightness = 0.7 + rand() * 0.2; // 0.7..0.9
    const dripTopRand = rand();
    const dripBotRand = rand();
    const grayVal = Math.round(brightness * 255);
    const colColor = `rgb(${grayVal},${grayVal},${grayVal})`;

    let topMost = -1;
    let botMost = -1;

    // Copy vertical spans of glyph in this column with column brightness
    for (let y = 0; y < H; y++) {
      const idx = (y * W + sampleX) * 4;
      if (maskData[idx] > 80) {
        if (topMost === -1) topMost = y;
        botMost = y;
      }
    }

    if (topMost !== -1 && botMost !== -1) {
      // Paint letter pixels inside this column preserving internal counters/holes
      ctx.fillStyle = colColor;
      let runStart = -1;
      for (let y = topMost; y <= botMost + 1; y++) {
        const inside = y <= botMost && maskData[(y * W + sampleX) * 4] > 80;
        if (inside && runStart === -1) {
          runStart = y;
        } else if (!inside && runStart !== -1) {
          ctx.fillRect(x0, runStart, Math.ceil(colW), y - runStart);
          runStart = -1;
        }
      }

      // Vertical drips above top-most (up to 60px * rand^2) and below bottom-most (up to 90px * rand^2)
      const dripW = Math.max(1.5, colW * 0.34);
      const dripX = x0 + (colW - dripW) * 0.5;
      const topLen = Math.round(60 * dripTopRand * dripTopRand);
      const botLen = Math.round(90 * dripBotRand * dripBotRand);

      if (topLen > 2) {
        ctx.fillRect(dripX, Math.max(0, topMost - topLen), dripW, topLen);
      }
      if (botLen > 2) {
        ctx.fillRect(dripX, botMost, dripW, Math.min(H - botMost, botLen));
      }
    }
  }

  return out;
}

// =========================================================================
// Procedural Wavy Slat Band Strip Texture (600x200, seed 11)
// =========================================================================
export function createBandStripCanvas(reverse = false): HTMLCanvasElement {
  const W = 600;
  const H = 200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRandom(11);

  for (let i = 0; i < W; i++) {
    const lift = 0.5 + 0.3 * Math.sin((i / W) * 2.2 * Math.PI + 1.3) + rand() * 0.12;
    const mid = Math.max(0.1, Math.min(0.88, 0.6 - lift * 0.4));

    const grad = reverse
      ? ctx.createLinearGradient(0, H, 0, 0)
      : ctx.createLinearGradient(0, 0, 0, H);

    grad.addColorStop(0, 'rgb(4,4,4)');
    grad.addColorStop(mid, 'rgb(60,60,60)');
    grad.addColorStop(1, 'rgb(255,255,255)');
    ctx.fillStyle = grad;
    ctx.fillRect(i, 0, 1, H);
  }

  return canvas;
}
