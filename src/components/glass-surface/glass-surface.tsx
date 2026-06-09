import { forwardRef, useMemo, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { useGlass } from "../../glass/use-glass";
import { splitGlassProps } from "../../glass/glass-params";
import { mergeRefs } from "../../glass/merge-refs";
import type { GlassParams } from "../../glass/types";

export interface GlassSurfaceProps extends ComponentPropsWithoutRef<"div">, GlassParams {
  children?: ReactNode;
}

/**
 * The core liquid-glass primitive every other glass component composes. Renders a
 * positioned div whose `backdrop-filter` refracts the page behind it (via the
 * SVG filter from {@link useGlass}), plus an in-DOM `<defs>` carrying that filter.
 * Children render on top (crisp). Inline styles only — no CSS file — so the
 * library keeps `sideEffects: false`. Consumer `style` is merged last.
 */
export const GlassSurface = forwardRef<HTMLDivElement, GlassSurfaceProps>(function GlassSurface(
  props,
  forwardedRef
) {
  // Keep glass params out of the DOM spread; everything else is real div props.
  const { glass, rest } = splitGlassProps(props);
  const { children, style, ...domProps } = rest;

  const { ref, surfaceStyle, filterMarkup } = useGlass(glass);
  // Feed the node to both the internal measuring ref and the forwarded ref.
  const setRefs = useMemo(() => mergeRefs(ref, forwardedRef), [ref, forwardedRef]);

  return (
    <div ref={setRefs} style={{ position: "relative", ...surfaceStyle, ...style }} {...domProps}>
      {filterMarkup ? (
        <svg
          aria-hidden
          width="0"
          height="0"
          style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
          dangerouslySetInnerHTML={{ __html: `<defs>${filterMarkup}</defs>` }}
        />
      ) : null}
      {children}
    </div>
  );
});
