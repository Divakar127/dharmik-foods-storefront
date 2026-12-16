// Public address of the storefront, used for canonical links, share previews
// (Open Graph) and the sitemap. Set SITE_URL when the store moves to its own domain.
export const siteUrl = (process.env.SITE_URL || "https://dharmik-foods-store.azurewebsites.net").replace(/\/+$/, "");
export const siteName = "Dharmik Foods";
export const defaultShareImage = { url: "/og/dharmik-foods.jpg", width: 1200, height: 630, alt: "Dharmik Foods: traditional foods and pantry essentials" };

// Absolute URL for a public image path, for share previews and structured data.
export function absoluteUrl(path: string) {
  return /^https?:\/\//i.test(path) ? path : `${siteUrl}${path.startsWith("/") ? "" : "/"}${path}`;
}
