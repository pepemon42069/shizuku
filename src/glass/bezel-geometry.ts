/**
 * Shared rounded-rect bezel geometry used by both the displacement and specular
 * pixel passes. The bezel is a rounded-rectangle ring: along the straight edges
 * one corner-local axis collapses to 0 (a flat-edge lens), and the four corners
 * are quarter-circles of radius `r`. Setting `r = min(w,h)/2` yields a capsule.
 */

/** Corner-local coordinates of a pixel relative to the nearest rounded corner. */
export function bezelCornerCoords(
  px: number,
  py: number,
  w: number,
  h: number,
  r: number,
  wB: number,
  hB: number
): { x: number; y: number } {
  const x = px < r ? px - r : px >= w - r ? px - r - wB : 0;
  const y = py < r ? py - r : py >= h - r ? py - r - hB : 0;
  return { x, y };
}

export interface BezelSample {
  /** Distance from the corner center. */
  dist: number;
  /** x / dist (radial cosine). */
  cos: number;
  /** +y / dist (radial sine). The specular pass negates this locally for light. */
  sin: number;
  /** r - dist: how far inside the outer edge (drives the profile index). */
  fromSide: number;
  /** Edge opacity falloff, 1 inside `rSq` ramping to 0 at the outer `r1Sq`. */
  op: number;
}

/**
 * Sample the bezel ring at corner-local (x, y). Returns null when the pixel is
 * outside the ring (`dSq` beyond [rBSq, r1Sq]), exactly at the center, or where
 * the edge falloff has already reached 0 — i.e. the pixel contributes nothing.
 * `inner = √rSq` and `outer = √r1Sq` are passed in (hoisted by the caller).
 */
export function bezelSample(
  x: number,
  y: number,
  r: number,
  rSq: number,
  r1Sq: number,
  rBSq: number,
  inner: number,
  outer: number
): BezelSample | null {
  const dSq = x * x + y * y;
  if (dSq > r1Sq || dSq < rBSq) return null;
  const dist = Math.sqrt(dSq);
  if (dist <= 0) return null;
  const op = dSq < rSq ? 1 : 1 - (dist - inner) / (outer - inner);
  if (op <= 0) return null;
  return { dist, cos: x / dist, sin: y / dist, fromSide: r - dist, op };
}
