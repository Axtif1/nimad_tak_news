import { HomeClient } from "@/components/HomeClient";
import { readNews } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const news = await readNews();
  const params = await searchParams;
  const initialQuery = typeof params?.q === "string" ? params.q : "";
  return <HomeClient news={news} initialQuery={initialQuery} />;
}
