import { useState, type CSSProperties } from "react";
import {
  GlassButton,
  GlassPanel,
  GlassSlider,
  GlassSurface,
  GlassToggle,
  type GlassShape,
} from "../src";

interface Params {
  shape: GlassShape;
  intensity: number;
  radius: number;
  bezelWidth: number;
  glassThickness: number;
  ior: number;
  chromaticAberration: number;
  saturation: number;
  blur: number;
  specularOpacity: number;
  specularAngle: number;
  tintColor: string;
  tintAlpha: number;
  magnifyEnabled: boolean;
  magnifyAmount: number;
  magnifyTrigger: "press" | "hover";
  colorScheme: "auto" | "light" | "dark";
}

// Mirrors the engine GLASS_DEFAULTS (Apple-tuned), except radius — the hero demo
// cards use a larger 28px corner than the library's conservative 20px default.
const DEFAULTS: Params = {
  shape: "squircle",
  intensity: 1.2,
  radius: 28,
  bezelWidth: 10,
  glassThickness: 75,
  ior: 1.55,
  chromaticAberration: 0.12,
  saturation: 1.4,
  blur: 0.5,
  specularOpacity: 0.65,
  specularAngle: 45,
  tintColor: "#ffffff",
  tintAlpha: 0.1,
  magnifyEnabled: true,
  magnifyAmount: 0.5,
  magnifyTrigger: "press",
  colorScheme: "auto",
};

type NumericKey = Exclude<
  keyof Params,
  "shape" | "tintColor" | "magnifyEnabled" | "magnifyTrigger" | "colorScheme"
>;
interface Control {
  key: NumericKey;
  label: string;
  min: number;
  max: number;
  step: number;
}

const GROUPS: { title: string; controls: Control[] }[] = [
  {
    title: "Geometry",
    controls: [
      { key: "radius", label: "Radius", min: 0, max: 80, step: 1 },
      { key: "bezelWidth", label: "Bezel width", min: 2, max: 80, step: 1 },
    ],
  },
  {
    title: "Refraction",
    controls: [
      { key: "intensity", label: "Intensity", min: 0, max: 4, step: 0.05 },
      { key: "glassThickness", label: "Glass thickness", min: 0, max: 200, step: 1 },
      { key: "ior", label: "Index of refraction", min: 1, max: 3, step: 0.05 },
      { key: "chromaticAberration", label: "Chromatic aberration", min: 0, max: 1, step: 0.01 },
    ],
  },
  {
    title: "Light & tint",
    controls: [
      { key: "saturation", label: "Saturation", min: 0, max: 4, step: 0.1 },
      { key: "blur", label: "Blur", min: 0, max: 10, step: 0.1 },
      { key: "specularOpacity", label: "Specular opacity", min: 0, max: 1, step: 0.05 },
      { key: "specularAngle", label: "Specular angle", min: 0, max: 360, step: 1 },
      { key: "tintAlpha", label: "Tint opacity", min: 0, max: 1, step: 0.01 },
    ],
  },
];

const SHAPES: GlassShape[] = ["squircle", "circle", "concave", "lip"];

const PANEL_CSS = `
* { box-sizing: border-box; }
html, body, #root { height: 100%; margin: 0; }

.gw-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.22) transparent; }
.gw-scroll::-webkit-scrollbar { width: 10px; }
.gw-scroll::-webkit-scrollbar-track { background: transparent; margin: 8px 0; }
.gw-scroll::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
.gw-scroll::-webkit-scrollbar-corner { background: transparent; }
.gw-scroll::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.18);
  border-radius: 999px;
  border: 3px solid transparent;
  background-clip: padding-box;
}
.gw-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.34); background-clip: padding-box; }

.gw-range { -webkit-appearance: none; appearance: none; width: 100%; height: 4px; border-radius: 999px;
  background: rgba(255,255,255,0.16); outline: none; cursor: pointer; transition: background 120ms ease; }
.gw-range:hover { background: rgba(255,255,255,0.24); }
.gw-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 15px; height: 15px;
  border-radius: 50%; background: #fff; border: none; box-shadow: 0 1px 4px rgba(0,0,0,0.45);
  transition: transform 90ms ease; }
.gw-range::-webkit-slider-thumb:hover { transform: scale(1.18); }
.gw-range::-moz-range-thumb { width: 15px; height: 15px; border: none; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,0.45); cursor: pointer; }
.gw-range::-moz-range-track { height: 4px; border-radius: 999px; background: rgba(255,255,255,0.16); }

.gw-swatch { -webkit-appearance: none; appearance: none; width: 38px; height: 24px; padding: 0;
  border: 1px solid rgba(255,255,255,0.22); border-radius: 7px; background: none; cursor: pointer; }
.gw-swatch::-webkit-color-swatch-wrapper { padding: 0; }
.gw-swatch::-webkit-color-swatch { border: none; border-radius: 6px; }

.gw-select { width: 100%; padding: 8px 10px; border-radius: 9px; font: inherit; font-size: 13px; color: #fff;
  background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.16); cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease; }
.gw-select:hover { background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.24); }

.gw-reset { transition: background 120ms ease, transform 120ms ease; }
.gw-reset:hover { background: rgba(255,255,255,0.1); }
.gw-reset:active { transform: scale(0.97); }

.gw-range:focus-visible, .gw-select:focus-visible, .gw-swatch:focus-visible,
.gw-reset:focus-visible, .gw-check:focus-visible { outline: 2px solid #a06bff; outline-offset: 2px; }
`;

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function hexToRgba(hex: string, a: number): string {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// ── Shared control styles ────────────────────────────────────────────────────
const fieldCol: CSSProperties = { display: "flex", flexDirection: "column", gap: 8, fontSize: 13 };
const fieldRow: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  fontSize: 13,
};
const labelText: CSSProperties = { opacity: 0.92 };
const valuePill: CSSProperties = {
  opacity: 0.9,
  fontVariantNumeric: "tabular-nums",
  fontSize: 12,
  padding: "1px 7px",
  borderRadius: 6,
  background: "rgba(255,255,255,0.1)",
  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)",
};
const sectionStack: CSSProperties = { display: "flex", flexDirection: "column", gap: 16 };
const sectionTitle: CSSProperties = {
  margin: 0,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  opacity: 0.55,
};
const previewLabel: CSSProperties = {
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.09em",
  opacity: 0.9,
  margin: "0 0 12px",
};

function Range(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label style={fieldCol}>
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={labelText}>{props.label}</span>
        <span style={valuePill}>{fmt(props.value)}</span>
      </span>
      <input
        className="gw-range"
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function App() {
  const [p, setP] = useState<Params>(DEFAULTS);
  const [clicks, setClicks] = useState(0);
  const [demo, setDemo] = useState(40);
  const [on, setOn] = useState(true);

  const set = <K extends keyof Params>(key: K, value: Params[K]) =>
    setP((prev) => ({ ...prev, [key]: value }));

  const tint = hexToRgba(p.tintColor, p.tintAlpha);

  const surfaceParams = {
    shape: p.shape,
    intensity: p.intensity,
    radius: p.radius,
    bezelWidth: p.bezelWidth,
    glassThickness: p.glassThickness,
    ior: p.ior,
    chromaticAberration: p.chromaticAberration,
    saturation: p.saturation,
    blur: p.blur,
    specularOpacity: p.specularOpacity,
    specularAngle: p.specularAngle,
    tint,
    colorScheme: p.colorScheme,
  };

  // GlassSlider sizes its own thumb, so forward everything except radius.
  const { radius: _radius, ...sliderParams } = surfaceParams;
  void _radius;

  return (
    <div
      style={{
        height: "100%",
        overflow: "hidden",
        color: "#fff",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <style>{PANEL_CSS}</style>

      {/* Photo backdrop (public/background.jpg, served at / by Vite). */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundColor: "#0b1020",
          backgroundImage: "url('/background.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Scrim — darkens behind the preview column so glass + text read clearly.
          Sits between the photo and the content (still refracted by the cards). */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background:
            "radial-gradient(72% 82% at 64% 45%, rgba(0,0,0,0.5), rgba(0,0,0,0.16) 68%, transparent)",
        }}
      />

      <div style={{ position: "relative", zIndex: 1, display: "flex", height: "100%" }}>
        {/* ── Left: live settings (own scroll) ──────────────────────────── */}
        <aside
          className="gw-scroll"
          style={{
            width: 304,
            flexShrink: 0,
            height: "100%",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            background: "linear-gradient(180deg, rgba(12,14,30,0.74), rgba(8,10,20,0.74))",
            backdropFilter: "blur(18px) saturate(1.4)",
            WebkitBackdropFilter: "blur(18px) saturate(1.4)",
            borderRight: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          {/* Sticky header */}
          <div
            style={{
              position: "sticky",
              top: 0,
              padding: "24px 24px 16px",
              background: "linear-gradient(180deg, rgba(10,12,26,0.94), rgba(10,12,26,0))",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              zIndex: 1,
            }}
          >
            <h1 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 650, letterSpacing: "-0.01em" }}>
              shizuku
            </h1>
            <p style={{ margin: "6px 0 0", fontSize: 12, opacity: 0.6, lineHeight: 1.4 }}>
              Tweak the glass — the preview updates live.
            </p>
          </div>

          {/* Controls */}
          <div style={{ padding: "8px 24px 24px", display: "flex", flexDirection: "column", gap: 24 }}>
            {GROUPS.map((group, gi) => (
              <section key={group.title} style={sectionStack}>
                <h2 style={sectionTitle}>{group.title}</h2>

                {gi === 0 && (
                  <label style={fieldCol}>
                    <span style={labelText}>Shape</span>
                    <select
                      className="gw-select"
                      value={p.shape}
                      onChange={(e) => set("shape", e.target.value as GlassShape)}
                    >
                      {SHAPES.map((s) => (
                        <option key={s} value={s} style={{ color: "#000" }}>
                          {titleCase(s)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {group.controls.map((c) => (
                  <Range
                    key={c.key}
                    label={c.label}
                    value={p[c.key]}
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    onChange={(v) => set(c.key, v)}
                  />
                ))}

                {group.title === "Light & tint" && (
                  <label style={fieldRow}>
                    <span style={labelText}>Tint color</span>
                    <input
                      className="gw-swatch"
                      type="color"
                      value={p.tintColor}
                      onChange={(e) => set("tintColor", e.target.value)}
                    />
                  </label>
                )}
              </section>
            ))}

            <section style={sectionStack}>
              <h2 style={sectionTitle}>Interaction</h2>
              <label style={fieldRow}>
                <span style={labelText}>Magnify on interaction</span>
                <input
                  className="gw-check"
                  type="checkbox"
                  checked={p.magnifyEnabled}
                  onChange={(e) => set("magnifyEnabled", e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#a06bff" }}
                />
              </label>
              <Range
                label="Magnify amount"
                value={p.magnifyAmount}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => set("magnifyAmount", v)}
              />
              <label style={fieldCol}>
                <span style={labelText}>Button trigger</span>
                <select
                  className="gw-select"
                  value={p.magnifyTrigger}
                  onChange={(e) => set("magnifyTrigger", e.target.value as "press" | "hover")}
                >
                  <option value="press" style={{ color: "#000" }}>
                    Press / click
                  </option>
                  <option value="hover" style={{ color: "#000" }}>
                    Hover
                  </option>
                </select>
              </label>
            </section>

            <section style={sectionStack}>
              <h2 style={sectionTitle}>Theme</h2>
              <div role="radiogroup" aria-label="Color scheme" style={{ display: "flex", gap: 16 }}>
                {(["auto", "light", "dark"] as const).map((s) => (
                  <label
                    key={s}
                    style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, opacity: 0.92, cursor: "pointer" }}
                  >
                    <input
                      className="gw-check"
                      type="radio"
                      name="gw-scheme"
                      value={s}
                      checked={p.colorScheme === s}
                      onChange={() => set("colorScheme", s)}
                      style={{ accentColor: "#a06bff" }}
                    />
                    {titleCase(s)}
                  </label>
                ))}
              </div>
            </section>

            <button
              type="button"
              className="gw-reset"
              onClick={() => setP(DEFAULTS)}
              style={{
                marginTop: 8,
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.18)",
                background: "rgba(255,255,255,0.06)",
                color: "#fff",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Reset to defaults
            </button>
          </div>
        </aside>

        {/* ── Main: live preview (own scroll, centered when it fits) ─────── */}
        <main className="gw-scroll" style={{ flex: 1, height: "100%", overflowY: "auto" }}>
          <div
            style={{
              minHeight: "100%",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              gap: 32,
              alignItems: "center",
              justifyContent: "center",
              padding: "40px 32px",
              textShadow: "0 1px 4px rgba(0,0,0,0.55), 0 0 1px rgba(0,0,0,0.4)",
            }}
          >
            <section style={{ width: "100%", maxWidth: 480 }}>
              <p style={previewLabel}>GlassSurface · primitive</p>
              <GlassSurface
                {...surfaceParams}
                style={{
                  height: 180,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {/* 雫 (shizuku) — "droplet"; the water-drop the liquid-glass lens evokes,
                    and the project's namesake. */}
                <span
                  lang="ja"
                  style={{
                    fontFamily:
                      '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
                    fontSize: "3.2rem",
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
                >
                  雫
                </span>
                <span
                  style={{
                    fontSize: "0.66rem",
                    fontWeight: 500,
                    letterSpacing: "0.45em",
                    paddingLeft: "0.45em",
                    textTransform: "uppercase",
                    opacity: 0.68,
                  }}
                >
                  shizuku
                </span>
              </GlassSurface>
            </section>

            <section style={{ width: "100%", maxWidth: 480 }}>
              <p style={previewLabel}>GlassSlider · drag the thumb — a magnifying water-drop lens ({demo})</p>
              <GlassSlider
                {...sliderParams}
                value={demo}
                onValueChange={setDemo}
                magnify={p.magnifyEnabled}
                magnifyAmount={p.magnifyAmount}
                aria-label="Demo slider"
              />
            </section>

            <section style={{ width: "100%", maxWidth: 480, display: "flex", flexDirection: "column", gap: 16 }}>
              <p style={{ ...previewLabel, margin: 0 }}>GlassToggle · click to switch</p>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <GlassToggle
                  {...sliderParams}
                  checked={on}
                  onCheckedChange={setOn}
                  magnify={p.magnifyEnabled}
                  magnifyAmount={p.magnifyAmount}
                  aria-label="Demo toggle"
                />
                <span style={{ opacity: 0.9 }}>{on ? "On" : "Off"}</span>
              </div>
            </section>

            <section style={{ width: "100%", maxWidth: 480 }}>
              <p style={previewLabel}>GlassPanel · card</p>
              <GlassPanel
                {...surfaceParams}
                elevation={3}
                style={{ display: "flex", flexDirection: "column", gap: 8 }}
              >
                <strong style={{ fontSize: "1.05rem" }}>Liquid glass card</strong>
                <span style={{ lineHeight: 1.5 }}>
                  The photo behind refracts; this text stays crisp and selectable.
                </span>
              </GlassPanel>
            </section>

            <section style={{ width: "100%", maxWidth: 480, display: "flex", flexDirection: "column", gap: 16 }}>
              <p style={{ ...previewLabel, margin: 0 }}>
                GlassButton · {p.magnifyTrigger === "hover" ? "hover" : "press"} to bloom the lens
              </p>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <GlassButton
                  {...surfaceParams}
                  magnify={p.magnifyEnabled}
                  magnifyAmount={p.magnifyAmount}
                  magnifyTrigger={p.magnifyTrigger}
                  onClick={() => setClicks((c) => c + 1)}
                >
                  Tap me
                </GlassButton>
                <span style={{ opacity: 0.9 }}>clicked {clicks}×</span>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
