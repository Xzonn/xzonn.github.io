import { algoliasearch } from "algoliasearch";
import { load } from "cheerio";
import { loadContent, search, type Page } from "./content.ts";

export function searchRecords(pages: Page[]) {
  return pages.filter((page) => !page.no_list && !["index.html", "posts.html", "search.html"].includes(page.source)).flatMap((page) => {
    const $ = load(page.html, {}, false);
    const headings: { level: number; title: string; id: string }[] = [];
    const records = $("h1, h2, h3, h4, h5, h6, figcaption, p, li").toArray().flatMap((element, index) => {
      const node = $(element);
      const content = node.text().replace(/\s+/g, " ").trim();
      if (/^h[1-6]$/.test(element.name)) {
        const level = Number(element.name[1]);
        while (headings.length && headings.at(-1)!.level >= level) headings.pop();
        headings.push({ level, title: content, id: node.attr("id") ?? "" });
        return [];
      }
      if (!content) return [];
      const anchor = node.attr("id") ?? headings.findLast((heading) => heading.id)?.id ?? "";
      return [{ objectID: `${page.url}:${index}`, url: page.url, anchor,
        title: page.title, lang: page.lang, tags: page.tags, headings: headings.map((heading) => heading.title),
        content: content.slice(0, 2000) }];
    });
    const footnoteHeading = page.lang === "en" ? "Footnotes" : "脚注";
    const footnoteRecords = page.footnotes.flatMap((note, index) => {
      const content = load(note, {}, false).root().text().replace(/\s+/g, " ").trim();
      if (!content) return [];
      const number = index + 1;
      return [{ objectID: `${page.url}:footnote-${number}`, url: page.url, anchor: `footnote-${number}`,
        title: page.title, lang: page.lang, tags: page.tags, headings: [footnoteHeading],
        content: content.slice(0, 2000) }];
    });
    return [...records, ...footnoteRecords];
  });
}

if (import.meta.main) {
  const key = process.env.ALGOLIA_API_KEY;
  if (!key) throw new Error("ALGOLIA_API_KEY is required");
  const { pages } = await loadContent();
  const client = algoliasearch(search.application, key);
  await client.replaceAllObjects({ indexName: search.index, objects: searchRecords(pages) });
}
