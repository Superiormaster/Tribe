import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",

      allow: "/",

      disallow: [
        "/api/",
        "/settings/",
        "/notifications/",
        "/messages/",
        "/chat/",
        "/admin/",
        "/main/",
      ],
    },

    sitemap: "https://www.tribe-app.app/sitemap.xml",
    host: "https://www.tribe-app.app",
  };
}