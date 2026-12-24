export type HoneyId = "litchi" | "tulsi" | "multiflora" | "moringa" | "coffee" | "jamun" | "forest";

/** How a honey looks in 3D. Nothing a shopper relies on lives here: facts and prices come from the catalogue. */
export type Look = {
  id: HoneyId;
  /** Name without the word "honey". It is also how the look finds its product. */
  name: string;
  /** Colour and strength (1 to 5) of the 3D honey, used only when the catalogue has none. */
  swatch: string;
  strength: number;
  /** Page colours while this honey is chosen, and the light that shines through it. */
  page: string;
  ink: string;
  light: string;
  /** Second printing colour on the label. */
  accent: string;
};

export type Pack = {
  id: number;
  size: string;
  price: string;
  /** Price before the offer, and the offer, when there is one. */
  was: string;
  off: number;
  unit: string;
  stock: number;
  stockText: string;
  available: boolean;
};

/** What the catalogue says about one honey, trimmed to what this page shows. Empty text means "not recorded" and is left out. */
export type Facts = {
  /** Lead product, for the link to its page. 0 when the catalogue could not be read. */
  productId: number;
  title: string;
  name: string;
  taste: string;
  bestFor: string;
  preparation: string;
  origin: string;
  ingredients: string;
  allergens: string;
  storage: string;
  nutrition: string;
  rating: string;
  strength: number;
  packs: Pack[];
};
export type Honey = Look & Facts;

export const looks: Look[] = [
  { id: "litchi", name: "Litchi", swatch: "#f3d27a", strength: 1, page: "#e7cbc1", ink: "#3f1a1c", light: "#fff0e2", accent: "#8f2432" },
  { id: "tulsi", name: "Tulsi", swatch: "#e9b955", strength: 2, page: "#cdd5bd", ink: "#1f301e", light: "#f8f6dc", accent: "#5a3a66" },
  { id: "multiflora", name: "Multiflora", swatch: "#dba140", strength: 3, page: "#ecd7a6", ink: "#3a2508", light: "#fff2c4", accent: "#a8500f" },
  { id: "moringa", name: "Moringa", swatch: "#c9862e", strength: 3, page: "#d9d8b4", ink: "#2d3313", light: "#fbf7d0", accent: "#56691f" },
  { id: "coffee", name: "Coffee Blossom", swatch: "#a9661f", strength: 4, page: "#d6d2c6", ink: "#26231c", light: "#fbf3e2", accent: "#7b2a1f" },
  { id: "jamun", name: "Jamun", swatch: "#7a3e16", strength: 4, page: "#d5c8d1", ink: "#2e1a30", light: "#fff0e8", accent: "#4b2253" },
  { id: "forest", name: "Wild Forest", swatch: "#5a2c10", strength: 5, page: "#b9c3b2", ink: "#17251c", light: "#ffe8c4", accent: "#2d4a34" },
];

/** True of every honey, so it is not a catalogue field. */
export const crystals = "Honey may turn grainy when cool. Stand the closed jar in warm water to loosen it.";
export const infants = "Not for infants under 12 months.";

/** "Raw honey from the Nilgiris", from whichever parts are recorded. */
export const place = (origin: string) => origin === "Nilgiris" ? "the Nilgiris" : origin;
export const kind = ({ preparation, origin }: Pick<Facts, "preparation" | "origin">) => `${preparation ? `${preparation} honey` : "Honey"}${origin ? ` from ${place(origin)}` : ""}`;
