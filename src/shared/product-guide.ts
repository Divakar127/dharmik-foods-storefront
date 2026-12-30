/** The approved guide for one product, written in the warehouse. A part nobody has written is simply left out. */
export type GuidePoint = { text: string; source?: string; source_url?: string };
export type Recipe = { title: string; summary?: string; minutes?: number | null; serves?: number | null; image_url?: string; ingredients?: string[]; steps?: string[] };
export type ProductVideo = { title: string; url: string; poster_url?: string; youtube_id?: string };
export type GuideTopic = "benefits" | "effects" | "habits" | "usage" | "avoid";
export type ProductGuide = Partial<Record<GuideTopic, GuidePoint[]>> & { recipes?: Recipe[]; videos?: ProductVideo[] };

export const guideTopics: { id: GuideTopic; label: string; empty: string }[] = [
  { id: "benefits", label: "Health benefits", empty: "No health benefits listed yet." },
  { id: "effects", label: "What it changes", empty: "Nothing listed yet." },
  { id: "habits", label: "Healthy habits", empty: "No habits listed yet." },
  { id: "usage", label: "How to use", empty: "No directions listed yet." },
  { id: "avoid", label: "What to avoid", empty: "Nothing to avoid listed yet." },
];
export const recipeFacts = (recipe: Recipe) => [recipe.minutes && `${recipe.minutes} min`, recipe.serves && `serves ${recipe.serves}`].filter(Boolean).join(", ");
