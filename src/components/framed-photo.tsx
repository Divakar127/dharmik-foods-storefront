"use client";
import { getImageProps } from "next/image";
import { useState, type ComponentProps } from "react";
import { canOptimize, isScenePhoto, localImage } from "../shared/image-folders";
import { OptimizedImage } from "./optimized-image";
import "./framed-photo.css";

const isIllustration = (src: string) => /\.svg$/i.test(src);

/** A thumbnail of the same upload, a kilobyte or so. The optimizer makes it on demand, so nothing extra is ever stored. */
export function packBackdrop(src: string) {
  if (isScenePhoto(src) || isIllustration(src) || !canOptimize(src)) return null;
  return getImageProps({ src: localImage(src), alt: "", width: 64, height: 64, quality: 75 }).props.src;
}

/**
 * A product photo inside a frame of any shape. The frame must be positioned and clip its overflow.
 * Wide scenes and illustrations fill the frame, as before. A photo of the actual pack is always shown
 * whole, whatever the frame, with enough room around it that the card zooms never reach its edge. The
 * outermost sliver of a tiny thumbnail of the same photo is stretched over the space left at the sides,
 * so the photo's own background simply runs on to the edge of the frame.
 */
export function FramedPhoto({ className, onLoad, ...photo }: ComponentProps<typeof OptimizedImage>) {
  // Uploads are nearly always square; the real shape is known once the photo has loaded.
  const [shape, setShape] = useState({ src: "", ratio: 1 });
  if (isScenePhoto(photo.src) || isIllustration(photo.src)) return <OptimizedImage className={className} onLoad={onLoad} {...photo} />;
  const backdrop = packBackdrop(photo.src), ratio = shape.src === photo.src ? shape.ratio : 1;
  return <span className={`pack-photo${ratio > 1.7 ? " is-wide" : ""}${className ? ` ${className}` : ""}`}
    style={{ ["--pack-ratio" as string]: ratio, ...(backdrop && { ["--pack-edges" as string]: `url("${backdrop}")` }) }}>
    <OptimizedImage {...photo} className="pack-photo-main" onLoad={event => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth && naturalHeight) setShape({ src: photo.src, ratio: naturalWidth / naturalHeight });
      onLoad?.(event);
    }} />
  </span>;
}
