# shizuku

Headless React primitives — plus an Apple-style **liquid glass** effect with real
per-pixel refraction.

## Install

```bash
pnpm add shizuku
# react / react-dom are peer dependencies (React 18 or 19)
```

## Liquid glass

Glass components refract the page behind them using an SVG `feDisplacementMap`
driven by a runtime-generated displacement map, applied via `backdrop-filter`.

```tsx
import { GlassPanel, GlassButton, GlassSlider } from "shizuku";

function Demo() {
  return (
    <GlassPanel elevation={2}>
      <h3>Settings</h3>
      <GlassButton onClick={save}>Save</GlassButton>
      <GlassSlider defaultValue={40} aria-label="Volume" onValueChange={setVol} />
    </GlassPanel>
  );
}
```

The effect is only visible **over busy content** (photos, gradients, text) — there
must be edges for the lens to bend. Place glass over real page content, not a flat
color.

### Components

| Component | Element | Notes |
|---|---|---|
| `GlassSurface` | `div` | The core primitive. Everything composes it. Children render crisp on top; the page behind refracts. |
| `GlassPanel` | `div` | Card/container with `elevation` (0–3). |
| `GlassButton` | `button` | Lens sits *behind* the label, so the native focus ring & semantics are preserved. |
| `GlassSlider` | `div` | A real `<input type="range">` for a11y/keyboard; the thumb is a tablet lens that rests in the bar and grows + magnifies while dragging (the map regenerates only on drag start/stop, never per-move). |
| `GlassToggle` | `button` | `role="switch"`; mirrors the slider — a tablet lens that rests as an edge bead and grows + magnifies while toggling. |

### Tuning (`GlassParams`)

All glass components accept these (sensible defaults shown):

`intensity` (1.2) · `magnify` (0) · `radius` (20) · `bezelWidth` (10) ·
`glassThickness` (75) · `ior` (1.55) · `shape` (`"squircle" | "circle" | "concave" | "lip"`) ·
`chromaticAberration` (0.12, set `0` to disable) · `specularOpacity` (0.65) ·
`specularAngle` (45) · `saturation` (1.4) · `blur` (0.5) · `tint` · `border` ·
`dropShadow` · `colorScheme` (`"auto" | "light" | "dark"`, follows `prefers-color-scheme`).

For custom glass components, the `useGlass` hook is exported.

### Browser support

Real refraction relies on SVG filters inside `backdrop-filter`, which today is
**Chromium-only** (Chrome, Edge, Brave, Opera, Arc) — this is intentional and the
project's current scope. Other engines (Safari, Firefox) automatically fall back
to a plain frosted `backdrop-filter: blur()` + tint — still glass-like, just no
lensing. Detection is feature-probe based (no UA sniffing) and SSR-safe: the
server render and first client paint emit the fallback, then refraction is added
on the client, so hydration always matches.

### Performance

Each glass surface is a `backdrop-filter` pass; cost scales with surface **area**.
Chromatic aberration runs **three** displacement passes, so it's on by default for
fidelity but is the main cost — budget roughly **1–2 large** glass surfaces per
view (small ones like buttons/slider thumbs are cheap). Set `chromaticAberration={0}`
on large panels if you need more of them. Moving a surface (e.g. a slider thumb)
only shifts the filter region and does **not** regenerate the map.

### Next.js / RSC

The package is published with a top-of-bundle `"use client"` directive, so the
components work in React Server Component apps (Next.js App Router) out of the box.

## Other components

```tsx
import { VisuallyHidden } from "shizuku";
// Hides content visually while keeping it for assistive technology.
```

## Development

Vite library mode with a live dev playground.

```bash
pnpm install
pnpm dev          # playground at http://localhost:5173 (open in Chromium to see refraction)
pnpm build        # emit dist/ (ESM + CJS + .d.ts)
pnpm typecheck
pnpm lint
node scripts/check-refraction.ts   # validate the displacement-map math
```

### Project layout

```
src/glass/                 effect engine: refraction math, SVG filter, useGlass hook
src/components/<name>/      one folder per component (+ index.ts re-export)
dev/                        Vite dev playground (not published)
```

Only `dist/` is published (see the `files` field in `package.json`).

## Credits

The dev playground's backdrop photo — ["Flowering Tree"](https://www.pexels.com/photo/flowering-tree-2187298/)
by Evgeny Tchebotarev, via [Pexels](https://www.pexels.com/) — is free to use under
the [Pexels License](https://www.pexels.com/license/) (no attribution required;
credited here with thanks). It lives in `public/` and is **not** part of the
published package.

## License

[MIT](./LICENSE) © pepemon42069
