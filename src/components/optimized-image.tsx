import Image, { type ImageProps } from "next/image";
import { inOptimizedFolder } from "../shared/image-folders";

// Storefront images go through Next's optimizer, which serves a resized WebP that
// fits the visitor's screen instead of the full original upload. Images that the
// optimizer must not or cannot handle are passed through unchanged: external
// HTTPS links entered in the warehouse, and SVG illustrations.
export function canOptimize(src: string) {
  return inOptimizedFolder(src) && !src.includes("?") && !/\.svg$/i.test(src);
}

type Props = Omit<ImageProps, "src" | "alt"> & { src: string; alt: string };

export function OptimizedImage({ src, unoptimized, ...props }: Props) {
  return <Image {...props} src={src} unoptimized={unoptimized || !canOptimize(src)} />;
}
