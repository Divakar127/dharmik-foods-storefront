export type DrinkId = "orange" | "pineapple" | "strawberry";
export type AnchorId = "skin" | "flesh" | "core";

/** Per 100 ml. SAMPLE VALUES for the design concept: replace with lab results before any real print. */
type Per100 = { protein: number; carbohydrate: number; sugars: number; added: number; fat: number; saturated: number; trans: number; sodium: number; vitaminC: number; carbonDioxide: number };

export type Drink = {
  id: DrinkId;
  name: string;
  tamil: string;
  /** Width of the giant name relative to the first, so long names still fit the page. */
  fit: number;
  kind: string;
  note: string;
  juice: number;
  ingredients: string;
  per100: Per100;
  parts: Record<AnchorId, [title: string, text: string]>;
  /** Page colours while this drink is chosen. */
  page: string;
  ink: string;
  /** Can artwork: wall colour, disc behind the fruit, type, foil and dark table ink. */
  ground: string;
  disc: string;
  type: string;
  foil: string;
  dark: string;
  splash: string;
};

export const servingMl = 330;

export const drinks: Drink[] = [
  {
    id: "orange", name: "Orange", tamil: "ஆரஞ்சு", fit: 1, kind: "Sparkling orange drink", note: "Sweet orange with a clean, bitter edge from the peel.", juice: 12,
    ingredients: "Carbonated water, orange juice from concentrate (12%), sugar, acidity regulator (INS 330), natural orange flavour, antioxidant (INS 300), colour (INS 160a).",
    per100: { protein: .3, carbohydrate: 9.8, sugars: 9.4, added: 7.9, fat: 0, saturated: 0, trans: 0, sodium: 6, vitaminC: 12, carbonDioxide: .5 },
    parts: { skin: ["Peel", "Where the aroma sits"], flesh: ["Pulp", "Packed juice sacs"], core: ["Pith", "Touch the cut, it ripples"] },
    page: "#ffdcab", ink: "#5a2106", ground: "#e9560a", disc: "#fff0d2", type: "#fff6e6", foil: "#ffd9a0", dark: "#4a1a04", splash: "#ff9214",
  },
  {
    id: "pineapple", name: "Pineapple", tamil: "அன்னாசி", fit: .82, kind: "Sparkling pineapple drink", note: "Ripe pineapple, sharp at the front and golden at the finish.", juice: 14,
    ingredients: "Carbonated water, pineapple juice from concentrate (14%), sugar, acidity regulator (INS 330), natural pineapple flavour, antioxidant (INS 300).",
    per100: { protein: .2, carbohydrate: 10.1, sugars: 9.7, added: 7.8, fat: 0, saturated: 0, trans: 0, sodium: 5, vitaminC: 6, carbonDioxide: .5 },
    parts: { skin: ["Rind", "Spiralled, spiny eyes"], flesh: ["Flesh", "Juicy radial fibres"], core: ["Core", "Touch the cut, it ripples"] },
    page: "#f7e79a", ink: "#17402f", ground: "#0c5a48", disc: "#ffd549", type: "#fff7d6", foil: "#f3d47a", dark: "#0a3328", splash: "#ffcb2e",
  },
  {
    id: "strawberry", name: "Strawberry", tamil: "ஸ்ட்ராபெரி", fit: .76, kind: "Sparkling strawberry drink", note: "Soft, jammy strawberry kept bright by the bubbles.", juice: 10,
    ingredients: "Carbonated water, strawberry juice from concentrate (10%), sugar, acidity regulator (INS 330), natural strawberry flavour, antioxidant (INS 300), colour (INS 163).",
    per100: { protein: .2, carbohydrate: 9.6, sugars: 9.2, added: 8.1, fat: 0, saturated: 0, trans: 0, sodium: 7, vitaminC: 8, carbonDioxide: .5 },
    parts: { skin: ["Skin", "Dotted with seeds"], flesh: ["Flesh", "Red through to the rim"], core: ["Heart", "Touch the cut, it ripples"] },
    page: "#fbd0d3", ink: "#5c0b1c", ground: "#bd0f2e", disc: "#ffe3df", type: "#fff1ec", foil: "#ffcdb8", dark: "#4d0716", splash: "#ef2b3f",
  },
];

export type NutritionRow = { name: string; unit: string; per100: string; perCan: string; rda: string };

/** One source for both the printed can and the page, so the two tables can never disagree. */
export function nutritionRows({ per100: n }: Drink): NutritionRow[] {
  const row = (name: string, unit: string, value: number, digits: number, daily?: number): NutritionRow => {
    const can = value * servingMl / 100;
    return { name, unit, per100: value.toFixed(value === 0 ? 0 : digits), perCan: can.toFixed(value === 0 ? 0 : digits), rda: daily ? `${Math.round(can / daily * 100)}%` : "" };
  };
  return [
    row("Energy", "kcal", 4 * (n.protein + n.carbohydrate) + 9 * n.fat, 0, 2000),
    row("Protein", "g", n.protein, 1),
    row("Carbohydrate", "g", n.carbohydrate, 1),
    row("Total sugars", "g", n.sugars, 1),
    row("Added sugars", "g", n.added, 1, 50),
    row("Total fat", "g", n.fat, 1, 67),
    row("Saturated fat", "g", n.saturated, 1, 22),
    row("Trans fat", "g", n.trans, 1, 2),
    row("Sodium", "mg", n.sodium, 0, 2000),
    row("Vitamin C", "mg", n.vitaminC, 0),
    row("Carbon dioxide", "g", n.carbonDioxide, 1),
  ];
}
