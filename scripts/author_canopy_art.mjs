// Requilt the three editable cutout sheets from the original Pixel Workshop
// sprays. To keep subsequent hand edits, use export_sunwashed_art.mjs instead.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CANOPY_KEYS, exportSunwashedArt } from "./export_sunwashed_art.mjs";

const workshop = process.argv[2];
if (!workshop) throw Error("Supply the Pixel Workshop checkout path.");
const { createDocument, applyCommands, composite, validateDocument } =
  await import(pathToFileURL(resolve(workshop, "lib/pixels.ts")));
const P = 31;
const index = (x, y) => x + 32 * y;
const edges = [
  (u, d) => index(u, d),
  (u, d) => index(u, P - d),
  (u, d) => index(d, u),
  (u, d) => index(P - d, u)
];

// In the overlap of a border and a new patch, walk a low-cost, connected
// path. A cut through a shared gap or two similar greens costs very little.
// A jump between a twig and empty sky is expensive.
function seam(border, patch, pos) {
  const parents = [];
  let cost = new Float64Array(8);
  for (let u = 0; u < 32; u++) {
    const next = new Float64Array(8);
    for (let d = 1; d < 8; d++) {
      const i = pos(u, d);
      const a = border[i], b = patch[i];
      let best = d;
      if (d > 1 && cost[d - 1] < cost[best]) best = d - 1;
      if (d < 7 && cost[d + 1] < cost[best]) best = d + 1;
      parents[i] = best;
      next[d] = cost[best] + (a === b ? 0 : !a || !b ? 22 : Math.abs(a - b)) + d * 0.09;
    }
    cost = next;
  }
  const path = [];
  let d = cost.indexOf(Math.min(...cost.subarray(1)), 1);
  const score = cost[d];
  for (let u = P; u >= 0; u--) {
    path[u] = d;
    d = parents[pos(u, d)];
  }
  return { path, score };
}

function quilt(doc, seed) {
  const pick = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed * n / 4294967296);
  };
  // The third layer's fruit is now three-dimensional.
  const bytes = composite({ ...doc, layers: doc.layers.slice(0, 2) });
  const colors = [0, ...doc.palette.map(s => parseInt(s.slice(1) + "ff", 16))];
  const pixels = new Uint8Array(128 * 128);
  for (let i = 0; i < pixels.length; i++) {
    const rgba = new DataView(bytes.buffer, bytes.byteOffset + i * 4, 4).getUint32(0);
    if (!colors.includes(rgba)) throw Error("Spray uses a color outside its ramp.");
    pixels[i] = colors.indexOf(rgba);
  }
  const at = (x, y) => pixels[x + 128 * y];
  // Each bit owns one tiny shared corner. Each ordered pair owns a strip
  // with seven pixels of overlap on either side of its centerline.
  function swatch(test) {
    for (let i = 0; i < 2048; i++) {
      const x = 16 + pick(96), y = 16 + pick(96);
      const sample = (u, v) => at(x + u, y + v);
      if (test(sample)) return sample;
    }
    throw Error("No suitable edge patch found.");
  }
  const corners = [swatch(s => !s(0, 0) && s(1, 1)), swatch(s => s(0, 0) >= 4 && s(0, 0) <= 7)];
  const strips = horizontal => Array.from({ length: 4 }, () => swatch(s => {
    let n = 0, transitions = 0, prev = false;
    for (let u = -13; u < 13; u++) {
      const solid = !!(horizontal ? s(u, 0) : s(0, u));
      if (solid) n++;
      if (solid !== prev) transitions++;
      prev = solid;
    }
    return n >= 13 && n <= 19 && transitions >= 5;
  }));
  const horizontal = strips(true), vertical = strips(false);
  const used = [];
  return Array.from({ length: 64 }, (_, tile) => {
    const [nw, ne, se, sw] = [1, 2, 4, 8].map(bit => Number(!!(tile & bit)));
    const border = Array.from({ length: 1024 }, (_, i) => {
      const x = i % 32, y = i >> 5;
      const dx = x < 16 ? x : x - P, dy = y < 16 ? y : y - P;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 3) {
        return corners[y < 16 ? x < 16 ? nw : ne : x < 16 ? sw : se](dx, dy);
      }
      return Math.abs(dy) <= Math.abs(dx)
        ? horizontal[y < 16 ? nw + 2 * ne : sw + 2 * se](x - 16, dy)
        : vertical[x < 16 ? nw + 2 * sw : ne + 2 * se](dx, y - 16);
    });
    let best;
    const target = 0.56 + pick(13) / 100;
    for (let trial = 0; trial < 48; trial++) {
      const x = pick(97), y = pick(97);
      if (used.some(([u, v]) => Math.hypot(x - u, y - v) < 5)) continue;
      const patch = Array.from({ length: 1024 }, (_, i) => at(x + i % 32, y + (i >> 5)));
      let score = 0;
      for (const pos of edges) {
        const cut = seam(border, patch, pos);
        score += cut.score;
        for (let u = 0; u < 32; u++) {
          for (let d = 0; d < cut.path[u]; d++) patch[pos(u, d)] = border[pos(u, d)];
        }
      }
      score += 2800 * Math.abs(patch.filter(Boolean).length / 1024 - target);
      if (!best || score < best.score) best = { score, x, y, patch };
    }
    used.push([best.x, best.y]);
    return best.patch.map(i => colors[i]);
  });
}

for (const [i, key] of CANOPY_KEYS.entries()) {
  const name = ["honey", "veil", "lantern"][i];
  const doc = validateDocument(JSON.parse(await readFile(`assets/terrain/canopy/${name}-sprays.pixel.json`, "utf8")));
  if (doc.width !== 128 || doc.height !== 128) throw Error("Expected a 128px study.");
  const tiles = quilt(doc, 17039 + i * 53);
  const sheet = applyCommands(createDocument(`Sunwashed · ${key}`, 256, 256, `${doc.id}-quilt`), [
    ...tiles.map((pixels, t) => ({
      op: "paste", layer: "base", x: t % 8 * 32, y: (t >> 3) * 32, width: 32, height: 32, pixels
    })),
    { op: "palette", colors: doc.palette }
  ]);
  sheet.updatedAt = doc.updatedAt;
  await writeFile(`assets/terrain/sunwashed/${key}.pixel.json`, JSON.stringify(validateDocument(sheet)));
}
const report = await exportSunwashedArt(workshop);
for (const key of CANOPY_KEYS) console.log(key, report.families[key]);
