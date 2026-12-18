import type { MetadataRoute } from "next";
import { SITE_INDEXABLE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  if (!SITE_INDEXABLE) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return { rules: { userAgent: "*", allow: "/", disallow: ["/app", "/api", "/auth", "/set-password"] } };
}
