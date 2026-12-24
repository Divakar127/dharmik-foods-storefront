import { nutritionRows, servingMl, type Drink } from "./drinks";

/** Printed area of the can in millimetres: circumference by height. The artwork is drawn in these units. */
export const labelWidth = Math.PI * 57.5;
export const labelHeight = 132.6;
/** Panel centres around the can, in millimetres from the seam. The front faces the reader. */
export const panels = { front: labelWidth / 2, nutrition: 38, ingredients: labelWidth - 38 };

const sans = '"Instrument Sans", "Noto Sans Tamil", sans-serif';
const serif = '"Instrument Serif", serif';
const tamil = '"Noto Sans Tamil", sans-serif';

/** Canvas text silently falls back unless each face is already loaded. */
export async function loadLabelFonts() {
  await Promise.allSettled([
    ...[500, 600, 700].map(weight => document.fonts.load(`${weight} 40px "Instrument Sans"`, "Dharmik")),
    document.fonts.load(`400 40px ${serif}`, "Dharmik"),
    document.fonts.load(`600 40px ${tamil}`, "ஆரஞ்சு"),
  ]);
}

export type FruitArt = { whole: HTMLCanvasElement; cut: HTMLCanvasElement };
type Ctx = CanvasRenderingContext2D;
/** The same artwork is painted twice: once in colour, once as a metal/roughness mask where only foil shines. */
type Pass = { c: Ctx; ink: (colour: string) => string; foil: string; art: FruitArt | null };

function fit(c: Ctx, text: string, weight: number, family: string, size: number, maxWidth: number) {
  c.font = `${weight} ${size}px ${family}`;
  const width = c.measureText(text).width;
  if (width > maxWidth) c.font = `${weight} ${size * maxWidth / width}px ${family}`;
}

function paragraph(c: Ctx, text: string, left: number, top: number, width: number, leading: number) {
  let line = "", y = top;
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) { c.fillText(line, left, y); y += leading; line = word; } else line = next;
  }
  c.fillText(line, left, y);
  return y + leading;
}

/** Where each fruit sits on the front, as centre and size in millimetres. */
const composition: Record<Drink["id"], { whole: [number, number, number]; cut: [number, number, number] }> = {
  orange: { whole: [8, 80, 50], cut: [-8, 97, 47] },
  pineapple: { whole: [9, 82, 73], cut: [-9, 101, 41] },
  strawberry: { whole: [9, 81, 54], cut: [-9, 95, 50] },
};

function front({ c, ink, foil, art }: Pass, d: Drink) {
  const x = panels.front;
  c.fillStyle = ink(d.disc); c.beginPath(); c.arc(x, 88, 28.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = foil; c.lineWidth = .7; c.beginPath(); c.arc(x, 88, 30.4, 0, Math.PI * 2); c.stroke();
  if (art) (["whole", "cut"] as const).forEach(name => { const [dx, y, size] = composition[d.id][name]; c.drawImage(art[name], x + dx - size / 2, y - size / 2, size, size); });
  c.textAlign = "center";
  c.fillStyle = ink(d.type); c.font = `400 7.4px ${serif}`; c.fillText("Dharmik", x, 17.5);
  c.fillStyle = ink(d.type); c.letterSpacing = "-0.5px"; fit(c, d.name, 700, sans, 14, 47); c.fillText(d.name, x, 33); c.letterSpacing = "0px";
  c.fillStyle = foil; fit(c, d.tamil, 600, tamil, 7, 40); c.fillText(d.tamil, x, 42.8);
  c.fillStyle = ink(d.type); c.font = `600 3.3px ${sans}`; c.fillText(d.kind, x, 50);
  c.font = `600 3px ${sans}`; c.textAlign = "left"; c.fillText(`${d.juice}% juice`, x - 23, 122.5); c.textAlign = "right"; c.fillText(`${servingMl} ml`, x + 23, 122.5);
}

function nutrition({ c, ink }: Pass, d: Drink) {
  const width = 44, left = panels.nutrition - width / 2, top = 17, pad = 2, inner = left + pad, right = left + width - pad;
  c.fillStyle = ink("#fffdf6"); c.beginPath(); c.roundRect(left, top, width, 101, 1.2); c.fill();
  c.fillStyle = ink(d.dark); c.textAlign = "left";
  c.letterSpacing = "-0.1px"; c.font = `700 3.95px ${sans}`; c.fillText("Nutrition information", inner, top + 6.4); c.letterSpacing = "0px";
  c.font = `500 2.15px ${sans}`; c.fillText(`Serving size ${servingMl} ml`, inner, top + 10.8); c.textAlign = "right"; c.fillText("1 serving per can", right, top + 10.8);
  c.fillRect(inner, top + 12.8, width - pad * 2, 1.5);
  const columns = [right - 14.4, right - 7.2, right];
  let y = top + 18.4;
  c.font = `700 2.15px ${sans}`; ["100 ml", "Can", "RDA"].forEach((title, i) => c.fillText(title, columns[i], y));
  c.textAlign = "left"; c.fillText("Typical values", inner, y);
  c.fillRect(inner, y + 1.7, width - pad * 2, .4);
  y += 6;
  nutritionRows(d).forEach(row => {
    const nested = /sugars|Saturated|Trans/.test(row.name);
    c.textAlign = "left"; c.font = `${nested ? 500 : 700} 2.3px ${sans}`; c.fillText(row.name, inner + (nested ? 1.6 : 0), y);
    const name = c.measureText(row.name).width; c.font = `500 1.8px ${sans}`; c.fillText(row.unit, inner + (nested ? 1.6 : 0) + name + .8, y);
    c.textAlign = "right"; c.font = `600 2.35px ${sans}`; [row.per100, row.perCan, row.rda || "–"].forEach((value, i) => c.fillText(value, columns[i], y));
    c.fillRect(inner, y + 1.75, width - pad * 2, .16);
    y += 5.65;
  });
  c.textAlign = "left"; c.font = `500 1.95px ${sans}`;
  y = paragraph(c, "% RDA is the share of recommended daily intake in one can, based on 2000 kcal.", inner, y + .6, width - pad * 2, 2.7);
  c.font = `700 1.95px ${sans}`; c.fillText("Sample values for design only.", inner, y + .4);
}

function ingredients({ c, ink, foil }: Pass, d: Drink) {
  const width = 38, left = panels.ingredients - width / 2;
  c.textAlign = "left";
  const heading = (text: string, y: number) => { c.fillStyle = foil; c.font = `700 3.5px ${sans}`; c.fillText(text, left, y); c.fillStyle = ink(d.type); c.font = `500 2.65px ${sans}`; };
  heading("Ingredients", 23);
  let y = paragraph(c, d.ingredients, left, 28.2, width, 3.9) + 3.4;
  heading("Storage", y); y = paragraph(c, "Keep in a cool, dry place away from sunlight. Once opened, drink straight away.", left, y + 5, width, 3.9) + 3.4;
  heading("Serve", y); y = paragraph(c, "Best at 4 to 6 °C. Contents under pressure: do not freeze or shake.", left, y + 5, width, 3.9) + 3;
  // Vegetarian mark used on packaged food in India.
  c.fillStyle = ink("#ffffff"); c.fillRect(left, 108, 8, 8); c.strokeStyle = ink("#0a7d32"); c.lineWidth = .7; c.strokeRect(left + 1, 109, 6, 6);
  c.fillStyle = ink("#0a7d32"); c.beginPath(); c.arc(left + 4, 112, 1.8, 0, Math.PI * 2); c.fill();
  c.fillStyle = ink(d.type); c.font = `600 2.65px ${sans}`; c.fillText("Vegetarian", left + 10.5, 111.2); c.fillText("Please recycle this can", left + 10.5, 115);
}

function back({ c, ink, foil }: Pass, d: Drink, x: number) {
  c.textAlign = "center"; c.fillStyle = ink(d.type); c.font = `400 9px ${serif}`; c.fillText("Dharmik", x, 27);
  c.fillStyle = ink(d.type); c.font = `500 2.8px ${sans}`;
  ["Fruit drinks from the", "Dharmik Foods kitchen,", "Coimbatore, Tamil Nadu."].forEach((line, i) => c.fillText(line, x, 34 + i * 4.1));
  c.font = `700 3.1px ${sans}`; c.fillText(d.kind, x, 54); c.font = `500 2.6px ${sans}`; c.fillText("Carbonated. Contains fruit juice.", x, 58.4);
  c.fillText("Batch, date and price:", x, 69); c.fillText("printed on filling", x, 72.8);
  // Decorative bars only: a design concept has no registered product code.
  c.fillStyle = ink("#ffffff"); c.beginPath(); c.roundRect(x - 14, 82, 28, 24, .8); c.fill(); c.fillStyle = ink("#141414");
  for (let bar = x - 11.5, i = 0; bar < x + 11; i++) { const w = [.33, .66, .33, .99, .5][(i * 7 + i % 3) % 5]; c.fillRect(bar, 84.5, w, 15.5); bar += w + [.45, .75, .36][i % 3]; }
  c.font = `600 2.2px ${sans}`; c.fillText("Design concept", x, 103.6);
}

function paint(pass: Pass, d: Drink) {
  const { c, ink, foil } = pass;
  c.fillStyle = ink(d.ground); c.fillRect(0, 0, labelWidth, labelHeight);
  c.fillStyle = foil; c.fillRect(0, 0, labelWidth, 4.6); c.fillRect(0, 6, labelWidth, .5); c.fillRect(0, 127, labelWidth, .5); c.fillRect(0, 128.6, labelWidth, 4);
  front(pass, d); nutrition(pass, d); ingredients(pass, d);
  // The back panel straddles the texture seam, so it is drawn once at each edge.
  back(pass, d, 0); back(pass, d, labelWidth);
}

function surface(pixelWidth: number) {
  const canvas = document.createElement("canvas"), scale = pixelWidth / labelWidth;
  canvas.width = pixelWidth; canvas.height = Math.round(labelHeight * scale);
  const c = canvas.getContext("2d");
  if (!c) throw new Error("2D canvas is unavailable");
  c.scale(scale, scale); c.imageSmoothingQuality = "high";
  return { canvas, c };
}

export function drawLabel(d: Drink, pixelWidth: number, art: FruitArt) {
  const colour = surface(pixelWidth), mask = surface(pixelWidth / 2);
  paint({ c: colour.c, ink: value => value, foil: d.foil, art }, d);
  // Three.js reads roughness from green and metalness from blue.
  paint({ c: mask.c, ink: () => "rgb(0,102,46)", foil: "rgb(0,70,150)", art: null }, d);
  return { colour: colour.canvas, mask: mask.canvas };
}
