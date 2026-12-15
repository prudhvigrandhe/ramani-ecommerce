
import type { MetadataRoute } from "next";

const baseUrl = "https://www.ramaniethnics.in";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/api/",
        "/checkout/",
        "/cart/",
        "/wishlist/",
        "/orders/",
        "/order-success/",
        "/payment/",
        "/test/",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
