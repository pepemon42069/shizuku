import type { CSSProperties } from "react";

/** Decorative glass chrome layered behind a control's content (e.g. button lens). */
export const DECORATIVE_CHROME: CSSProperties = {
  position: "absolute",
  inset: 0,
  zIndex: -1,
  pointerEvents: "none",
};

/** Bare button reset; `borderRadius` is applied per-instance at the call site. */
export const BARE_BUTTON: CSSProperties = {
  position: "relative",
  border: "none",
  background: "transparent",
  padding: "0.65em 1.25em",
  font: "inherit",
  color: "inherit",
  cursor: "pointer",
  isolation: "isolate",
};

/** Hollow-bar groove colours shared by the slider track and toggle track (dark
 *  base + white rim). Position/size/borderRadius are applied per-instance. */
export const GLASS_GROOVE: CSSProperties = {
  background: "rgba(0,0,0,0.28)",
  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.22)",
  overflow: "hidden",
};

/** Filled portion of the slider track (`width` added per value). Kept close to
 *  the glass tint so it doesn't read as a hard white block. */
export const SLIDER_FILL: CSSProperties = {
  position: "absolute",
  inset: 0,
  right: "auto",
  background: "rgba(255,255,255,0.38)",
};

/** Visually hidden native range input on top of the slider (`height` added). */
export const SLIDER_INPUT: CSSProperties = {
  position: "absolute",
  left: 0,
  right: 0,
  width: "100%",
  margin: 0,
  opacity: 0,
  cursor: "pointer",
};
