// Pure-math validation for the displacement map. Run: node scripts/check-refraction.ts
// (Node 24 strips TS types natively.) Asserts the map is geometrically correct
// before any React/canvas is involved.
import {
  SURFACE_FNS,
  calculateRefractionProfile,
  profileMaxDisp,
  computeDisplacementPixels,
} from "../src/glass/refraction.ts";

const W = 200;
const H = 120;
const R = 40;
const BEZEL = 18;

const profile = calculateRefractionProfile(60, BEZEL, SURFACE_FNS.squircle, 1.5);
const maxDisp = profileMaxDisp(profile);
const px = computeDisplacementPixels(W, H, R, BEZEL, profile, maxDisp);

const at = (x: number, y: number) => {
  const i = (y * W + x) * 4;
  return { r: px[i], g: px[i + 1], b: px[i + 2], a: px[i + 3] };
};

let failures = 0;
const check = (name: string, cond: boolean, detail = "") => {
  console.log(`${cond ? "✓" : "✗"} ${name}${detail ? "  " + detail : ""}`);
  if (!cond) failures++;
};

// 1. maxDisp is finite and the profile actually refracts.
check("profile has nonzero displacement", maxDisp > 0.5, `maxDisp=${maxDisp.toFixed(2)}`);

// 2. Flat center is neutral (128,128,0,255).
const c = at(100, 60);
check("center pixel neutral", c.r === 128 && c.g === 128 && c.b === 0 && c.a === 255, JSON.stringify(c));

// 3. Horizontal symmetry: x=-30 (px 10) and x=+30 (px 190) on the centerline
//    must displace oppositely in R and identically (neutral) in G.
const left = at(10, 60);
const right = at(190, 60);
const lDev = left.r - 128;
const rDev = right.r - 128;
check("left bezel actually displaces", Math.abs(lDev) > 2, `R=${left.r}`);
check(
  "horizontal mirror is anti-symmetric in R",
  Math.abs(lDev + rDev) <= 1,
  `lDev=${lDev} rDev=${rDev}`
);
check("centerline rows stay neutral in G", left.g === 128 && right.g === 128, `gL=${left.g} gR=${right.g}`);

// 4. Vertical symmetry: top vs bottom bezel on the vertical centerline.
const top = at(100, 10);
const bottom = at(100, 110);
const tDev = top.g - 128;
const bDev = bottom.g - 128;
check("vertical mirror is anti-symmetric in G", Math.abs(tDev + bDev) <= 1, `tDev=${tDev} bDev=${bDev}`);

// 5. No centerline seam: the entire vertical center column (x=0) is neutral in R,
//    and the entire horizontal center row (y=0) is neutral in G — no 1px jump.
let seam = false;
for (let y = 0; y < H; y++) if (at(100, y).r !== 128) seam = true;
for (let x = 0; x < W; x++) if (at(x, 60).g !== 128) seam = true;
check("no centerline seam (center column/row neutral on their axis)", !seam);

// 6. All channel values are valid bytes (Uint8Clamped guarantees, but assert the
//    encoding never saturates to a hard 0/255 wall across the bezel — that would
//    mean scale is decoupled from maxDisp).
let maxR = 0;
for (let i = 0; i < px.length; i += 4) maxR = Math.max(maxR, Math.abs(px[i] - 128));
check("displacement encoded within byte range, not clipped", maxR > 5 && maxR <= 127, `maxRDev=${maxR}`);

// 7. Magnification: interior pixels (neutral without magnify) gain an inward
//    radial displacement so the lens zooms — left of center pushes +R, right -R,
//    top +G, bottom -G.
const magR = Math.min(W, H) / 2;
const maxDispMag = maxDisp + 0.5 * magR;
const pxMag = computeDisplacementPixels(W, H, R, BEZEL, profile, maxDispMag, 0.5);
const atM = (x: number, y: number) => {
  const i = (y * W + x) * 4;
  return { r: pxMag[i], g: pxMag[i + 1] };
};
check("magnify: left interior pushes inward (+R)", atM(60, 60).r > 135, `R=${atM(60, 60).r}`);
check("magnify: right interior pushes inward (-R)", atM(140, 60).r < 121, `R=${atM(140, 60).r}`);
check("magnify: top interior pushes inward (+G)", atM(100, 30).g > 135, `G=${atM(100, 30).g}`);
check("magnify: bottom interior pushes inward (-G)", atM(100, 90).g < 121, `G=${atM(100, 90).g}`);

console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
