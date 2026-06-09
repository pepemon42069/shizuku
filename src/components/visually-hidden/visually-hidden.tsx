import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties } from "react";

const hiddenStyle: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export type VisuallyHiddenProps = ComponentPropsWithoutRef<"span">;

/**
 * Visually hides content while keeping it available to assistive technology.
 *
 * Headless: ships only the accessibility behavior plus the minimal inline
 * structural style required to clip the element. Consumers control everything
 * else and may override styling via the `style` prop.
 */
export const VisuallyHidden = forwardRef<HTMLSpanElement, VisuallyHiddenProps>(
  function VisuallyHidden({ style, ...props }, ref) {
    return <span ref={ref} style={{ ...hiddenStyle, ...style }} {...props} />;
  }
);
