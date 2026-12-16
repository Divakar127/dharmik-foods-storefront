import type { MetadataRoute } from "next";
import { siteUrl } from "../lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Personal and transactional pages have no search value; landing and catalog pages stay open.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/cart", "/checkout", "/orders/", "/saved"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
