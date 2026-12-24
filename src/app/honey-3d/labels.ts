import { crystals, infants, kind, place, type Honey, type HoneyId } from "./honeys";

/** Both paper labels share one sheet, front first. Millimetres. */
export const frontWidth = 64, backWidth = 60, labelHeight = 46;
const sheetWidth = frontWidth + backWidth;
/** Where the front label ends on the sheet, from 0 to 1. */
export const sheetSplit = frontWidth / sheetWidth;

/** The brand typeface, as on the home and about pages. */
const face = '"Poppins", sans-serif';
const TAU = Math.PI * 2, stock = "#f4eee1", ink = "#231c15";
type Ctx = CanvasRenderingContext2D;

export async function loadLabelFonts() {
  await Promise.allSettled([500, 600, 700].map(weight => document.fonts.load(`${weight} 40px ${face}`, "Dharmik")));
}

/** Our own botanical studies, one per honey: modelled plants lit in a virtual studio, saved with a clear background. */
export async function loadPicture(id: HoneyId) {
  // A dropped connection should not leave the label without its plant, so a failed download is tried again.
  for (let attempt = 0; attempt < 3; attempt++) {
    const image = new Image(); image.src = `/honey-3d/${id}.webp${attempt ? `?retry=${attempt}` : ""}`;
    try { await image.decode(); return image; } catch { await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1))); }
  }
  console.error(`3D honey: the ${id} label picture could not be loaded`); return null;
}

/** Painted twice: in colour, then as a relief and roughness mask, where `press` is type pushed into the paper. */
type Pass = { c: Ctx; tone: (colour: string) => string; press: (colour: string) => string; picture: CanvasImageSource | null };

function fit(c: Ctx, text: string, size: number, maxWidth: number) {
  c.font = `600 ${size}px ${face}`; const width = c.measureText(text).width;
  if (width > maxWidth) c.font = `600 ${size * maxWidth / width}px ${face}`;
}
function paragraph(c: Ctx, text: string, left: number, top: number, width: number, leading: number) {
  let line = "", y = top;
  for (const word of text.split(" ")) { const next = line ? `${line} ${word}` : word; if (line && c.measureText(next).width > width) { c.fillText(line, left, y); y += leading; line = word; } else line = next; }
  c.fillText(line, left, y); return y + leading;
}

function front({ c, tone, press, picture }: Pass, h: Honey) {
  c.fillStyle = tone(stock); c.fillRect(0, 0, frontWidth, labelHeight);
  c.strokeStyle = tone(h.accent); c.lineWidth = .22; c.strokeRect(2, 2, frontWidth - 4, labelHeight - 4);
  // The plant grows over the frame, as on an old botanical plate.
  if (picture) c.drawImage(picture, 24.8, -2.4, 37, 37 / 1.2);
  c.textAlign = "left"; c.fillStyle = tone(h.accent); c.letterSpacing = "-0.1px"; c.font = `600 4.5px ${face}`; c.fillText("Dharmik", 5, 9.2);
  c.fillStyle = press(ink); c.letterSpacing = "-0.3px"; fit(c, h.name, 8.2, 54); c.fillText(h.name, 4.6, 36.9); c.letterSpacing = "0px";
  c.fillStyle = tone(ink); c.font = `600 2.3px ${face}`; c.fillText(kind(h), 5, 41.3);
}

function back({ c, tone }: Pass, h: Honey) {
  const left = frontWidth;
  c.fillStyle = tone(stock); c.fillRect(left, 0, backWidth, labelHeight);
  c.strokeStyle = tone(h.accent); c.lineWidth = .22; c.strokeRect(left + 2, 2, backWidth - 4, labelHeight - 4);
  const a = left + 5, width = 29, right = a + width, b = right + 3.2, wide = left + backWidth - 5.4 - b;
  // Small print stays flat: relief would thin the strokes.
  c.fillStyle = tone(ink); c.textAlign = "left"; c.letterSpacing = "-0.08px"; fit(c, `${h.name} honey`, 3.1, width); c.fillText(`${h.name} honey`, a, 6.9); c.letterSpacing = "0px";
  c.font = `600 1.8px ${face}`; let y = h.taste ? paragraph(c, h.taste, a, 10.4, width, 2.4) - .6 : 10.4;
  c.fillRect(a, y, width, .5); y += 4;
  // Straight from the catalogue; a row with nothing recorded is not printed.
  const rows: [string, string][] = [["Strength", h.packs.length ? `${h.strength} of 5` : ""], ["Best for", h.bestFor], ["Type", h.preparation], ["Origin", place(h.origin).replace(/^t/, "T")], ["Allergens", h.allergens]];
  rows.filter(([, value]) => value).forEach(([name, value]) => {
    c.font = `600 1.95px ${face}`; c.textAlign = "left"; c.fillText(name, a, y);
    c.font = `600 1.95px ${face}`; c.textAlign = "right"; c.fillText(value, right, y, 19); c.fillRect(a, y + 1.5, width, .12); y += 4.4;
  });
  c.textAlign = "left";
  let top = 6.4;
  const block = (title: string, text: string) => { c.font = `600 1.85px ${face}`; c.fillText(title, b, top); c.font = `500 1.5px ${face}`; top = paragraph(c, text, b, top + 2.5, wide, 2.2) + .95; };
  if (h.ingredients) block("Ingredients", h.ingredients); if (h.storage) block("Storage", h.storage); block("Good to know", crystals); c.font = `600 1.5px ${face}`; paragraph(c, infants, b, top, wide, 2.2);
}

function sheet(pixelWidth: number, paint: (c: Ctx) => void) {
  const canvas = document.createElement("canvas"), scale = pixelWidth / sheetWidth; canvas.width = pixelWidth; canvas.height = Math.round(labelHeight * scale);
  const c = canvas.getContext("2d"); if (!c) throw new Error("2D canvas is unavailable");
  c.scale(scale, scale); paint(c); return canvas;
}

export function drawLabels(h: Honey, pixelWidth: number, picture: CanvasImageSource | null) {
  const both = (pass: Pass) => { [[0, frontWidth, front], [frontWidth, backWidth, back]].forEach(([x, width, draw]) => { const { c } = pass; c.save(); c.beginPath(); c.rect(x as number, 0, width as number, labelHeight); c.clip(); (draw as typeof front)(pass, h); c.restore(); }); };
  return {
    colour: sheet(pixelWidth, c => both({ c, tone: value => value, press: value => value, picture })),
    // Three.js reads roughness from green and metalness from blue. Red is height.
    mask: sheet(pixelWidth / 2, c => both({ c, tone: () => "rgb(128,196,0)", press: () => "rgb(70,150,0)", picture: null })),
  };
}

/** What is burned into the lid, white on black: the name inside a single honey cell. */
export function drawLidStamp(size: number) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
  const c = canvas.getContext("2d"); if (!c) throw new Error("2D canvas is unavailable");
  c.fillStyle = "#000"; c.fillRect(0, 0, size, size); c.translate(size / 2, size / 2); c.scale(size / 60, size / 60);
  const cell = (r: number, width: number) => { c.lineWidth = width; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i / 6 * TAU) * r, Math.sin(i / 6 * TAU) * r); c.closePath(); c.stroke(); };
  c.strokeStyle = c.fillStyle = "#fff"; c.lineJoin = "round"; cell(21, .7); cell(19.4, .25);
  c.textAlign = "center"; c.font = `600 7.4px ${face}`; c.fillText("Dharmik", 0, 2.5);
  return canvas;
}
