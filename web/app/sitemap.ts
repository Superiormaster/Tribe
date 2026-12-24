import { MetadataRoute } from "next";

const baseUrl = "https://www.tribe-app.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    {
      url: baseUrl,
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/terms`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
  ];

  return pages.map((page) => ({
    ...page,
    lastModified: new Date(),
  }));
}