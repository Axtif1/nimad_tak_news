import "./globals.css";
import { SiteProvider } from "@/components/SiteProvider";
import { readSiteConfig } from "@/lib/storage";

export async function generateMetadata() {
  const site = await readSiteConfig();
  return {
    title: `${site.name} (${site.nameHindi}) — ${site.tagline}`,
    description: `${site.name} (${site.nameHindi}) — ${site.description}. Editor: ${site.editor} (${site.handle}).`
  };
}

export default async function RootLayout({ children }) {
  const site = await readSiteConfig();

  return (
    <html lang="hi" data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Noto+Serif+Devanagari:wght@600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,600&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="text-[15px] leading-[1.55] antialiased">
        <a
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[1000] focus:bg-[var(--ink-primary)] focus:text-[var(--bg-paper)] focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-[0.08em]"
          href="#main-content"
        >
          Skip to main content
        </a>
        <SiteProvider initialSite={site}>{children}</SiteProvider>
      </body>
    </html>
  );
}
