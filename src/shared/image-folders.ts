// Public image folders the Next image optimizer may resize. Shared by next.config.ts
// (which allows them) and OptimizedImage (which only optimizes paths inside them, so
// an image anywhere else is shown unoptimized instead of failing).
export const optimizedImageFolders = ["media", "food", "campaigns", "families", "varieties", "brand", "about", "departments"] as const;

export function inOptimizedFolder(src: string) {
  return optimizedImageFolders.some(folder => src.startsWith(`/${folder}/`));
}
