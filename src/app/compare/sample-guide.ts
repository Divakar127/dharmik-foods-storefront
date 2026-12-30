import type { Product } from "../../shared/catalog";
import type { ReviewPage } from "../../shared/commerce";

/** Stand-in guidance for judging the layout on a developer's computer (?sample=1). The page never loads this in production. */
export function withSampleGuide(product: Product, index: number): Product {
  const name = product.variety_name || product.name;
  const points = (list: string[]) => list.map(text => ({ text }));
  return { ...product, guide: {
    benefits: points([["Sample text: the main benefit of this food, in one plain sentence.", "Sample text: a second benefit, with its source."], ["Sample text: the main benefit of this food, in one plain sentence.", "Sample text: a second benefit, with its source.", "Sample text: a third benefit when there is one."], ["Sample text: the main benefit of this food, in one plain sentence."]][index]),
    effects: points([`Sample text: what people notice after adding ${name} to their meals.`, "Sample text: how long that usually takes."]),
    habits: points(["Sample text: one small change to make at breakfast.", "Sample text: what to pair it with through the day.", "Sample text: how often to have it in a week."]),
    usage: points(["Sample text: how to prepare it, start to finish.", "Sample text: the right amount for one person.", "Sample text: how to keep it fresh once opened."]),
    avoid: points(["Sample text: who should ask a doctor first.", "Sample text: what not to combine it with."]),
    recipes: [{ title: `Sample recipe with ${name}`, summary: "One line on the dish and when to serve it.", minutes: 20 + index * 10, serves: 4, image_url: product.image_url, ingredients: ["Sample ingredient"], steps: ["Sample step"] }, ...(index === 1 ? [] : [{ title: "Second sample recipe", summary: "One line on the dish and when to serve it.", minutes: 15, serves: 2, image_url: product.image_url, ingredients: ["Sample ingredient"], steps: ["Sample step"] }])],
    videos: index === 0 ? [{ title: "Sample video", url: "/brand/pollinator-garden-loop.mp4", poster_url: product.image_url }] : [],
  } };
}

export function sampleReviews(product: Product, index: number): ReviewPage {
  const counts = [[0, 1, 2, 9, 14], [1, 0, 3, 5, 8], [0, 0, 1, 4, 11]][index], count = counts.reduce((a, b) => a + b, 0);
  return { summary: { count, average: Math.round(counts.reduce((sum, n, star) => sum + n * (star + 1), 0) / count * 10) / 10, distribution: Object.fromEntries(counts.map((n, star) => [String(star + 1), n])) },
    items: [{ id: `sample-${index}`, product_id: product.id, rating: 5, title: "Sample review headline", body: "Sample text: what a customer wrote about taste, freshness and how they cooked it.", author: "Sample customer", verified_purchase: true, created_at: "2026-12-01T00:00:00Z", reply: "", status: "approved" }], page: 1, page_size: 10, total: count };
}
