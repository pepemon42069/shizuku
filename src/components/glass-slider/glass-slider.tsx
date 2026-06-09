import {
  forwardRef,
  useState,
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from "react";
import { GlassSurface } from "../glass-surface";
import { splitGlassProps } from "../../glass/glass-params";
import { useMagnifyOnInteraction } from "../../glass/use-magnify-on-interaction";
import { GLASS_GROOVE, SLIDER_FILL, SLIDER_INPUT } from "../../glass/styles";
import { TRACK_REST_TINT, TRACK_SLIDE_MS, TRACK_SPRING, trackMetrics } from "../../glass/track";
import type { GlassParams } from "../../glass/types";

export interface GlassSliderProps
  extends Omit<ComponentPropsWithoutRef<"div">, "onChange" | "defaultValue">,
    Omit<GlassParams, "magnify" | "radius"> {
  /** Controlled value. */
  value?: number;
  /** Uncontrolled initial value. Default 50. */
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (value: number) => void;
  /** Thumb width in px. Default 64. */
  thumbWidth?: number;
  /** Thumb height in px. Default 36. */
  thumbHeight?: number;
  /** Back-compat: square thumb diameter. If set, overrides width = height = thumbSize. */
  thumbSize?: number;
  /** Enable backdrop magnification while dragging the thumb. Default true. */
  magnify?: boolean;
  /** Magnification strength while dragging (0..1). Default 0.5. */
  magnifyAmount?: number;
  "aria-label"?: string;
}

/**
 * A range slider: a tablet (horizontal pill) {@link GlassSurface} thumb riding a
 * thin hollow bar (dark base + white rim + soft fill up to the thumb — the same
 * colours as {@link GlassToggle}). At rest it's a calm glass bead; while you drag
 * it, the thumb **pops** and magnifies the bar underneath — both only during the
 * drag. A visually hidden `<input type="range">` provides keyboard/ARIA; dragging
 * never regenerates the map mid-move (only the drag start/stop transition does).
 */
export const GlassSlider = forwardRef<HTMLDivElement, GlassSliderProps>(function GlassSlider(
  props,
  ref
) {
  const {
    value,
    defaultValue = 50,
    min = 0,
    max = 100,
    step = 1,
    onValueChange,
    thumbWidth = 64,
    thumbHeight = 36,
    thumbSize,
    magnify = true,
    magnifyAmount = 0.5,
    style,
    "aria-label": ariaLabel,
    ...glassAndAttrs
  } = props;

  // thumbSize (square) wins for back-compat; otherwise a width×height pill.
  const thumbW = thumbSize ?? thumbWidth;
  const thumbHt = thumbSize ?? thumbHeight;
  // Thin bar + collapse-to-bar-height rest scale, shared with GlassToggle.
  const { trackThickness, restScale, capsuleRadius } = trackMetrics(thumbHt);

  const { glass, rest } = splitGlassProps(glassAndAttrs);
  const mag = useMagnifyOnInteraction({ enabled: magnify, amount: magnifyAmount, trigger: "drag" });
  // White-ish at rest so the handle masks the bar (not fully solid); the carried
  // glassy tint while dragging so the magnified bar shows through.
  const thumbTint = mag.active ? glass.tint : TRACK_REST_TINT;

  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue);
  const current = isControlled ? value : internal;
  const pct = max > min ? (current - min) / (max - min) : 0;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (!isControlled) setInternal(v);
    onValueChange?.(v);
  };

  const thumbStyle: CSSProperties = {
    position: "absolute",
    top: "50%",
    left: `calc(${pct} * (100% - ${thumbW}px))`,
    width: thumbW,
    height: thumbHt,
    borderRadius: capsuleRadius,
    transform: `translateY(-50%) scale(${mag.active ? 1 : restScale})`,
    transition: `transform ${TRACK_SLIDE_MS}ms ${TRACK_SPRING}, background-color ${TRACK_SLIDE_MS}ms ease`,
    pointerEvents: "none",
  };

  return (
    <div
      ref={ref}
      style={{ position: "relative", width: "100%", height: thumbHt, ...style }}
      {...rest}
      onPointerDown={() => mag.begin()}
    >
      {/* Thin hollow bar (centered) with a soft fill up to the thumb. */}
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
        <div style={{ ...SLIDER_FILL, width: `calc(${pct} * (100% - ${thumbW}px) + ${thumbW / 2}px)` }} />
      </div>

      {/* Overhanging tablet glass thumb — pops out + magnifies the bar while dragging. */}
      <GlassSurface aria-hidden {...glass} radius={capsuleRadius} tint={thumbTint} magnify={mag.magnify} style={thumbStyle} />

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        onChange={handleChange}
        aria-label={ariaLabel}
        style={{ ...SLIDER_INPUT, height: thumbHt }}
      />
    </div>
  );
});
