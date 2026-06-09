import type { GlassParams } from "./types";

/**
 * Defaults for the non-theme {@link GlassParams} fields — the single source of
 * truth consumed by {@link useGlass}. `tint`, `border` and `dropShadow` are
 * resolved from the active {@link GlassTheme} (light/dark) instead, so they
 * adapt to `prefers-color-scheme`.
 */
export const GLASS_DEFAULTS = {
  intensity: 1.2,
  magnify: 0,
  radius: 20,
  bezelWidth: 10,
  glassThickness: 75,
  ior: 1.55,
  shape: "squircle",
  chromaticAberration: 0.12,
  specularOpacity: 0.65,
  specularAngle: 45,
  saturation: 1.4,
  blur: 0.5,
} satisfies Required<Omit<GlassParams, "tint" | "border" | "dropShadow" | "colorScheme">>;

/** Scheme-dependent surface tokens, resolved at runtime by {@link useGlass}. */
export interface GlassTheme {
  /** Translucent fill so the surface reads over the backdrop. */
  tint: string;
  /** Inset edge highlight (the lit rim / glass thickness). */
  rim: string;
  /** Outer drop shadow that lifts the surface off the backdrop. */
  drop: string;
  /** Hairline edge border. */
  border: string;
}

export const GLASS_LIGHT_THEME: GlassTheme = {
  tint: "rgba(255,255,255,0.1)",
  rim: "inset 0 0 20px -5px rgba(255,255,255,0.75)",
  drop: "0 8px 32px rgba(0,0,0,0.22)",
  border: "1px solid rgba(255,255,255,0.18)",
};

export const GLASS_DARK_THEME: GlassTheme = {
  tint: "rgba(255,255,255,0.08)",
  rim: "inset 0 0 20px -5px rgba(255,255,255,0.5)",
  drop: "0 8px 32px rgba(0,0,0,0.35)",
  border: "1px solid rgba(255,255,255,0.12)",
};

/** Back-compat exports (light-theme values). */
export const GLASS_RIM_SHADOW = GLASS_LIGHT_THEME.rim;
export const GLASS_DROP_SHADOW = GLASS_LIGHT_THEME.drop;
