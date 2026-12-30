import { HighlightMark } from "../shared/highlight-icon";
import { topHighlights, type Highlight } from "../shared/product-highlights";
import "./product-highlights.css";

/** The most important points as round icons beside the price. They lead to the full list. */
export function HighlightStrip({ good, care }: { good: Highlight[]; care: Highlight[] }) {
  const top = topHighlights(good, care);
  if (!top.good.length && !top.care.length) return null;
  const item = (tone: "good" | "care") => (point: Highlight) => <li key={point.id} data-tone={tone}><a href="#good-to-know"><i><HighlightMark icon={point.icon} /></i><span>{point.short}</span></a></li>;
  return <ul className="hl-strip" aria-label="Highlights">{top.good.map(item("good"))}{top.care.map(item("care"))}</ul>;
}

function Points({ points, tone, title }: { points: Highlight[]; tone: "good" | "care"; title: string }) {
  if (!points.length) return null;
  return <section className="hl-group" data-tone={tone} aria-labelledby={`hl-${tone}`}>
    <h2 id={`hl-${tone}`}>{title}</h2>
    <ul>{points.map(point => <li key={point.id}><i><HighlightMark icon={point.icon} size={20} /></i><div><strong>{point.title}</strong>{point.detail && <p>{point.detail}</p>}</div></li>)}</ul>
  </section>;
}

export function ProductHighlights({ good, care, food }: { good: Highlight[]; care: Highlight[]; food: boolean }) {
  if (!good.length && !care.length) return null;
  return <div className="hl" id="good-to-know">
    <Points points={good} tone="good" title="Good to know" />
    <Points points={care} tone="care" title={food ? "Who should be careful" : "Take care"} />
  </div>;
}
