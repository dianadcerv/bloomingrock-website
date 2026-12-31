import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/about",
    "/capabilities",
    "/make-ai-stick",
    "/make-ai-stick/why-setups-gather-dust",
    "/product",
    "/waitlist",
    "/start-here",
    "/quotes-stall",
    "/look",
    "/chicago-shops",
    "/pre-quote-checklist",
  ];

  return routes.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
}
