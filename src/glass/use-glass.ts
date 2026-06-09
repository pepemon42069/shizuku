import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  SURFACE_FNS,
  calculateRefractionProfile,
  generateDisplacementMap,
  generateSpecularMap,
  profileMaxDisp,
} from "./refraction";
import { buildLiquidGlassFilter } from "./svg-filter";
import { GLASS_DARK_THEME, GLASS_DEFAULTS, GLASS_LIGHT_THEME } from "./defaults";
import type { GlassParams } from "./types";

export interface UseGlassResult {
  /** Attach to the glass surface element so it can be measured. */
  ref: React.RefObject<HTMLDivElement | null>;
  /** Full inline style for the surface (radius, tint, rim, backdrop-filter). */
  surfaceStyle: CSSProperties;
  /** `<filter>` markup to inject into an in-DOM `<defs>` ("" when not refracting). */
  filterMarkup: string;
  /** True when real SVG refraction is active (Chromium, not reduced-motion, maps ready). */
  isSupported: boolean;
}

/**
 * Owns the full liquid-glass integration: stable filter id, size measurement,
 * rAF-debounced map regeneration (on shape/size/param change only — never on
 * position), Chromium feature detection, and reduced-motion handling.
 *
 * SSR-safe: the server render and the first client paint emit the plain-blur
 * fallback with NO `url(#...)`; refraction is added only after client effects run
 * and the maps exist, so hydration always matches.
 */
export function useGlass(params: GlassParams): UseGlassResult {
  const p = { ...GLASS_DEFAULTS, ...stripUndefined(params) };
  const bezelWidth = Math.min(p.bezelWidth, p.radius);

  const rawId = useId();
  const baseId = useMemo(() => `glass-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`, [rawId]);

  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [supported, setSupported] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [dark, setDark] = useState(false);
  const [maps, setMaps] = useState({ disp: "", spec: "", scale: 0, version: 0 });

  // Feature-detect SVG-in-backdrop-filter (Chromium-only today) + reduced motion.
  // The synchronous setState here is intentional and SSR-safe: server + first
  // client render MUST emit the no-url() fallback so hydration matches, then we
  // promote to refraction once mounted on the client.
  useEffect(() => {
    const ok =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      (CSS.supports("backdrop-filter", "url(#x)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#x)"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client feature detection
    setSupported(ok);

    if (typeof matchMedia === "undefined") return;
    const motionMq = matchMedia("(prefers-reduced-motion: reduce)");
    const darkMq = matchMedia("(prefers-color-scheme: dark)");
    setReduceMotion(motionMq.matches);
    setDark(darkMq.matches);
    const onMotion = () => setReduceMotion(motionMq.matches);
    const onDark = () => setDark(darkMq.matches);
    motionMq.addEventListener("change", onMotion);
    darkMq.addEventListener("change", onDark);
    return () => {
      motionMq.removeEventListener("change", onMotion);
      darkMq.removeEventListener("change", onDark);
    };
  }, []);

  // Measure the surface box (full border box, what the backdrop-filter covers).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Regenerate the displacement + specular maps. Debounced to a frame so a burst
  // of resizes/param changes collapses to one regeneration.
  useEffect(() => {
    if (!supported || reduceMotion || size.w < 1 || size.h < 1) return;
    const raf = requestAnimationFrame(() => {
      const heightFn = SURFACE_FNS[p.shape];
      const profile = calculateRefractionProfile(p.glassThickness, bezelWidth, heightFn, p.ior);
      const magR = Math.min(size.w, size.h) / 2;
      const maxDisp = profileMaxDisp(profile) + p.magnify * magR;
      const disp = generateDisplacementMap(size.w, size.h, p.radius, bezelWidth, profile, maxDisp, p.magnify);
      const spec = generateSpecularMap(size.w, size.h, p.radius, bezelWidth, (p.specularAngle * Math.PI) / 180);
      setMaps((m) => ({ disp, spec, scale: maxDisp * p.intensity, version: m.version + 1 }));
    });
    return () => cancelAnimationFrame(raf);
    // Position is intentionally NOT a dependency — moving a surface only shifts
    // the filter region and must not trigger regeneration.
  }, [
    supported,
    reduceMotion,
    size.w,
    size.h,
    p.shape,
    p.glassThickness,
    bezelWidth,
    p.ior,
    p.radius,
    p.intensity,
    p.magnify,
    p.specularAngle,
  ]);

  const useRefraction = supported && !reduceMotion && maps.disp !== "";
  // Fresh id per regeneration doubles as a Safari filter-cache bust; harmless in Chromium.
  const filterId = `${baseId}-${maps.version}`;

  const filterMarkup = useMemo(
    () =>
      useRefraction
        ? buildLiquidGlassFilter({
            filterId,
            width: size.w,
            height: size.h,
            dispUrl: maps.disp,
            specUrl: maps.spec,
            scale: maps.scale,
            chroma: p.chromaticAberration,
            blur: p.blur,
            saturation: p.saturation,
            specularOpacity: p.specularOpacity,
          })
        : "",
    [
      useRefraction,
      filterId,
      size.w,
      size.h,
      maps.disp,
      maps.spec,
      maps.scale,
      p.chromaticAberration,
      p.blur,
      p.saturation,
      p.specularOpacity,
    ]
  );

  const surfaceStyle = useMemo<CSSProperties>(() => {
    // Adaptive theme: `colorScheme` forces light/dark; "auto" follows the OS.
    // Consumer-provided tint/border/dropShadow always win over the scheme default.
    const scheme = p.colorScheme ?? "auto";
    const isDark = scheme === "dark" ? true : scheme === "light" ? false : dark;
    const theme = isDark ? GLASS_DARK_THEME : GLASS_LIGHT_THEME;
    const base: CSSProperties = {
      borderRadius: p.radius,
      backgroundColor: p.tint ?? theme.tint,
      border: p.border ?? theme.border,
      boxShadow: `${p.dropShadow ?? theme.drop}, ${theme.rim}`,
      isolation: "isolate",
    };
    if (useRefraction) {
      base.backdropFilter = `url(#${filterId})`;
      base.WebkitBackdropFilter = `url(#${filterId})`;
    } else {
      const fallbackBlur = Math.max(p.blur, 8);
      base.backdropFilter = `blur(${fallbackBlur}px) saturate(${p.saturation})`;
      base.WebkitBackdropFilter = `blur(${fallbackBlur}px) saturate(${p.saturation})`;
    }
    return base;
  }, [p.radius, p.tint, p.border, p.dropShadow, p.colorScheme, p.blur, p.saturation, useRefraction, filterId, dark]);

  return { ref, surfaceStyle, filterMarkup, isSupported: useRefraction };
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key in obj) {
    if (obj[key] !== undefined) out[key] = obj[key];
  }
  return out;
}
