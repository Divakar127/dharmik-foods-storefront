"use client";
import { useState } from "react";
import type { ProductVideo } from "../shared/product-guide";
import { FramedPhoto } from "./framed-photo";
import "./product-guide.css";

/** A video that loads nothing until it is played. YouTube is only contacted after the shopper presses play. */
export function GuideVideo({ video, fallback }: { video: ProductVideo; fallback: string }) {
  const [playing, setPlaying] = useState(false), title = video.title;
  return <figure className="pg-video"><div>{playing
    ? video.youtube_id
      ? <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtube_id)}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
      : <video src={video.url} aria-label={title} controls autoPlay playsInline />
    : <button type="button" aria-label={`Play ${title}`} onClick={() => setPlaying(true)}><FramedPhoto src={video.poster_url || fallback} alt="" width={800} height={800} sizes="(max-width: 760px) 92vw, 420px" quality={75} loading="lazy" /><i aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 4.500v15l13-7.500z" fill="currentColor" /></svg></i></button>}</div>
    <figcaption>{title}</figcaption></figure>;
}
