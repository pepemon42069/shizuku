/**
 * Builds the SVG `<filter>` markup for the liquid-glass effect. The returned
 * string is injected (via the hook) into an in-DOM `<defs>` and referenced by
 * `backdrop-filter: url(#id)`.
 *
 * Pipeline: blur the backdrop -> displace it by the generated map -> saturate ->
 * mask + blend the specular highlight on top. With chromatic aberration on, the
 * single displacement pass becomes three (R/G/B displaced at slightly different
 * scales, recombined) to produce color fringing at the lens edges.
 *
 * All inputs are numbers or canvas-generated data-URIs — no user strings reach
 * the markup, so the hook's dangerouslySetInnerHTML carries no injection risk.
 */
export interface LiquidGlassFilterOptions {
  filterId: string;
  width: number;
  height: number;
  dispUrl: string;
  specUrl: string;
  /** Base displacement scale = maxDisp * intensity (keeps magnitude tied to the Snell profile). */
  scale: number;
  /** 0 = single pass; >0 splits R/G/B for chromatic aberration. */
  chroma: number;
  blur: number;
  saturation: number;
  specularOpacity: number;
}

const KEEP_R = "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0";
const KEEP_G = "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0";
const KEEP_B = "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0";

function displaceStage(scale: number, chroma: number): string {
  const dm = (s: number, result: string) =>
    `<feDisplacementMap in="blurred" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="${result}"/>`;

  if (chroma <= 0) {
    return dm(scale, "displaced");
  }

  // Per-channel displacement at diverging scales, recombined by additive
  // compositing -> chromatic aberration.
  const add = (a: string, b: string, result: string) =>
    `<feComposite in="${a}" in2="${b}" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="${result}"/>`;
  return [
    dm(scale * (1 + chroma), "dR"),
    `<feColorMatrix in="dR" type="matrix" values="${KEEP_R}" result="cR"/>`,
    dm(scale, "dG"),
    `<feColorMatrix in="dG" type="matrix" values="${KEEP_G}" result="cG"/>`,
    dm(scale * (1 - chroma), "dB"),
    `<feColorMatrix in="dB" type="matrix" values="${KEEP_B}" result="cB"/>`,
    add("cR", "cG", "cRG"),
    add("cRG", "cB", "displaced"),
  ].join("");
}

export function buildLiquidGlassFilter(o: LiquidGlassFilterOptions): string {
  const { filterId, width, height, dispUrl, specUrl, scale, chroma, blur, saturation, specularOpacity } = o;
  const image = (href: string, result: string) =>
    `<feImage href="${href}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="none" result="${result}"/>`;

  return [
    `<filter id="${filterId}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">`,
    `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="blurred"/>`,
    image(dispUrl, "map"),
    displaceStage(scale, chroma),
    `<feColorMatrix in="displaced" type="saturate" values="${saturation}" result="saturated"/>`,
    image(specUrl, "spec"),
    // Tint the lit edge with the saturated backdrop, then lay a faded white
    // specular highlight over the displaced result.
    `<feComposite in="saturated" in2="spec" operator="in" result="specTint"/>`,
    `<feComponentTransfer in="spec" result="specFade"><feFuncA type="linear" slope="${specularOpacity}"/></feComponentTransfer>`,
    `<feBlend in="specTint" in2="displaced" mode="normal" result="withTint"/>`,
    `<feBlend in="specFade" in2="withTint" mode="normal"/>`,
    `</filter>`,
  ].join("");
}
