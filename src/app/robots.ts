import type { MetadataRoute } from "next";

// The app is private (every page also sends noindex). Crawlers may fetch pages so
// they can read that noindex; only the API is off limits.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" } };
}
