// Public API. Every component the library exposes is re-exported from here;
// this file is the entry point Vite bundles for both ESM and CJS output.

// Accessibility primitive
export { VisuallyHidden } from "./components/visually-hidden";
export type { VisuallyHiddenProps } from "./components/visually-hidden";

// Liquid-glass components
export { GlassSurface } from "./components/glass-surface";
export type { GlassSurfaceProps } from "./components/glass-surface";
export { GlassPanel } from "./components/glass-panel";
export type { GlassPanelProps } from "./components/glass-panel";
export { GlassButton } from "./components/glass-button";
export type { GlassButtonProps } from "./components/glass-button";
export { GlassSlider } from "./components/glass-slider";
export type { GlassSliderProps } from "./components/glass-slider";
export { GlassToggle } from "./components/glass-toggle";
export type { GlassToggleProps } from "./components/glass-toggle";

// Glass engine (for power users building custom glass components)
export { useGlass } from "./glass/use-glass";
export type { UseGlassResult } from "./glass/use-glass";
export { GLASS_DEFAULTS, GLASS_RIM_SHADOW, GLASS_DROP_SHADOW, GLASS_LIGHT_THEME, GLASS_DARK_THEME } from "./glass/defaults";
export type { GlassTheme } from "./glass/defaults";
export type { GlassParams, GlassShape } from "./glass/types";
