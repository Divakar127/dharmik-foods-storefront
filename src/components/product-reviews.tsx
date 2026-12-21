"use client";
import { useEffect, useState, type FormEvent } from "react";
import type { Review, ReviewPage } from "../shared/commerce";
import { shopRequest, useCommerce } from "./commerce";
import { useSignIn } from "./sign-in-dialog";

export function Stars({ value, size = 14, label }: { value: number; size?: number; label?: string }) {
  const percent = Math.max(0, Math.min(100, (value / 5) * 100));
  return <span className="stars" role="img" aria-label={label ?? `${value.toFixed(1)} out of 5 stars`} style={{ fontSize: size }}>
    <span className="stars-empty" aria-hidden="true">★★★★★</span><span className="stars-full" aria-hidden="true" style={{ width: `${percent}%` }}>★★★★★</span>
  </span>;
}

export function RatingBadge({ average, count }: { average?: number | null; count?: number }) {
  if (!average || !count) return null;
  return <span className="rating-badge"><Stars value={average} size={12}/><small>{average.toFixed(1)} ({count})</small></span>;
}

function ReviewForm({ productId, existing, onSaved }: { productId: number; existing: Review | null; onSaved: (review: Review) => void }) {
  const [rating, setRating] = useState(existing?.rating || 0), [title, setTitle] = useState(existing?.title || ""), [body, setBody] = useState(existing?.body || "");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!rating) { setError("Choose a star rating."); return; }
    setBusy(true); setError("");
    try { onSaved(await shopRequest<Review>(`products/${productId}/reviews/me`, { method: "PUT", body: JSON.stringify({ rating, title, body }) })); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  return <form className="review-form commerce-form" onSubmit={save}>
    <fieldset className="star-picker" disabled={busy}><legend>Your rating</legend>{[1, 2, 3, 4, 5].map(n => <label key={n} className={n <= rating ? "is-on" : undefined}><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)}/><span aria-hidden="true">★</span><span className="sr-only">{n} star{n > 1 ? "s" : ""}</span></label>)}</fieldset>
    <label>Headline <span className="muted">(optional)</span><input maxLength={100} value={title} onChange={e => setTitle(e.target.value)} disabled={busy}/></label>
    <label>Your review <span className="muted">(optional)</span><textarea rows={4} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} disabled={busy} placeholder="Taste, freshness, packaging, how you cooked it…"/></label>
    {error && <p className="commerce-alert" role="alert">{error}</p>}
    <button className="button" disabled={busy}>{busy ? "Sending…" : existing ? "Update review" : "Submit review"}</button>
    <p className="fine-print">Reviews are published after a quick check. Only customers who received this product can review it.</p>
  </form>;
}

/** Ratings summary, published reviews and (for customers who received it) a review form. */
export function ProductReviews({ productId }: { productId: number }) {
  const { user } = useCommerce();
  const { openSignIn } = useSignIn();
  const [data, setData] = useState<ReviewPage | null>(null), [sort, setSort] = useState("recent"), [page, setPage] = useState(1);
  const [mine, setMine] = useState<{ eligible: boolean; review: Review | null } | null>(null), [writing, setWriting] = useState(false);
  useEffect(() => { shopRequest<ReviewPage>(`products/${productId}/reviews?sort=${sort}&page=${page}`).then(setData).catch(() => setData(null)); }, [productId, sort, page]);
  useEffect(() => { if (user) shopRequest<{ eligible: boolean; review: Review | null }>(`products/${productId}/reviews/me`).then(setMine).catch(() => setMine(null)); else setMine(null); }, [productId, user]);
  const summary = data?.summary;
  const pages = data ? Math.ceil(data.total / data.page_size) : 0;
  return <section id="reviews" className="product-reviews" aria-labelledby="reviews-title">
    <div className="reviews-head"><div><p className="eyebrow">FROM OUR CUSTOMERS</p><h2 id="reviews-title">Ratings &amp; reviews</h2></div>
      {summary && summary.count > 0 && <div className="reviews-summary"><strong>{summary.average?.toFixed(1)}</strong><Stars value={summary.average || 0} size={18}/><small>{summary.count} verified {summary.count === 1 ? "review" : "reviews"}</small></div>}</div>
    {summary && summary.count > 0 && <ul className="rating-bars" aria-label="Rating distribution">{[5, 4, 3, 2, 1].map(n => { const count = summary.distribution[String(n)] || 0; return <li key={n}><span>{n} ★</span><span className="bar"><span style={{ width: `${summary.count ? (count / summary.count) * 100 : 0}%` }}/></span><small>{count}</small></li>; })}</ul>}
    <div className="review-cta">
      {!user ? <p className="muted">Bought this? <button type="button" className="text-link" onClick={openSignIn}>Sign in</button> to review it.</p>
        : mine?.review && !writing ? <p className="muted">Your review ({mine.review.rating}★) is {mine.review.status === "approved" ? "published" : mine.review.status === "pending" ? "waiting for a quick check" : "not published"}. <button type="button" className="text-link" onClick={() => setWriting(true)}>Edit</button></p>
        : mine?.eligible && !writing ? <button type="button" className="quiet-button" onClick={() => setWriting(true)}>Write a review</button>
        : mine && !mine.eligible ? <p className="muted">You can review this after it's delivered to you.</p> : null}
      {writing && <ReviewForm productId={productId} existing={mine?.review || null} onSaved={review => { setMine({ eligible: true, review }); setWriting(false); }}/>}
    </div>
    {data && data.items.length > 0 ? <>
      <div className="reviews-sort"><label>Sort by <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}><option value="recent">Most recent</option><option value="highest">Highest rated</option><option value="lowest">Lowest rated</option></select></label></div>
      <ul className="review-list">{data.items.map(review => <li key={review.id}><div className="review-meta"><Stars value={review.rating}/><strong>{review.title || `${review.rating} out of 5`}</strong></div>
        <small>{review.author} · Verified purchase · {new Date(review.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</small>
        {review.body && <p>{review.body}</p>}{review.reply && <blockquote className="review-reply"><strong>Dharmik Foods replied</strong><p>{review.reply}</p></blockquote>}</li>)}</ul>
      {pages > 1 && <div className="review-pages"><button type="button" className="quiet-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Newer</button><span>Page {page} of {pages}</span><button type="button" className="quiet-button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Older →</button></div>}
    </> : data && <p className="muted">No reviews yet. Customers who receive this product can be the first to rate it.</p>}
  </section>;
}
