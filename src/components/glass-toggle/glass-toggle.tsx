import { forwardRef, useEffect, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties } from "react";
import { GlassSurface } from "../glass-surface";
import { splitGlassProps } from "../../glass/glass-params";
import { GLASS_GROOVE, SLIDER_FILL } from "../../glass/styles";
import { TRACK_REST_TINT, TRACK_SLIDE_MS, TRACK_SPRING, trackMetrics } from "../../glass/track";
import type { GlassParams } from "../../glass/types";

export interface GlassToggleProps
  extends Omit<ComponentPropsWithoutRef<"button">, "onChange">,
    Omit<GlassParams, "magnify" | "radius"> {
  /** Controlled on/off state. */
  checked?: boolean;
  /** Uncontrolled initial state. Default false. */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Control height in px (the bar matches a GlassSlider's). Default 36. */
  size?: number;
  /** Track fill color when on. Default a soft white, in line with the glass UI. */
  accent?: string;
  /** Magnify the bar underneath the thumb while it slides. Default true. */
  magnify?: boolean;
  /** Magnification strength (0..1). Default 0.5. */
  magnifyAmount?: number;
}

const SETTLE_MS = 60; // buffer past the spring so the grow/magnify fully settles before reverting

/**
 * A glass switch that mirrors {@link GlassSlider}: the same thin hollow bar, and
 * a tablet {@link GlassSurface} thumb that rests as a bar-height bead flush at the
 * left edge (off) or right edge (on) and, only while toggling, **grows out of the
 * bar + magnifies it** — the slider's pop, binary. Edge-to-edge (no inner padding).
 * Native `role="switch"` button (click + Space/Enter + ARIA).
 */
export const GlassToggle = forwardRef<HTMLButtonElement, GlassToggleProps>(function GlassToggle(
  props,
  ref
) {
  const {
    checked,
    defaultChecked = false,
    onCheckedChange,
    size = 36,
    accent = "rgba(255,255,255,0.38)",
    magnify = true,
    magnifyAmount = 0.5,
    style,
    onClick,
    ...glassAndAttrs
  } = props;

  const { glass, rest } = splitGlassProps(glassAndAttrs);

  const isControlled = checked !== undefined;
  const [internal, setInternal] = useState(defaultChecked);
  const on = isControlled ? checked : internal;

  // Grow + magnify happen only while sliding (the slider's drag, binary).
  const [sliding, setSliding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Slider thumb mechanics (shared via trackMetrics), edge-to-edge — no inner padding.
  const thumbHt = size;
  const thumbW = Math.round(size * 1.4);
  const { trackThickness, restScale, capsuleRadius } = trackMetrics(thumbHt);
  // Center-scale leaves the bead inset; this offset pushes the resting bead onto
  // the edge so off/on stay distinct without padding the control out wider.
  const offset = (thumbW * (1 - restScale)) / 2;

  const tx = sliding ? 0 : on ? offset : -offset;
  const scale = sliding ? 1 : restScale;
  // White-ish at rest so the bead masks the bar; the carried glassy tint while
  // sliding so the magnified bar shows through (both shared with the slider).
  const thumbTint = sliding ? glass.tint : TRACK_REST_TINT;
  const thumbMagnify = magnify && sliding ? magnifyAmount : 0;
  const spring = `${TRACK_SLIDE_MS}ms ${TRACK_SPRING}`;

  const thumbStyle: CSSProperties = {
    position: "absolute",
    top: "50%",
    left: 0,
    width: thumbW,
    height: thumbHt,
    borderRadius: capsuleRadius,
    transform: `translateY(-50%) translateX(${tx}px) scale(${scale})`,
    transition: `transform ${spring}, background-color ${TRACK_SLIDE_MS}ms ease`,
    pointerEvents: "none",
  };

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(e) => {
        const next = !on;
        if (!isControlled) setInternal(next);
        onCheckedChange?.(next);
        setSliding(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setSliding(false), TRACK_SLIDE_MS + SETTLE_MS);
        onClick?.(e);
      }}
      style={{
        position: "relative",
        flexShrink: 0,
        width: thumbW,
        height: size,
        padding: 0,
        border: "none",
        background: "transparent",
        cursor: "pointer",
        isolation: "isolate",
        ...style,
      }}
    >
      {/* Thin hollow bar (centered, full width) with a soft fill when on. */}
      <div
        style={{
          ...GLASS_GROOVE,
          position: "absolute",
          left: 0,
          right: 0,
          top: "50%",
          transform: "translateY(-50%)",
          height: trackThickness,
          borderRadius: trackThickness / 2,
        }}
      >
        <div style={{ ...SLIDER_FILL, width: on ? thumbW : 0, background: accent, transition: `width ${spring}` }} />
      </div>

      {/* Tablet glass thumb — bead at the edge; grows out of the bar + magnifies while sliding. */}
      <GlassSurface
        aria-hidden
        {...glass}
        radius={capsuleRadius}
        tint={thumbTint}
        magnify={thumbMagnify}
        style={thumbStyle}
      />
    </button>
  );
});
