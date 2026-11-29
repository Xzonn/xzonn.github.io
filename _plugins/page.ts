import type { Page, Translations } from "./content.ts";

export const site = {
  url: "https://xzonn.top",
  author: "Xzonn",
  image_cdn: process.env.NODE_ENV === "development"
    ? "https://images.www.localhost/github" : "https://images.xzonn.top/github",
  static_cdn: process.env.NODE_ENV === "development"
    ? "" : "https://cdn.jsdelivr.net/gh/Xzonn/xzonn.github.io@master",
};
export const search = { application: "ZVIOW9GL6U", index: "xzonn_top", key: "335c8667308137ed2d846141b842d730" };
export type Heading = { id: string; title: string; level: number; children: Heading[] };
export type Article = Pick<Page, "title" | "url" | "tags" | "lang" | "no_list" | "date" | "last_modified_at">;
export type Assets = Record<string, string>;
export type PageData = { page: Page; translations: Translations; posts: Article[]; assets: Assets };
export type NavigationData = { routes: Record<string, string>; initial: PageData };

export function imageUrl(src: string | undefined) {
  return src && !src.includes("/") ? `${site.image_cdn}/${src}` : src;
}

export function timestamp(date: string) {
  if (date.length === 10) return `${date}T00:00:00+08:00`;
  return `${date.replace(" ", "T")}:00+08:00`;
}
