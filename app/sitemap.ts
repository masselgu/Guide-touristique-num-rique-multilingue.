import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"
  return [
    { url: `${origin}/fr`, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/en`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${origin}/ar`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
  ]
}
