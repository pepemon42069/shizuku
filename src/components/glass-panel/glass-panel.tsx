import { forwardRef } from "react";
import { GlassSurface, type GlassSurfaceProps } from "../glass-surface";

export interface GlassPanelProps extends GlassSurfaceProps {
  /** Drop-shadow depth. Default 1. */
  elevation?: 0 | 1 | 2 | 3;
}

// Per-elevation lift shadow. Index 0 is a transparent no-op so the adaptive rim
// (added by useGlass) still composes cleanly without an invalid "none" entry.
const DROP_SHADOWS = [
  "0 0 0 0 rgba(0,0,0,0)",
  "0 4px 16px rgba(0,0,0,0.16)",
  "0 8px 28px rgba(0,0,0,0.22)",
  "0 16px 48px rgba(0,0,0,0.28)",
] as const;

/**
 * The thinnest composition of {@link GlassSurface} — a card/container with
 * sensible default radius, padding, and elevation. Passes its elevation as
 * `dropShadow` so the surface's adaptive (light/dark) rim is preserved.
 */
export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(function GlassPanel(
  { elevation = 1, radius = 20, style, children, ...rest },
  ref
) {
  return (
    <GlassSurface
      ref={ref}
      radius={radius}
      dropShadow={DROP_SHADOWS[elevation]}
      style={{ padding: "1.25rem", ...style }}
      {...rest}
    >
      {children}
    </GlassSurface>
  );
});
