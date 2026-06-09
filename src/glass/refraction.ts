import { bezelCornerCoords, bezelSample } from "./bezel-geometry";
import type { GlassShape } from "./types";

/**
 * Liquid-glass refraction engine — pure math, ported from the technique in
 * archisvaze/liquid-glass. No React. No module-scope DOM: the only browser API
 * (canvas) is touched lazily inside `generate*Map`, which run exclusively from
 * client effects, so this module is safe to import anywhere (incl. SSR).
 *
 * Pipeline: a surface height function -> a Snell's-law refraction profile ->
 * a per-pixel displacement map (R = x push, G = y push, encoded around the
 * neutral value 128) plus a specular highlight map. Both are emitted as PNG
 * data-URIs consumed by an SVG <feImage>/<feDisplacementMap> filter.
 *
 * The full map is computed (no four-fold mirror): the `255 - v` mirror pivots on
 * 127.5 not 128, which biases by half an LSB and leaves a 1px centerline seam
 * exactly where the lens should be smoothest. A few-thousand-pixel loop run once
 * off the critical path is cheaper than that artifact.
 */

/** Normalized surface height functions, sampled over x in [0, 1]. */
export const SURFACE_FNS: Record<GlassShape, (x: number) => number> = {
  squircle: (x) => Math.pow(1 - Math.pow(1 - x, 4), 0.25),
  circle: (x) => Math.sqrt(1 - (1 - x) * (1 - x)),
  concave: (x) => 1 - Math.sqrt(1 - (1 - x) * (1 - x)),
  lip: (x) => {
    const convex = Math.pow(1 - Math.pow(1 - Math.min(x * 2, 1), 4), 0.25);
    const concave = 1 - Math.sqrt(1 - (1 - x) * (1 - x)) + 0.1;
    const t = 6 * x ** 5 - 15 * x ** 4 + 10 * x ** 3;
    return convex * (1 - t) + concave * t;
  },
};

/**
 * Compute the per-sample horizontal displacement (in px) a ray undergoes
 * crossing the bezel, via the surface normal + Snell's law refraction.
 */
export function calculateRefractionProfile(
  glassThickness: number,
  bezelWidth: number,
  heightFn: (x: number) => number,
  ior: number,
  samples = 128
): Float64Array {
  const eta = 1 / ior;
  function refract(nx: number, ny: number): [number, number] | null {
    const dot = ny;
    const k = 1 - eta * eta * (1 - dot * dot);
    if (k < 0) return null; // total internal reflection
    const sq = Math.sqrt(k);
    return [-(eta * dot + sq) * nx, eta - (eta * dot + sq) * ny];
  }
  const profile = new Float64Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = i / samples;
    const y = heightFn(x);
    const dx = x < 1 ? 0.0001 : -0.0001;
    const deriv = (heightFn(x + dx) - y) / dx;
    const mag = Math.sqrt(deriv * deriv + 1);
    const ref = refract(-deriv / mag, -1 / mag);
    if (!ref) {
      profile[i] = 0;
      continue;
    }
    profile[i] = ref[0] * ((y * bezelWidth + glassThickness) / ref[1]);
  }
  return profile;
}

/** Largest absolute displacement in the profile (never 0, to keep scale finite). */
export function profileMaxDisp(profile: Float64Array): number {
  let max = 0;
  for (let i = 0; i < profile.length; i++) {
    const a = Math.abs(profile[i]);
    if (a > max) max = a;
  }
  return max || 1;
}

/**
 * Pure pixel buffer for the displacement map (no DOM — unit-testable in Node).
 * Outside the lens and across the flat interior the value is neutral
 * (128, 128, 0, 255); only the rounded-rect bezel ring carries displacement,
 * normalized by `maxDisp` so the SVG filter can reconstruct px via
 * `scale = maxDisp * intensity`.
 */
export function computeDisplacementPixels(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  profile: Float64Array,
  maxDisp: number,
  magnify = 0
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 128;
    data[i + 1] = 128;
    data[i + 2] = 0;
    data[i + 3] = 255;
  }

  const r = radius;
  const rSq = r * r;
  const r1Sq = (r + 1) ** 2;
  const rBSq = Math.max(r - bezelWidth, 0) ** 2;
  const wB = w - r * 2;
  const hB = h - r * 2;
  const S = profile.length;
  const outer = Math.sqrt(r1Sq);
  const inner = Math.sqrt(rSq);

  // Magnification: a radial inward displacement from the element center
  // (sampling closer to center => zoom), tapered to 0 across the bezel so it
  // blends into the edge refraction instead of seaming at the boundary.
  const cx = w / 2;
  const cy = h / 2;
  const magR = Math.min(w, h) / 2;
  const magInner = Math.max(magR - bezelWidth, 0);
  const magTaper = magR - magInner || 1;

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      let dxPx = 0;
      let dyPx = 0;

      // Rounded-rect bezel refraction (corner-local coordinates).
      const { x, y } = bezelCornerCoords(px, py, w, h, r, wB, hB);
      const s = bezelSample(x, y, r, rSq, r1Sq, rBSq, inner, outer);
      if (s) {
        const bi = Math.min(((s.fromSide / bezelWidth) * S) | 0, S - 1);
        const disp = profile[bi] || 0;
        dxPx += -s.cos * disp * s.op;
        dyPx += -s.sin * disp * s.op;
      }

      // Radial magnification.
      if (magnify > 0) {
        const mx = px + 0.5 - cx;
        const my = py + 0.5 - cy;
        const mrho = Math.sqrt(mx * mx + my * my);
        if (mrho > 0 && mrho <= magR) {
          const f = mrho <= magInner ? magnify : magnify * (1 - (mrho - magInner) / magTaper);
          dxPx += -mx * f;
          dyPx += -my * f;
        }
      }

      if (dxPx === 0 && dyPx === 0) continue;
      const idx = (py * w + px) * 4;
      data[idx] = (128 + (dxPx / maxDisp) * 127 + 0.5) | 0;
      data[idx + 1] = (128 + (dyPx / maxDisp) * 127 + 0.5) | 0;
    }
  }
  return data;
}

/** Pure pixel buffer for the specular highlight map (no DOM — unit-testable). */
export function computeSpecularPixels(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  angleRad: number
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4); // zero-initialized (transparent)
  const r = radius;
  const rSq = r * r;
  const r1Sq = (r + 1) ** 2;
  const rBSq = Math.max(r - bezelWidth, 0) ** 2;
  const wB = w - r * 2;
  const hB = h - r * 2;
  const inner = Math.sqrt(rSq);
  const outer = Math.sqrt(r1Sq);
  const lx = Math.cos(angleRad);
  const ly = Math.sin(angleRad);

  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const { x, y } = bezelCornerCoords(px, py, w, h, r, wB, hB);
      const s = bezelSample(x, y, r, rSq, r1Sq, rBSq, inner, outer);
      if (!s) continue;
      // Specular flips the y-component locally for the light dot-product
      // (the shared helper returns +y/dist for the displacement pass).
      const sin = -y / s.dist;
      const dot = Math.abs(s.cos * lx + sin * ly);
      const edge = Math.sqrt(Math.max(0, 1 - (1 - s.fromSide) ** 2));
      const coeff = dot * edge;
      const col = (255 * coeff) | 0;
      const alpha = (col * coeff * s.op) | 0;
      const idx = (py * w + px) * 4;
      data[idx] = col;
      data[idx + 1] = col;
      data[idx + 2] = col;
      data[idx + 3] = alpha;
    }
  }
  return data;
}

function pixelsToDataUrl(pixels: Uint8ClampedArray, w: number, h: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(w, h);
  img.data.set(pixels);
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

/** Browser-only: displacement map as a PNG data-URI (calls canvas). */
export function generateDisplacementMap(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  profile: Float64Array,
  maxDisp: number,
  magnify = 0
): string {
  return pixelsToDataUrl(
    computeDisplacementPixels(w, h, radius, bezelWidth, profile, maxDisp, magnify),
    w,
    h
  );
}

/** Browser-only: specular highlight map as a PNG data-URI (calls canvas). */
export function generateSpecularMap(
  w: number,
  h: number,
  radius: number,
  bezelWidth: number,
  angleRad: number
): string {
  return pixelsToDataUrl(computeSpecularPixels(w, h, radius, bezelWidth, angleRad), w, h);
}
