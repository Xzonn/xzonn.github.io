import { globSync, readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { load } from "cheerio";
import matter from "gray-matter";
import { Liquid } from "liquidjs";
import { parse } from "yaml";
import { renderMarkdown } from "./markdown.ts";
import { site, imageUrl, type Heading } from "./page.ts";
export { site, imageUrl, search, timestamp } from "./page.ts";
export const environment = process.env.NODE_ENV === "development" ? "development" : "production";

export type Language = "zh-cn" | "en";
type Link = [string, string];
type FrontMatter = {
  title?: string;
  title_zh?: string;
  info?: string;
  date?: string;
  last_modified_at?: string;
  tags?: string | string[];
  head_image?: string;
  head_image_width?: number;
  head_image_height?: number;
  head_image_shown?: boolean;
  lang?: Language;
  license?: "by-nc-sa" | "by-nc";
  class?: string;
  layout?: string;
  permalink?: string;
  destination?: string;
  sitemap?: boolean;
  i18n?: boolean;
  i18n_en?: string;
  i18n_zh?: string;
  no_comment?: boolean;
  no_date?: boolean;
  no_list?: boolean;
  no_sidenav?: boolean;
  published?: boolean;
  css?: string;
  base_css?: string;
  js?: string | number;
  base_js?: string | number;
  math?: boolean;
  math_without_chem?: boolean;
  math_without_menu?: boolean;
  math_without_cache?: boolean;
  logs?: string[];
  references?: Link[];
  links?: Link[];
  wechat_link?: string;
};

export type Page = FrontMatter & {
  source: string;
  url: string;
  outputPath: string;
  lang: Language;
  tags: string[];
  isPost: boolean;
  html: string;
  environment: string;
  headings: Heading[];
  footnotes: string[];
  date?: string;
  last_modified_at?: string;
};

export type SiteContent = Awaited<ReturnType<typeof loadContent>>;
export type Translations = Record<Language, Record<string, string>>;

export function summary(page: Page) {
  if (page.info) return page.info;
  const text = load(page.html, {}, false).root().text().replaceAll("$", "");
  return text.length > 200 ? `${text.slice(0, 198)}……` : text;
}

function readSource(source: string) {
  const file = matter(readFileSync(source, "utf8"), { engines: { yaml: (value) => parse(value) } });
  const data: FrontMatter = file.data;
  const isEnglish = source.startsWith("_en/");
  const slug = basename(source, extname(source)).replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const isPost = source.startsWith("_posts/") || (isEnglish && extname(source) === ".md");
  const directory = isEnglish ? "/posts/en/" : isPost ? "/posts/" : "/";
  const url = data.permalink ?? (source === "index.html" ? "/" : `${directory}${slug}.html`);
  const outputPath = url.endsWith("/") ? `${url}index.html` : url;
  const lang = data.lang ?? (isEnglish ? "en" : "zh-cn");
  const date = data.date ?? (isPost ? `${basename(source).slice(0, 10)} 00:00` : undefined);
  const tags = typeof data.tags === "string" ? data.tags.split(/\s+/) : (data.tags ?? []);
  const page: Page = {
    license: "by-nc-sa", head_image_width: 1280, head_image_height: 720, head_image_shown: true,
    ...data, date, tags, lang, source, url, outputPath, isPost, html: "", environment, headings: [], footnotes: [],
  };
  return { page, body: file.content };
}

export async function loadContent() {
  const sources = globSync(["_posts/**/*.md", "_en/**/*.{md,html}"])
    .map((source) => source.replaceAll("\\", "/"))
    .filter((source) => !source.endsWith(".draft.md"));
  const standalone = ["index.html", "posts.html", "search.html", "404.md", "xzonn.md", "study.html", "study_post.html"];
  const documents = [...sources, ...standalone].map(readSource).filter(({ page }) => page.published !== false);
  const paths = new Map(documents.map(({ page }) => [page.source, page.url]));
  const translations: Translations = {
    "zh-cn": parse(readFileSync("_i18n/zh-cn.yml", "utf8")),
    "en": parse(readFileSync("_i18n/en.yml", "utf8")),
  };
  const liquid = new Liquid({ root: "_includes", jekyllInclude: true, timezoneOffset: "+08:00" });
  const dateFilter = liquid.filters.date;
  if (typeof dateFilter !== "function") throw new TypeError("Liquid date filter is missing");
  liquid.registerFilter("date", function (value, format, timezoneOffset) {
    const pattern = typeof format === "string" ? format.replaceAll("%F", "%Y-%m-%d").replaceAll("%T", "%H:%M:%S") : format;
    return dateFilter.call(this, value, pattern, timezoneOffset);
  });
  liquid.registerFilter("image_cdn", imageUrl);
  liquid.registerFilter("relative_url", (path: string) => `/${path.replace(/^\/+/, "")}`);
  liquid.registerTag("link", {
    parse(token) { this.path = token.args; },
    render() {
      const url = paths.get(this.path);
      if (!url) throw new Error(`Unknown article: ${this.path}`);
      return url;
    },
  });
  liquid.registerTag("t", {
    parse(token) { this.key = token.args; },
    render(context) {
      const lang = context.get(["page", "lang"]) as Language;
      return translations[lang][this.key];
    },
  });
  liquid.registerTag("translate", liquid.tags.t);

  const pages = await Promise.all(documents.map(async ({ page, body }) => {
    if (page.layout === "redirect") return page;
    const html = await liquid.parseAndRender(body, { site, page, jekyll: { environment } });
    page.html = page.source.endsWith(".md") ? renderMarkdown(html, page.math ?? false) : html;
    const $ = load(page.html, {}, false);
    $("img[src]").attr("src", (_index, src) => imageUrl(src)!);
    $("span.footnote").each((index, element) => {
      const number = index + 1;
      page.footnotes.push($(element).html() ?? "");
      $(element).replaceWith(
        `<a class="footnote-icon" id="footnote-ref-${number}" href="#footnote-${number}">${number}</a>`,
      );
    });
    page.html = $.html();
    const parents: Heading[] = [];
    $("h1[id], h2[id], h3[id], h4[id]").not(".no_toc").each((_index, element) => {
      const { id } = element.attribs;
      if (!id) return;
      const heading: Heading = { id, title: $(element).text(), level: Number(element.name[1]), children: [] };
      while (parents.length && parents.at(-1)!.level >= heading.level) parents.pop();
      (parents.at(-1)?.children ?? page.headings).push(heading);
      parents.push(heading);
    });
    return page;
  }));
  const posts = pages.filter((page) => page.isPost).sort((a, b) => b.date!.localeCompare(a.date!));
  return { pages, posts, translations };
}
