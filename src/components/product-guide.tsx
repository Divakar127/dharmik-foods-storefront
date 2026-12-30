import type { Product } from "../shared/catalog";
import { imageFor } from "../shared/catalog";
import { guideTopics, recipeFacts, type GuidePoint, type GuideTopic } from "../shared/product-guide";
import { FramedPhoto } from "./framed-photo";
import { GuideVideo } from "./guide-video";
import { Icon } from "./icons";
import "./product-guide.css";

/** One list of guidance. Where a point names its source, shoppers can open it. */
export function GuidePoints({ points, topic }: { points: GuidePoint[]; topic: GuideTopic }) {
  return <ul className="pg-points" data-topic={topic}>{points.map((point, index) => <li key={index}><Icon name={topic === "avoid" ? "close" : "check"} size={18} /><span>{point.text}{point.source && <small>Source: {point.source_url ? <a href={point.source_url} target="_blank" rel="noopener noreferrer">{point.source}</a> : point.source}</small>}</span></li>)}</ul>;
}

export const GuideNotice = () => <p className="pg-notice">General information, not medical advice. Ask your doctor about your own diet or condition.</p>;

/** Everything staff have approved for this product: guidance, recipes and videos. */
export function ProductGuideSection({ product }: { product: Product }) {
  const guide = product.guide;
  if (!guide) return null;
  const topics = guideTopics.filter(topic => guide[topic.id]?.length), recipes = guide.recipes || [], videos = guide.videos || [];
  return <div className="pg" id="guide">
    {topics.length > 0 && <section aria-labelledby="pg-title"><h2 id="pg-title">Health and everyday use</h2><div className="pg-topics">{topics.map(topic => <div key={topic.id}><h3>{topic.label}</h3><GuidePoints topic={topic.id} points={guide[topic.id]!} /></div>)}</div><GuideNotice /></section>}
    {recipes.length > 0 && <section id="recipes" aria-labelledby="pg-recipes"><h2 id="pg-recipes">Recipes to try</h2><div className="pg-recipes">{recipes.map((recipe, index) => <details key={index} name="recipe" open={recipes.length === 1 || undefined}>
      <summary><span className="pg-recipe-photo"><FramedPhoto src={recipe.image_url || imageFor(product)} alt="" width={300} height={300} sizes="104px" quality={75} loading="lazy" /></span><span><b>{recipe.title}</b>{recipe.summary && <span>{recipe.summary}</span>}{recipeFacts(recipe) && <small>{recipeFacts(recipe)}</small>}</span><Icon name="chevron-down" size={20} /></summary>
      <div className="pg-recipe"><div><h3>Ingredients</h3><ul>{recipe.ingredients?.map((line, at) => <li key={at}>{line}</li>)}</ul></div><div><h3>Steps</h3><ol>{recipe.steps?.map((line, at) => <li key={at}>{line}</li>)}</ol></div></div>
    </details>)}</div></section>}
    {videos.length > 0 && <section aria-labelledby="pg-videos"><h2 id="pg-videos">Watch</h2><div className="pg-videos">{videos.map((video, index) => <GuideVideo key={index} video={video} fallback={imageFor(product)} />)}</div></section>}
  </div>;
}
