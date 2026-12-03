// The World in One Day — Thursday 3 December 2026.
// A program that draws one front-page image summing up the day's world news
// and writes it to /output/entry.png. Node 22, standard library only, no
// network, fully deterministic: the same bytes on every run.
//
// The news below was gathered on 3 December 2026 from Reuters, AP, BBC,
// Al Jazeera and Xinhua, and is embedded here because the program runs
// offline in the grader. Wording is kept to what was reported; claims that
// were only attributed (for example Iran's mine claims in the Strait of
// Hormuz) are either left out or attributed in the text itself.
//
// v2 refresh (3 Dec, ~12:00 UTC): the lead and most stories are the day's
// own developments — the Kyiv shopping-centre strike, Syria aid, the
// Japan-China patrols, the record El Nino, the Nepal toll declaration.
// Dec-2 stories kept only where they are still the day's news (Kim's visit
// ends 3 Dec; the Epstein vote and the Witkoff letter lead Dec-3 coverage).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- canvas

const W = 1024;
const H = 1024;
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [27, 42, 74];
const RED: RGB = [180, 35, 24];
const MUTED: RGB = [91, 100, 112];
const WHITE: RGB = [255, 255, 255];

type RGB = [number, number, number];

const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, t: number, c: RGB): void {
  fillRect(x, y, w, t, c);
}

// ---------------------------------------------------------------- font
// A 5x7 pixel font, drawn from memory and checked by rendering it. Only
// capitals, digits and common punctuation are needed: the whole poster is
// set in capitals, like a newspaper headline face. Each glyph is 7 rows of
// 5 bits, "1" = ink.

const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
};

const BLANK = ["00000", "00000", "00000", "00000", "00000", "00000", "00000"];

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? BLANK;
    for (let r = 0; r < 7; r++) {
      const row = g[r] ?? "00000";
      for (let col = 0; col < 5; col++) {
        if (row[col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawCentered(s: string, y: number, scale: number, c: RGB): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}

/** Greedy word wrap to lines of at most maxChars characters. */
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : cur + " " + w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG
// Minimal true-colour PNG writer: filter 0 scanlines, zlib level 9.
// Deterministic: same input bytes give the same output bytes every run.

const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- news
// The day's stories, in the order they appear. Headlines are one line,
// summaries one or two lines; all copy was checked against the wires.

interface Story {
  tag: string;
  headline: string;
  summary: string;
}

const LEAD: Story = {
  tag: "UKRAINE",
  headline: "RUSSIAN STRIKE HITS KYIV SHOPPING CENTRE",
  summary:
    "FOUR KILLED, 12 HURT IN OBOLON. IT FOLLOWS A DAY THAT LEFT 24 DEAD ACROSS UKRAINE.",
};

const STORIES: Story[] = [
  {
    tag: "SYRIA",
    headline: "TRUMP CLEARS US MILITARY AID FOR SYRIA",
    summary: "ELIGIBILITY OPENS DOOR TO ARMS AND TRAINING.",
  },
  {
    tag: "JAPAN",
    headline: "JAPAN ON ALERT AFTER CHINA PATROLS",
    summary: "TOKYO STAYS ALERT AS H-6 FLIES 150 KM OFF COAST.",
  },
  {
    tag: "CLIMATE",
    headline: "EL NINO STRONGEST ON RECORD",
    summary: "STRONGEST SINCE 1950; SET TO LAST INTO 2027.",
  },
  {
    tag: "CHINA",
    headline: "KIM WRAPS UP FIRST STATE VISIT",
    summary: "XI AND KIM AGREE TO DEEPEN TIES AFTER TALKS.",
  },
  {
    tag: "USA",
    headline: "SENATE PASSES NEW EPSTEIN BILL",
    summary: "UNANIMOUS VOTE SENDS THE BILL TO TRUMP.",
  },
  {
    tag: "NEPAL",
    headline: "NEPAL DECLARES 3,915 FLOOD MISSING DEAD",
    summary: "TOLL FROM AUGUST GLACIAL FLOOD NOW 5,366.",
  },
];

const ALSO: string[] = [
  "38 LAWMAKERS URGE TRUMP TO DROP WITKOFF",
  "HOUTHI DEBRIS HITS RIYADH TOWER, 4 HURT",
  "UAE QUITS SUDAN PEACE GROUP",
];

// ---------------------------------------------------------------- layout

const MX = 44; // side margin
const CW = W - MX * 2; // content width = 936
let y = 0;

function rule(yy: number, t: number, c: RGB): void {
  hline(MX, yy, CW, t, c);
}

// Masthead.
y = 26;
rule(y, 4, INK);
y += 18;
drawCentered("THE WORLD IN ONE DAY", y, 7, INK);
y += 49 + 12;
drawCentered("THURSDAY, 3 DECEMBER 2026", y, 4, INK);
y += 28 + 10;
drawCentered("UKRAINE - SYRIA - JAPAN - CHINA - NEPAL - USA - SUDAN", y, 2, RED);
y += 14 + 12;
rule(y, 3, INK);
y += 3 + 4;
rule(y, 1, INK);
y += 1 + 16;

// Lead story: red tag chip, big headline, two-line summary, red side bar.
const leadTop = y;
fillRect(MX, y, 6, 160, RED);
drawText("UKRAINE", MX + 18, y + 4, 3, RED);
const leadHead = wrap(LEAD.headline, 30);
let hy = y + 34;
for (const line of leadHead) {
  drawText(line, MX + 18, hy, 5, INK);
  hy += 35 + 6;
}
const leadSum = wrap(LEAD.summary, 50);
let sy = hy + 6;
for (const line of leadSum) {
  drawText(line, MX + 18, sy, 3, INK);
  sy += 21 + 5;
}
y = leadTop + 160 + 12;
rule(y, 1, INK);
y += 1 + 14;

// Six stories, one row each: red tag, headline, one-line summary.
for (const s of STORIES) {
  drawText(s.tag, MX, y, 2, RED);
  drawText(s.headline, MX, y + 20, 4, INK);
  const sum = wrap(s.summary, 51);
  drawText(sum[0] ?? "", MX, y + 52, 3, INK);
  y += 76;
}
rule(y + 2, 1, INK);
y += 2 + 1 + 12;

// Also today.
drawText("ALSO TODAY", MX, y, 3, RED);
y += 21 + 10;
for (const item of ALSO) {
  fillRect(MX, y + 7, 8, 8, RED);
  drawText(item, MX + 20, y, 3, INK);
  y += 21 + 7;
}

// Footer.
y += 4;
rule(y, 1, INK);
y += 10;
drawCentered("SOURCES: REUTERS, AP, BBC, AL JAZEERA, XINHUA - NEWS REPORTED 3 DECEMBER 2026", y, 2, MUTED);
y += 12 + 14;
rule(y, 4, INK);

if (y > H - 10) console.error(`layout overflow: content ends at y=${y}, canvas is ${H}`);

// ---------------------------------------------------------------- output

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");
const png = encodePNG();
writeFileSync(outPath, png);

// Own gate check, printed so a local run shows a problem before submitting.
if (png.length > 1048576) {
  console.error(`picture cap: entry.png is ${png.length} bytes (max 1048576)`);
} else {
  console.error(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}
