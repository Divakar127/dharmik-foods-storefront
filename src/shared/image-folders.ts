// Public image folders the Next image optimizer may resize. Shared by next.config.ts
// (which allows them) and OptimizedImage (which only optimizes paths inside them, so
// an image anywhere else is shown unoptimized instead of failing).
export const optimizedImageFolders = ["media", "uploads", "food", "campaigns", "families", "varieties", "brand", "about", "departments", "packs"] as const;

// Our own public upload container. Product photos live here at up to 2000px, so
// without resizing every small card would download the full original. They are shown
// through /uploads (src/app/uploads), which the optimizer can read like a local folder.
export const uploadedImagesUrl = "https://dharmikfoodsuploads.blob.core.windows.net/dharmik-foods-media/";
export const localImage = (src: string) => src.startsWith(uploadedImagesUrl) ? `/uploads/${src.slice(uploadedImagesUrl.length)}` : src;

export function inOptimizedFolder(src: string) {
  return optimizedImageFolders.some(folder => src.startsWith(`/${folder}/`));
}

// Bundled ingredient and category photos are wide scenes that may be cropped to fill a
// frame. Everything else is a photo of the actual pack, which must always show whole.
const sceneFolders = ["/varieties/", "/food/", "/campaigns/", "/families/", "/departments/"];
export const isScenePhoto = (src: string) => !src.endsWith(".svg") && sceneFolders.some(folder => src.startsWith(folder));

// Storefront images go through Next's optimizer, which serves a resized WebP that
// fits the visitor's screen instead of the full original upload. Images that the
// optimizer must not or cannot handle are passed through unchanged: external
// HTTPS links entered in the warehouse, and SVG illustrations.
export function canOptimize(src: string) {
  return inOptimizedFolder(localImage(src)) && !src.includes("?") && !/\.svg$/i.test(src);
}
