"use client";
import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { canOptimize, localImage } from "../shared/image-folders";
import "./photo-loader.css";

type Props = Omit<ImageProps, "src" | "alt" | "ref"> & { src: string; alt: string };

/** Any photo on the site: resized to fit the screen, with the logo loader in its place until it arrives. */
export function OptimizedImage({ src, unoptimized, onLoad, ...props }: Props) {
  const image = useRef<HTMLImageElement>(null);
  // The photo that has finished, whether it loaded or failed; a new src is waiting again by itself.
  const [finished, setFinished] = useState<string | null>(null);
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const fail = () => setFinished(src);
    // It may have failed before this ran. (next/image's own onError would restart every photo to find out.)
    if (element.complete && element.currentSrc && !element.naturalWidth) fail();
    element.addEventListener("error", fail);
    return () => element.removeEventListener("error", fail);
  }, [src]);
  const resize = canOptimize(src);
  return <Image {...props} ref={image} src={resize ? localImage(src) : src} unoptimized={unoptimized || !resize} data-waiting={finished === src ? undefined : ""} onLoad={event => { setFinished(src); onLoad?.(event); }} />;
}
