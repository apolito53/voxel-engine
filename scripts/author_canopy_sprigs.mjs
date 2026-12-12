// Pixel Workshop brushes for the ribbons, crown tips, ivy and ground cover.
// Usage: node scripts/author_canopy_sprigs.mjs <workshop-root> [--export-only]
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (!process.argv[2]) throw Error("Supply the Pixel Workshop checkout path.");
const lib = name => import(pathToFileURL(resolve(process.argv[2], "lib", name + ".ts")));
const { createDocument, applyCommands, composite, validateDocument } = await lib("pixels");
const { encodePng } = await lib("png");
const root = "assets/terrain/canopy";
const source = name => readFile(`${root}/${name}.pixel.json`, "utf8").then(JSON.parse).then(validateDocument);
const studies = await Promise.all(["honey-sprays", "lantern-sprays", "veil-sprays"].map(source));
const ramps = studies.map(doc => doc.palette);
const herbs = ["#21342d","#3b522b","#536627","#6f872e","#90a133","#b5c64d","#d9dc68","#f6ed98","#fff8d5"];
const understory = ["#1e3834","#21342d","#2b4e32","#3b522b","#386831","#508337","#74a037","#95bb39"];
const petals = [
  ["#a83529","#fa6534","#ffb741","#ffee8e"],
  ["#886442","#ddd4a8","#ffffe9","#ffd837"],
  ["#362857","#9364b4","#ebb4e7","#ffe3a5"],
  ["#b75d17","#f49c19","#ffdf58","#fff5a8"]
];
const oats = ["#886442", "#bc8137", "#e2ad50", "#fedc67", "#fff5a8"];
const bells = [
  ["#362857", "#5748a2", "#8075d9", "#a5c7ff", "#ecf6ff"],
  ["#362857", "#9364b4", "#ebb4e7", "#ffe3a5", "#ffffe9"]
];
const palette = [...new Set([...ramps.flat(), ...herbs, ...petals.flat(), ...oats, ...bells.flat()])];
const ink = color => parseInt(color.slice(1) + "ff", 16);

function paint(id) {
  let seed = 1721 + 1037 * id;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const group = Math.floor(id / 4);
  const hanging = group === 2 || group === 3;
  const ramp = group === 6 ? understory : ramps[group] ?? herbs;
  const pixels = new Array(32 * 64).fill(0);
  function dot(x, h, tone) {
    x = Math.round(x);
    const y = Math.round(hanging ? h : 63 - h);
    if (x < 0 || x > 31 || y < 0 || y > 63) return;
    const color = typeof tone === "string" ? tone : ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(tone)))];
    pixels[x + 32 * y] = ink(color);
  }
  function blade(x, y, dx, dy, radius, shade) {
    const steps = Math.ceil(Math.hypot(dx, dy));
    for (let j = 0; j <= steps; j++) {
      const f = j / steps;
      const r = Math.sin(Math.PI * f) * radius;
      const u = x + f * dx, h = y + f * dy;
      for (let p = -Math.round(r); p <= r; p++) {
        dot(u - dy * p / steps, h + dx * p / steps,
          shade + (p <= 0 ? 1 : -1) + f * 2.5 + random());
      }
    }
  }
  if (group < 2) {
    // A fork of overlapping backlit leaves with a small dark central vein.
    for (let i = 0; i < 5; i++) {
      const width = (i < 4 ? (i % 2 ? 1 : -1) : 0) * (7 + random() * 6);
      const length = i === 4 ? 47 + random() * 10 : 20 + random() * 24;
      const phase = random() * 5;
      for (let j = 0; j < length; j++) {
        const x = 15 + width * j / length + Math.sin(phase + j * 0.13) * 1.8;
        dot(x, j, 1);
        if (j % 3 === 0 || j + 1 >= length) {
          const sign = j % 2 ? 1 : -1;
          const reach = Math.min(1, (length - j + 1) / 6, (sign > 0 ? 31 - x : x) / 10);
          blade(x, j, sign * (4 + random() * 7) * reach, 4 + random() * 8,
            1 + random() * 1.8, 0.9 + i * 0.48 + j / length * 2 + random());
        }
      }
    }
  } else if (hanging) {
    // Individual streamers end at different heights within each bent ribbon.
    for (const i of [-2, 2, 1, -1, 0]) {
      const phase = random() * 6;
      const length = i ? 23 + random() * 33 : 57;
      const step = group === 2 ? 2 : 4;
      for (let y = 0; y < length; y++) {
        const x = 15 + i * (4.6 + random() * 0.5) + Math.sin(y * 0.12 + phase) * (i ? 2 : 1);
        dot(x, y, 1 + random() * 2);
        if (y % step) continue;
        const sign = (y / step) % 2 ? 1 : -1;
        const shade = (i === 0 ? 3.4 : i < 0 ? 2.2 : 0.65) + random() * 1.6;
        if (group === 2) {
          blade(x, y, sign * (2 + random() * 4), 4 + random() * 6, 0.7 + random(), shade);
        } else if (random() > 0.28) {
          blade(x, y, sign * (2 + random() * 2), 2 + random() * 3, 1.3 + random(), shade);
        }
      }
    }
  } else if (group === 6 || group === 7) {
    // Round leaf pairs on the old green crowns. In shade a low arching
    // fern uses much narrower leaflets, alternating along the midrib.
    const fern = group === 7;
    for (const branch of [-2, 2, 0, 1, -1]) {
      const length = 48 - Math.abs(branch) * 8 + random() * 10;
      const bend = branch * 5 + random() * 3 - 1.5;
      const lean = random() * 3 - 1.5;
      const light = random() * 1.4 - (fern ? 1 : 0);
      for (let j = 0; j < length; j++) {
        const t = j / length;
        const x = 15.5 + bend * t + lean * Math.sin(t * 4);
        const y = fern ? j * (1.39 - t * (0.42 + 0.19 * Math.abs(branch))) : j;
        const tone = (fern ? 0.8 + t * 2.7 : 0.3 + t * 2.1) + light;
        if (fern && j > 0) dot(x, y - 1, tone - 1);
        dot(x, y, tone - 1);
        if (j < 5 || j % (fern ? 3 : 8)) continue;
        const span = Math.min(1, (1.09 - t) * 3.5);
        for (const side of [-1, 1]) {
          const run = (fern ? 3 + random() * 3 : 4 + random() * 3) * span;
          const rise = (fern ? 2 : 4 + random() * 6) * span;
          blade(x, y + (side === 1 ? 1 : 0), side * run + bend / 5, rise, fern ? 0.85 : 2.3, tone);
        }
      }
    }
  } else if (group === 8 || group === 9) {
    const grain = group === 8;
    // Low blades tie the tall heads to the turf.
    for (let j = 0; j < 13; j++) {
      const sign = j % 2 ? -1 : 1;
      blade(13 + random() * 5, 0, sign * (3 + random() * 11), 6 + random() * 23, grain ? 1 : 2, 1 + random() * 2);
    }
    const stems = grain ? [[-2, 2, -1, 1, 0], [-2, 2, 0], [-2, 1, -1, 0], [2, -1, 1, 0]] :
      [[-1, 1, 0], [-1, 0], [1, -1, 0], [1, 0]];
    for (const branch of stems[id % 4]) {
      const length = Math.floor(49 - 9 * Math.abs(branch) + random() * 14);
      const bend = branch * (grain ? 4.8 : 8.2) + (branch ? random() * 3 - 1.5 : random() * 11 - 5.5);
      const spine = y => 15.5 + bend * (y / length) ** 1.6;
      for (let y = 0; y < length; y++) {
        dot(spine(y), y, grain && y >= length - 16 ? oats[2] : 2 + 3 * y / length);
      }
      if (grain) {
        // A nodding head. One edge catches almost white light.
        for (let k = 0; k < 15; k++) {
          const y = length - k;
          const width = k < 3 || k > 12 ? 1 : 2;
          for (let p = -width; p <= width; p++) {
            if (Math.abs(p) === width && random() < 0.31) continue;
            dot(spine(y) + p, y, oats[Math.min(4, 2 - p + (k % 3 ? 0 : 1))]);
          }
        }
      } else {
        const petal = bells[id % 2];
        for (let k = 0; k < 4 + id % 3; k++) {
          const y = length - k * 4;
          const sign = k % 2 ? -1 : 1;
          const x = spine(y) + 2 * sign;
          const shape = [" 43  ", "3322 ", "12221", " 101 "];
          dot(spine(y) + sign, y - 1, 5);
          shape.forEach((row, j) => [...row].forEach((p, i) => {
            if (p !== " ") dot(x + (i - 1) * sign, y - j, petal[+p]);
          }));
        }
      }
    }
  } else {
    for (let i = 0; i < 21; i++) {
      const x = 7 + random() * 17;
      const length = (group === 4 ? 56 : 28) * (0.24 + random() * 0.8);
      const bend = (x - 15) * 0.85 + random() * 8 - 4;
      const tint = random() * 3;
      for (let h = 0; h < length; h++) {
        const t = h / length;
        const u = x + bend * t * t;
        dot(u, h, tint + t * 4.8);
        if (t < 0.85) dot(u - 1, h, tint + t * 3.7);
        if (t < 0.58) dot(u + 1, h, tint + t * 2.8);
      }
    }
    if (group === 5) for (let i = 0; i < 3; i++) {
      const x = 6 + 9 * i + Math.floor(random() * 3);
      const y = Math.round(29 + random() * 16 + (i === 1 ? 13 : 0));
      for (let h = 0; h < y; h++) {
        const u = 15 + (x - 15) * h / y;
        dot(u, h, 2);
        dot(u - 1, h, 5);
        if (h === 16 || h === 24) blade(u, h, h === 16 ? 5 : -5, 6, 1.6, 2);
      }
      const shape = ["  22 2 "," 122121"," 11221 ","2213312","1123312","  1111 ","  0 00 "];
      shape.forEach((row, v) => [...row].forEach((p, u) => {
        if (p !== " ") dot(x - 3 + u, y + 3 - v, petals[id % 4][+p]);
      }));
    }
  }
  return pixels;
}

if (!process.argv.includes("--export-only")) {
  const sheet = applyCommands(createDocument("Lantern Reach · sprigs", 256, 320, "lantern-reach-sprigs"), [
    ...Array.from({ length: 40 }, (_, i) => ({
      op: "paste", layer: "base", x: (i % 8) * 32, y: Math.floor(i / 8) * 64,
      width: 32, height: 64, pixels: paint(i)
    })),
    { op: "palette", colors: palette }
  ]);
  sheet.updatedAt = studies[0].updatedAt;
  await writeFile(`${root}/sprigs.pixel.json`, JSON.stringify(validateDocument(sheet)));
}
const sheet = await source("sprigs");
const rgba = composite(sheet);
if (sheet.width !== 256 || sheet.height !== 320 || rgba.some((v, i) => i % 4 === 3 && v !== 0 && v !== 255)) {
  throw Error("Expected a 256×320 binary cutout sheet.");
}
await writeFile(`${root}/sprigs.png`, encodePng(sheet));
const symbols = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const colors = [0];
const data = new DataView(rgba.buffer, rgba.byteOffset, rgba.byteLength);
let pixels = "";
for (let i = 0; i < rgba.length; i += 4) {
  const value = data.getUint32(i);
  if (!colors.includes(value)) colors.push(value);
  if (colors.length > symbols.length) throw Error("The sprig sheet may have at most 62 opaque colors.");
  pixels += symbols[colors.indexOf(value)];
}
await writeFile("src/assets/canopy-sprigs.json", JSON.stringify({
  width: sheet.width, height: sheet.height, symbols: symbols.slice(0, colors.length), colors, pixels
}) + "\n");
