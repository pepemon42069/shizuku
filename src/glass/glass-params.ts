import type { GlassParams } from "./types";

/**
 * The single canonical list of {@link GlassParams} keys. Components use it to
 * forward glass params to the inner GlassSurface without copy-pasting the field
 * list. `satisfies` guarantees every entry is a real GlassParams key; when a new
 * param is added to GlassParams, add it here too.
 */
export const GLASS_PARAM_KEYS = [
  "intensity",
  "magnify",
  "radius",
  "bezelWidth",
  "glassThickness",
  "ior",
  "shape",
  "chromaticAberration",
  "specularOpacity",
  "specularAngle",
  "saturation",
  "blur",
  "tint",
  "border",
  "dropShadow",
  "colorScheme",
] as const satisfies readonly (keyof GlassParams)[];

/**
 * Split a props object into its GlassParams and the remaining (non-glass) props,
 * so glass keys never leak into a DOM element's spread.
 */
export function splitGlassProps<T extends Partial<GlassParams>>(
  props: T
): { glass: GlassParams; rest: Omit<T, keyof GlassParams> } {
  const glass: Record<string, unknown> = {};
  const rest: Record<string, unknown> = { ...props };
  for (const key of GLASS_PARAM_KEYS) {
    if (key in rest) {
      if (rest[key] !== undefined) glass[key] = rest[key];
      delete rest[key];
    }
  }
  return { glass: glass as GlassParams, rest: rest as Omit<T, keyof GlassParams> };
}
