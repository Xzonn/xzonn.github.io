import { renderToStaticMarkup } from "react-dom/server";
import { Layout, Redirect } from "./_layouts/default.tsx";
import { PageView } from "./_layouts/page.tsx";
import type { PageData } from "./_plugins/page.ts";
import type { Manifest } from "vite";
import { imageUrl, site, summary, timestamp, type Page, type SiteContent } from "./_plugins/content.ts";
import { Feed } from "feed";
import { create } from "xmlbuilder2";

const endpoints = ["/pages.json", "/feed.xml", "/sitemap.xml", "/robots.txt"] as const;
type Endpoint = (typeof endpoints)[number];
type Output = Page | Endpoint | { json: Page };

export const data = {
  pagination: {
    data: "siteContent.pages",
    size: 1,
    alias: "output",
    before(pages: Page[]): Output[] {
      return [...pages, ...pages.filter((page) => !page.destination).map((json) => ({ json })), ...endpoints];
    },
  },
  permalink: ({ output }: { output: Output }) => typeof output === "string" ? output
    : "json" in output ? output.json.outputPath.replace(/\.html$/, ".json") : output.outputPath,
};

function renderEndpoint(endpoint: Endpoint, { pages, posts, translations }: SiteContent) {
  if (endpoint === "/robots.txt") return `Sitemap: ${site.url}/sitemap.xml\n`;
  const chinese = posts.filter((page) => page.lang === "zh-cn");
  if (endpoint === "/pages.json") {
    return JSON.stringify(chinese.map((page) => ({
      title: page.title, link: page.url, date: page.date, update: page.last_modified_at ?? "",
      head_image: imageUrl(page.head_image) ?? null, info: summary(page), wechat_link: page.wechat_link ?? null, tags: page.tags,
    })));
  }
  if (endpoint === "/feed.xml") {
    const link = `${site.url}/feed.xml`;
    const feed = new Feed({ title: translations["zh-cn"]["site-name"], id: link, link: `${site.url}/`,
      copyright: `© ${site.author}`, language: "zh-cn", feedLinks: { atom: link }, author: { name: site.author } });
    for (const page of chinese.slice(0, 10)) {
      const url = `${site.url}${page.url}`;
      const footnotes = page.footnotes.length ? `<section><hr/><h2>${translations[page.lang]["content-footnotes"]}</h2><ol>${
        page.footnotes.map((note, index) => `<li id="footnote-${index + 1}">${note} <a href="#footnote-ref-${index + 1}">↩</a></li>`).join("")
      }</ol></section>` : "";
      feed.addItem({ title: page.title!, id: url, link: url, content: `${page.html}${footnotes}`,
        date: new Date(timestamp(page.last_modified_at ?? page.date!)), published: new Date(timestamp(page.date!)),
        category: page.tags.map((name) => ({ name, term: name })) });
    }
    return feed.atom1();
  }
  const xml = create({ version: "1.0", encoding: "UTF-8" }).ele("urlset", { xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9" });
  for (const page of pages.filter((page) => page.sitemap !== false)) {
    const entry = xml.ele("url");
    entry.ele("loc").txt(`${site.url}${page.url}`);
    const date = page.last_modified_at ?? page.date;
    if (date) entry.ele("lastmod").txt(timestamp(date));
  }
  return xml.end();
}

export function render({ output, siteContent, siteAssets }: { output: Output; siteContent: SiteContent; siteAssets: Manifest }) {
  if (typeof output === "string") return renderEndpoint(output, siteContent);
  const page = "json" in output ? output.json : output;
  const payload: PageData = {
    page, translations: siteContent.translations,
    assets: Object.fromEntries(Object.entries(siteAssets).map(([source, entry]) => [source, `/${entry.file}`])),
    posts: ["posts.html", "_en/posts.html"].includes(page.source) ? siteContent.posts.map(({ title, url, tags, lang, no_list, date, last_modified_at }) =>
      ({ title, url, tags, lang, no_list, date, last_modified_at })) : [],
  };
  if ("json" in output) return JSON.stringify(payload);
  const routes = Object.fromEntries(siteContent.pages.filter((page) => !page.destination).flatMap((page) => {
    const data = page.outputPath.replace(/\.html$/, ".json");
    return [[page.url, data], [page.outputPath, data]];
  }));
  const view = ["posts.html", "_en/posts.html", "search.html", "_en/search.html"].includes(page.source) ? <PageView {...payload} /> : undefined;
  const node = output.destination ? <Redirect to={output.destination} />
    : <Layout page={output} translations={siteContent.translations} navigation={{ routes, initial: payload }}>{view}</Layout>;
  return `<!DOCTYPE html>\n${renderToStaticMarkup(node)}`;
}
