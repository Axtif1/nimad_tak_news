import { AboutClient } from "@/components/AboutClient";
import { readNews, readSiteConfig } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const site = await readSiteConfig();
  return {
    title: `About — ${site.name} (${site.nameHindi})`,
    description: `About ${site.name} (${site.nameHindi}) — ${site.tagline}. Editor: ${site.editor}.`
  };
}

export default async function AboutPage() {
  const news = await readNews();
  return <AboutClient breakingNews={news} />;
}
