/**
 * Geometry + timing shared by {@link GlassSlider} and {@link GlassToggle}: a thin
 * hollow bar with a tablet thumb that, at rest, collapses to exactly the bar's
 * height and, while interacting, grows out of the bar and magnifies it. Keeping
 * these in one place is what makes the toggle reliably "mirror" the slider.
 */

/** Grow / shrink (and slide) duration for the thumb transition, in ms. */
export const TRACK_SLIDE_MS = 220;

/** Spring easing (slight overshoot) for the thumb transition. */
export const TRACK_SPRING = "cubic-bezier(0.34, 1.4, 0.64, 1)";

/** White-ish tint the thumb wears at rest so it masks the bar (glassy while interacting). */
export const TRACK_REST_TINT = "rgba(255,255,255,0.85)";

const TRACK_MIN_THICKNESS = 10; // px floor so the bar never reads as a hairline
const TRACK_THICKNESS_RATIO = 0.3; // bar thickness as a fraction of the thumb height
const TRACK_THICKNESS_PAD = 2; // px nudge so the bar reads as a defined groove

/**
 * Derive the shared bar/thumb geometry from a thumb height: the thin bar's
 * thickness, the rest scale that collapses the thumb to exactly the bar height,
 * and the capsule (pill) corner radius.
 */
export function trackMetrics(thumbHeight: number) {
  const trackThickness = Math.max(
    TRACK_MIN_THICKNESS,
    Math.round(thumbHeight * TRACK_THICKNESS_RATIO) + TRACK_THICKNESS_PAD
  );
  return {
    trackThickness,
    restScale: Math.min(1, trackThickness / thumbHeight),
    capsuleRadius: thumbHeight / 2,
  };
}
