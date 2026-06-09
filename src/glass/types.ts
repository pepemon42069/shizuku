/** Cross-section profile of the glass surface used to shape the refraction. */
export type GlassShape = "squircle" | "circle" | "concave" | "lip";

/**
 * Shared tuning knobs for the liquid-glass effect. Every glass component accepts
 * these (all optional — sensible defaults live in {@link useGlass}). Magnitudes
 * are derived from physical parameters (glassThickness, ior) via Snell's law, so
 * `intensity` is a pure visual multiplier on top of the computed refraction.
 */
export interface GlassParams {
  /** Multiplier on the computed displacement magnitude. Default 1.2. */
  intensity?: number;
  /** Radial magnification of the backdrop within the lens (0 = none, ~0.5 ≈ 2× zoom). Default 0. */
  magnify?: number;
  /** Corner radius in px; also the lens radius for the displacement map. Default 20. */
  radius?: number;
  /** Width of the curved bezel zone in px (clamped to `radius`). Default 10. */
  bezelWidth?: number;
  /** Physical glass depth feeding the refraction profile. Default 75. */
  glassThickness?: number;
  /** Index of refraction (Snell's law eta = 1/ior). Default 1.55. */
  ior?: number;
  /** Surface cross-section. Default "squircle". */
  shape?: GlassShape;
  /** Chromatic aberration amount (0 = off, single pass). Default 0.12. */
  chromaticAberration?: number;
  /** Specular highlight opacity (0..1). Default 0.65. */
  specularOpacity?: number;
  /** Specular light angle in degrees. Default 45. */
  specularAngle?: number;
  /** feColorMatrix saturate multiplier applied to the refracted backdrop. Default 1.4. */
  saturation?: number;
  /** Backdrop blur in px (also the fallback blur when refraction is unsupported). Default 0.5. */
  blur?: number;
  /** Tint overlay color (any CSS color). Defaults to the active theme's tint. */
  tint?: string;
  /** Hairline edge border. Defaults to the active theme's border; pass "none" to remove. */
  border?: string;
  /** Outer lift shadow. Defaults to the active theme's drop shadow. */
  dropShadow?: string;
  /** Force a color scheme. "auto" (default) follows `prefers-color-scheme`. */
  colorScheme?: "light" | "dark" | "auto";
}
