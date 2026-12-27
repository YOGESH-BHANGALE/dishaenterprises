import type { MetadataRoute } from "next";
import { getSiteUrl, isSupabasePublicConfigured } from "@/config/env";
import { categoryRepository } from "@/repositories/category.repository";
import { productRepository } from "@/repositories/product.repository";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const staticUrls: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/enquiry`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.6 },
    {
      url: `${baseUrl}/privacy-policy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  if (!isSupabasePublicConfigured()) {
    return staticUrls;
  }

  try {
    const [categories, productSlugs] = await Promise.all([
      categoryRepository.findActiveCategories(),
      productRepository.findAllActiveSlugs(),
    ]);

    const categoryUrls: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${baseUrl}/products/${cat.slug}`,
      lastModified: cat.updatedAt,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

    const productUrls: MetadataRoute.Sitemap = productSlugs.map((prod) => ({
      url: `${baseUrl}/products/${prod.slug}`,
      lastModified: prod.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticUrls, ...categoryUrls, ...productUrls];
  } catch {
    return staticUrls;
  }
}
