import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { GlassSurface } from "../glass-surface";
import { splitGlassProps } from "../../glass/glass-params";
import { useMagnifyOnInteraction } from "../../glass/use-magnify-on-interaction";
import { BARE_BUTTON, DECORATIVE_CHROME } from "../../glass/styles";
import type { GlassParams } from "../../glass/types";

export interface GlassButtonProps
  extends ComponentPropsWithoutRef<"button">,
    Omit<GlassParams, "magnify"> {
  /** Enable backdrop magnification on interaction. Default true. */
  magnify?: boolean;
  /** Magnification strength (0..1). Default 0.5. */
  magnifyAmount?: number;
  /** What triggers the magnification: "press" (default) or "hover". */
  magnifyTrigger?: "press" | "hover";
}

/**
 * A button whose chrome is a {@link GlassSurface} lens behind the label (so the
 * native focus ring/semantics survive). The resting look follows whatever glass
 * params you pass. It has idiomatic button feedback (a subtle hover lift and a
 * press squish), and the configured trigger (press by default, or hover) also
 * blooms the lens with a backdrop magnification.
 */
export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  props,
  ref
) {
  const {
    children,
    radius = 12,
    magnify = true,
    magnifyAmount = 0.5,
    magnifyTrigger = "press",
    style,
    onPointerEnter,
    onPointerLeave,
    onPointerDown,
    onPointerUp,
    ...glassAndAttrs
  } = props;

  // Separate the glass params (forwarded to the lens) from real button attrs.
  const { glass, rest } = splitGlassProps(glassAndAttrs);
  const mag = useMagnifyOnInteraction({
    enabled: magnify,
    amount: magnifyAmount,
    trigger: magnifyTrigger,
  });
  const h = mag.handlers;

  return (
    <button
      ref={ref}
      onPointerEnter={(e) => {
        h.onPointerEnter();
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        h.onPointerLeave();
        onPointerLeave?.(e);
      }}
      onPointerDown={(e) => {
        h.onPointerDown();
        onPointerDown?.(e);
      }}
      onPointerUp={(e) => {
        h.onPointerUp();
        onPointerUp?.(e);
      }}
      style={{
        ...BARE_BUTTON,
        borderRadius: radius,
        // Idiomatic button feedback (independent of the glass magnify): a subtle
        // lift on hover and a squish on press, so it reads as clickable.
        transform: mag.pressed ? "scale(0.96)" : mag.hovered ? "scale(1.02)" : "scale(1)",
        transition: "transform 120ms ease",
        ...style,
      }}
      {...rest}
    >
      <GlassSurface aria-hidden {...glass} radius={radius} magnify={mag.magnify} style={DECORATIVE_CHROME} />
      <span style={{ position: "relative", zIndex: 1 }}>{children}</span>
    </button>
  );
});
