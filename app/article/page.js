import { ArticleClient } from "@/components/ArticleClient";
import { readNews, readSiteConfig } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const id = typeof params?.id === "string" ? params.id : "";
  const [site, news] = await Promise.all([readSiteConfig(), readNews()]);
  const article = id ? news.find((a) => String(a.id) === String(id)) : news[0];
  if (!article) {
    return { title: `Not Found — ${site.name}` };
  }
  return {
    title: `${article.title} — ${site.name}`,
    description: article.summary
  };
}

export default async function ArticlePage({ searchParams }) {
  const params = await searchParams;
  const id = typeof params?.id === "string" ? params.id : "";
  const news = await readNews();
  const article = id ? news.find((a) => String(a.id) === String(id)) : news[0];
  const related = article ? news.filter((a) => a.id !== article.id).slice(0, 3) : [];

  return (
    <ArticleClient
      article={article || null}
      relatedStories={related}
      breakingNews={news}
      missingId={id}
    />
  );
}
