"use client";

import { useEffect, useRef } from "react";

/**
 * Giant display type (and, on the home page, a ring with a turning arc) drawn
 * in WebGL and pushed around by the pointer like liquid, with a colour split on
 * the moving edges. Real text for screen readers lives in the DOM; this is decoration.
 */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const SIM = `
precision highp float;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uMouse;
uniform vec2 uVel;
uniform float uRadius;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 c = texture2D(uPrev, vUv).rg - 0.5;
  vec2 n = (texture2D(uPrev, vUv + vec2(uTexel.x, 0.0)).rg +
            texture2D(uPrev, vUv - vec2(uTexel.x, 0.0)).rg +
            texture2D(uPrev, vUv + vec2(0.0, uTexel.y)).rg +
            texture2D(uPrev, vUv - vec2(0.0, uTexel.y)).rg) * 0.25 - 0.5;
  vec2 v = mix(c, n, 0.4);
  // Shrink toward zero by a fixed step too, so 8-bit rounding can't freeze a leftover wave.
  v = sign(v) * max(abs(v) * 0.955 - 0.003, 0.0);
  vec2 d = vUv - uMouse;
  d.x *= uAspect;
  v += uVel * exp(-dot(d, d) / (uRadius * uRadius));
  v = clamp(v, -0.49, 0.49);
  gl_FragColor = vec4(v + 0.5, 0.5, 1.0);
}`;

const SHOW = `
precision highp float;
uniform sampler2D uText;
uniform sampler2D uTrail;
uniform vec3 uColor;
uniform vec3 uRingColor;
uniform float uStrength;
uniform vec2 uRes;
uniform float uRings;
uniform vec2 uCenter;
uniform float uR1;
uniform float uR2;
uniform float uW;
uniform float uAngle;
varying vec2 vUv;

const float TAU = 6.2831853;

float band(float d, float r, float w) {
  return 1.0 - smoothstep(w * 0.5 - 0.75, w * 0.5 + 0.75, abs(d - r));
}

// Premultiplied colour of the scene at uv: type over rings.
vec4 scene(vec2 uv) {
  float t = texture2D(uText, uv).a;
  vec4 col = vec4(uColor * t, t);
  if (uRings > 0.5) {
    vec2 p = uv * uRes - uCenter;
    float d = length(p);
    float ring = band(d, uR1, uW);
    float ang = mod(atan(p.y, p.x) - uAngle, TAU);
    float span = 4.25;
    float edge = 0.9 / max(uR2, 1.0);
    float arcMask = smoothstep(0.0, edge, ang) * (1.0 - smoothstep(span - edge, span, ang));
    float arc = band(d, uR2, uW) * arcMask;
    float r = max(ring, arc);
    col = col + vec4(uRingColor * r, r) * (1.0 - col.a);
  }
  return col;
}

void main() {
  vec2 t = texture2D(uTrail, vUv).rg - 0.5;
  vec2 disp = t * uStrength;
  vec2 uv = vUv - disp;
  vec2 ch = disp * 0.07;
  vec4 a = scene(uv + ch);
  vec4 b = scene(uv);
  vec4 c = scene(uv - ch);
  float alpha = max(max(a.a, b.a), c.a);
  gl_FragColor = vec4(a.r, b.g, c.b, alpha);
}`;

type Fit = number | { wide: number; tall: number };

type Props = {
  /** One string per line. */
  lines: string[];
  fontFamily: string;
  color: string;
  className?: string;
  align?: "center" | "left";
  /** Let a single line break word by word when the box is taller than wide. */
  wrap?: boolean;
  /** How far letters may be stretched taller than their natural shape. */
  maxStretch?: number;
  /** Fraction of the box height the type may use. */
  typeHeight?: Fit;
  /** Offset of the type from the box's top, as a fraction of its height. */
  typeTop?: Fit;
  /** Draw the home page ring and turning arc under the type. */
  rings?: boolean;
  ringColor?: string;
  /** Sweep the effect across once when it first appears. */
  intro?: boolean;
  weight?: number;
};

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function pick(v: Fit, wide: boolean) {
  return typeof v === "number" ? v : wide ? v.wide : v.tall;
}

/** Draw the lines as large as they fit in the rect, stretched vertically up to maxStretch. */
function paintText(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  canvasW: number,
  canvasH: number,
  lines: string[],
  opts: { family: string; weight: number; maxStretch: number; align: "center" | "left"; wrap: boolean },
) {
  ctx.clearRect(0, 0, canvasW, canvasH);
  const { family, weight, maxStretch, align } = opts;
  const options =
    opts.wrap && lines.length === 1 && rect.w / rect.h < 1.15 && lines[0].includes(" ")
      ? [lines[0].split(" "), lines]
      : [lines];

  let best: { ls: string[]; size: number; stretch: number } | null = null;
  ctx.font = `${weight} 100px ${family}`;
  const cap = ctx.measureText("H").actualBoundingBoxAscent || 72;
  for (const ls of options) {
    const widest = Math.max(...ls.map((l) => ctx.measureText(l).width));
    let size = (rect.w * 0.995) / (widest / 100);
    const rowH = rect.h / ls.length;
    let capPx = (cap / 100) * size;
    let stretch = Math.min(maxStretch, (rowH * 0.94) / capPx);
    if (stretch < 1) {
      size *= stretch;
      capPx = (cap / 100) * size;
      stretch = 1;
    }
    if (!best || size * stretch > best.size * best.stretch * 1.05) best = { ls, size, stretch };
  }
  if (!best) return;

  const { ls, size, stretch } = best;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = "#fff";
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  const capPx = (ctx.measureText("H").actualBoundingBoxAscent || size * 0.72) * stretch;
  const rowH = rect.h / ls.length;
  ls.forEach((line, i) => {
    const baseline = rect.y + rowH * i + (rowH + capPx) / 2;
    ctx.save();
    ctx.translate(align === "center" ? rect.x + rect.w / 2 : rect.x, baseline);
    ctx.scale(1, stretch);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
}

export function LiquidType({
  lines,
  fontFamily,
  color,
  className,
  align = "center",
  wrap = false,
  maxStretch = 2.2,
  typeHeight = 1,
  typeTop = 0,
  rings = false,
  ringColor = "#121212",
  intro = false,
  weight = 800,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const key = lines.join("\n");
  const th0 = JSON.stringify(typeHeight);
  const tt0 = JSON.stringify(typeTop);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ls = key.split("\n");
    const typeH = JSON.parse(th0) as Fit;
    const typeT = JSON.parse(tt0) as Fit;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    box.appendChild(canvas);

    const textCanvas = document.createElement("canvas");
    const tctx = textCanvas.getContext("2d")!;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });

    let raf = 0;
    let disposed = false;
    let W = 0;
    let H = 0;

    const paint = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(box.clientWidth * dpr));
      H = Math.max(1, Math.round(box.clientHeight * dpr));
      textCanvas.width = W;
      textCanvas.height = H;
      const wide = W / H > 1;
      paintText(tctx, { x: 0, y: pick(typeT, wide) * H, w: W, h: pick(typeH, wide) * H }, W, H, ls, {
        family: fontFamily,
        weight,
        maxStretch,
        align,
        wrap,
      });
    };

    // No WebGL: show the flat type, tinted. (The rings need WebGL; the page still reads without them.)
    if (!gl) {
      const flat = canvas.getContext("2d")!;
      const draw = () => {
        paint();
        canvas.width = W;
        canvas.height = H;
        flat.drawImage(textCanvas, 0, 0);
        flat.globalCompositeOperation = "source-in";
        flat.fillStyle = color;
        flat.fillRect(0, 0, W, H);
        flat.globalCompositeOperation = "source-over";
      };
      document.fonts.load(`${weight} 100px ${fontFamily}`).then(() => !disposed && draw());
      const ro = new ResizeObserver(() => draw());
      ro.observe(box);
      return () => {
        disposed = true;
        ro.disconnect();
        canvas.remove();
      };
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = (frag: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      return p;
    };
    const sim = program(SIM);
    const show = program(SHOW);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const params = () => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const makeTex = (w: number, h: number, data: ArrayBufferView | null) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      params();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return t;
    };

    const textTex = gl.createTexture()!;
    let trail: { tex: WebGLTexture; fb: WebGLFramebuffer }[] = [];
    let tw = 1;
    let th = 1;

    const resize = () => {
      paint();
      canvas.width = W;
      canvas.height = H;
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      params();
      tw = Math.max(2, Math.round(W / 10));
      th = Math.max(2, Math.round(H / 10));
      const neutral = new Uint8Array(tw * th * 4).fill(128);
      trail.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fb);
      });
      trail = [0, 1].map(() => {
        const tex = makeTex(tw, th, neutral);
        const fb = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fb };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    // Pointer in the box's 0..1 space, y up to match the shader.
    const pointer = { x: -1, y: -1, px: -1, py: -1, seen: false };
    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      pointer.x = (e.clientX - r.left) / r.width;
      pointer.y = 1 - (e.clientY - r.top) / r.height;
      if (!pointer.seen) {
        pointer.px = pointer.x;
        pointer.py = pointer.y;
        pointer.seen = true;
      }
    };
    if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });

    const rgb = hexToRgb(color);
    const ringRgb = hexToRgb(ringColor);
    const uni = new Map<string, WebGLUniformLocation | null>();
    const u = (p: WebGLProgram, n: string) => {
      const k = (p === sim ? "s:" : "d:") + n;
      if (!uni.has(k)) uni.set(k, gl.getUniformLocation(p, n));
      return uni.get(k)!;
    };
    let cur = 0;
    let introStart = intro && !reduce ? -1 : Infinity;
    let visible = true;
    const start = performance.now();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && trail.length) raf = requestAnimationFrame(frame);
    });
    io.observe(box);

    function frame(now: number) {
      raf = 0;
      if (disposed || !gl || trail.length < 2) return;
      if (introStart < 0) introStart = now;

      let vx = 0;
      let vy = 0;
      let mx = pointer.x;
      let my = pointer.y;
      const k = (now - introStart) / 1500;
      if (k >= 0 && k <= 1) {
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        mx = -0.15 + e * 1.3;
        my = 0.72 + Math.sin(k * Math.PI * 2) * 0.08;
        vx = 0.06;
        vy = Math.cos(k * Math.PI * 2) * 0.03;
      } else if (pointer.seen) {
        vx = Math.max(-0.3, Math.min(0.3, (pointer.x - pointer.px) * 6));
        vy = Math.max(-0.3, Math.min(0.3, (pointer.y - pointer.py) * 6));
        pointer.px = pointer.x;
        pointer.py = pointer.y;
      }

      const src = trail[cur];
      const dst = trail[1 - cur];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, tw, th);
      gl.useProgram(sim);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(u(sim, "uPrev"), 0);
      gl.uniform2f(u(sim, "uTexel"), 1 / tw, 1 / th);
      gl.uniform2f(u(sim, "uMouse"), mx, my);
      gl.uniform2f(u(sim, "uVel"), vx, vy);
      gl.uniform1f(u(sim, "uRadius"), 0.08);
      gl.uniform1f(u(sim, "uAspect"), W / H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cur = 1 - cur;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(show);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.uniform1i(u(show, "uText"), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, dst.tex);
      gl.uniform1i(u(show, "uTrail"), 1);
      gl.uniform3f(u(show, "uColor"), rgb[0], rgb[1], rgb[2]);
      gl.uniform3f(u(show, "uRingColor"), ringRgb[0], ringRgb[1], ringRgb[2]);
      gl.uniform1f(u(show, "uStrength"), 0.13);
      gl.uniform2f(u(show, "uRes"), W, H);
      gl.uniform1f(u(show, "uRings"), rings ? 1 : 0);
      if (rings) {
        // Proportions measured off the reference: low on wide screens, mid-page on tall ones.
        const wide = W / H > 1;
        const r1 = Math.min(0.47 * H, 0.43 * W);
        gl.uniform2f(u(show, "uCenter"), W / 2, wide ? 0.2 * H : 0.54 * H);
        gl.uniform1f(u(show, "uR1"), r1);
        gl.uniform1f(u(show, "uR2"), r1 * 0.46);
        gl.uniform1f(u(show, "uW"), r1 * 0.153);
        gl.uniform1f(u(show, "uAngle"), reduce ? 0.6 : -((now - start) / 1000) * 0.55);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (visible && !reduce) raf = requestAnimationFrame(frame);
    }

    const ro = new ResizeObserver(() => {
      resize();
      if (!raf) raf = requestAnimationFrame(frame);
    });
    document.fonts.load(`${weight} 100px ${fontFamily}`).then(() => {
      if (disposed) return;
      resize();
      ro.observe(box);
      raf = requestAnimationFrame(frame);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [key, fontFamily, color, ringColor, align, wrap, maxStretch, th0, tt0, rings, intro, weight]);

  // The className must make this box positioned (relative or absolute); the canvas fills it.
  return <div ref={boxRef} className={className} />;
}
