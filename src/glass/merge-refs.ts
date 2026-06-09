import type { Ref } from "react";

/**
 * Merge several refs into one callback ref. GlassSurface uses this so a single
 * DOM node is fed to BOTH its internal measuring ref (from {@link useGlass},
 * which the ResizeObserver reads) and the consumer-forwarded ref — neither is
 * dropped. Handles function refs and object refs; ignores nullish ones.
 */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): (node: T | null) => void {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}
