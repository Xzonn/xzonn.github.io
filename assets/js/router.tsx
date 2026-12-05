import { useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider, ScrollRestoration, useLoaderData, useLocation, useNavigate } from "react-router";
import { renderTypography } from "@xzonn/han-css";
import { PageBody } from "../../_layouts/default.tsx";
import { PageView } from "../../_layouts/page.tsx";
import type { NavigationData, PageData } from "../../_plugins/page.ts";

const modules = {
  posts: () => import("./posts.tsx"),
  search: () => import("./search.ts"),
  "404": () => import("./404.ts"),
};
type ModuleName = keyof typeof modules;
let mathLoaded: Promise<void>;

async function renderMath(data: PageData, signal: AbortSignal) {
  if (!data.page.math) {
    renderTypography(document.body);
    window.mathjaxRendered = true;
    return;
  }
  mathLoaded ??= new Promise<void>((resolve, reject) => {
    const config = document.createElement("script");
    config.type = "text/x-mathjax-config";
    config.textContent = 'MathJax.Hub.Config({skipStartupTypeset:true,TeX:{extensions:["[mhchem]/mhchem.js"]}});MathJax.Ajax.config.path.mhchem="https://cdn.jsdelivr.net/npm/mathjax-mhchem@3.3.2";';
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/mathjax@2.7.5/MathJax.js?config=TeX-AMS_SVG";
    script.integrity = "sha256-nvJJv9wWKEm88qvoQl9ekL2J+k/RWIsaSScxxlsrv8k=";
    script.crossOrigin = "anonymous";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("MathJax could not be loaded"));
    document.head.append(config, script);
  });
  await mathLoaded;
  if (signal.aborted) return;
  const math = window.MathJax!;
  math.Hub.Config({
    tex2jax: { inlineMath: [["$", "$"], ["\\(", "\\)"]], displayMath: [["$$", "$$"], ["\\[", "\\]"]], processEscapes: true },
    showMathMenu: !data.page.math_without_menu,
    SVG: { scale: 94.3, blacker: 0, font: "STIX-Web", undefinedFamily: "SongTi", useFontCache: !data.page.math_without_cache, useGlobalCache: !data.page.math_without_cache },
    "HTML-CSS": { scale: 100 / 1.2, blacker: 0, webFont: "STIX-Web", undefinedFamily: "SongTi" },
  });
  await new Promise<void>((resolve) => math.Hub.Queue(() => {
    if (signal.aborted) return resolve();
    const element = document.getElementById("site-page")!;
    math.Hub.Queue(["Typeset", math.Hub, element], () => {
      if (!signal.aborted) {
        const notice = element.querySelector(".xz-info-math");
        const text = notice?.querySelector("p");
        if (text) text.textContent = data.translations[data.page.lang]["mathjax-render-finished"];
        renderTypography(document.body);
        window.mathjaxRendered = true;
      }
      resolve();
    });
  }));
}

function updateMetadata({ page, translations, assets }: PageData) {
  const t = translations[page.lang];
  document.title = `${page.title ? `${page.title} - ` : ""}${t["site-name"]}`;
  document.documentElement.lang = page.lang;
  document.body.lang = page.lang;
  document.body.className = page.class ?? "";
  document.querySelector('meta[name="description"]')!.setAttribute("content", `${page.title} - ${t["from-site-name"]}`);
  document.querySelector('meta[name="keywords"]')!.setAttribute("content", ["Xzonn", ...page.tags].join(","));
  document.querySelector('link[hreflang]')?.remove();
  if (page.i18n) {
    const alternate = document.createElement("link");
    alternate.rel = "alternate";
    alternate.hreflang = page.lang === "en" ? "zh-CN" : "en";
    alternate.href = page.lang === "en" ? page.i18n_zh ?? page.url.replace("/posts/en/", "/posts/")
      : page.i18n_en ?? page.url.replace("/posts/", "/posts/en/");
    document.head.append(alternate);
  }
  const css = [assets["assets/css/style.scss"], ...`${page.base_css ?? ""} ${page.css ?? ""}`.trim()
    .split(/\s+/).filter(Boolean).map((name) => assets[`assets/css/${name}.scss`])];
  document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]').forEach((link) => {
    if (!css.includes(link.getAttribute("href")!)) link.remove();
  });
  css.forEach((href) => {
    if (Array.from(document.styleSheets).some((sheet) => sheet.href === new URL(href, location.href).href)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.append(link);
  });
}

export function startRouter(initializePage: (signal: AbortSignal) => void) {
  const { routes, initial }: NavigationData = JSON.parse(document.getElementById("site-navigation")!.textContent!);
  routes[window.location.pathname] ??= routes[initial.page.url];
  const canonical = (pathname: string) => routes[pathname];
  const scripts = (data: PageData) => `${data.page.base_js ?? ""} ${data.page.js ?? ""}`.trim().split(/\s+/).filter(Boolean) as ModuleName[];

  function RoutePage() {
    const data = useLoaderData<PageData>();
    const location = useLocation();
    const navigate = useNavigate();
    const previousUrl = useRef(location.pathname + location.search);
    useLayoutEffect(() => {
      updateMetadata(data);
      const controller = new AbortController();
      const { signal } = controller;
      initializePage(signal);
      window.mathjaxRendered = false;
      const position = router.state.restoreScrollPosition;
      const initializers = scripts(data).map(async (name) => {
        const module = await modules[name]();
        if (!signal.aborted) await module.initialize(signal, navigate);
      });
      const comments = document.querySelector<HTMLElement>("[data-giscus]");
      if (comments) {
        const script = document.createElement("script");
        script.src = "https://giscus.xzonn.top/client.js";
        for (const attribute of comments.attributes) if (attribute.name !== "data-giscus") script.setAttribute(attribute.name, attribute.value);
        script.crossOrigin = "anonymous";
        script.async = true;
        comments.append(script);
      }
      void Promise.all(initializers).then(async () => {
        if (signal.aborted) return;
        await renderMath(data, signal);
        if (signal.aborted) return;
        if (typeof position === "number") window.scrollTo(0, position);
        else if (router.state.location.hash) document.getElementById(decodeURIComponent(router.state.location.hash.slice(1)))?.scrollIntoView();
      });
      return () => {
        controller.abort();
        window.MathJax?.Hub?.getAllJax().forEach((jax) => jax.Remove());
      };
    }, [data, navigate]);
    useEffect(() => {
      window.dispatchEvent(new Event("site:location"));
      if (location.hash && typeof router.state.restoreScrollPosition !== "number") {
        document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
      }
      const url = location.pathname + location.search;
      if (url !== previousUrl.current && data.page.environment === "production") {
        (window._hmt ??= []).push(["_trackPageview", url]);
      }
      previousUrl.current = url;
    }, [location.key, location.hash, location.pathname, location.search, data.page.environment]);
    const view = ["posts.html", "_en/posts.html", "search.html", "_en/search.html"].includes(data.page.source)
      ? <PageView {...data} tag={decodeURIComponent(location.hash.slice(1))} /> : undefined;
    return <>
      <PageBody key={data.page.url} page={data.page} translations={data.translations} assets={data.assets}>{view}</PageBody>
      <ScrollRestoration />
    </>;
  }

  const router = createBrowserRouter([{
    id: "page", path: "*", Component: RoutePage,
    loader: async ({ request }) => {
      const url = new URL(request.url);
      const response = await fetch(canonical(url.pathname), { signal: request.signal, cache: "no-cache" });
      if (!response.ok) throw new Response(response.statusText, { status: response.status });
      const data: PageData = await response.json();
      await Promise.all(scripts(data).map((name) => modules[name]()));
      return data;
    },
    shouldRevalidate: ({ currentUrl, nextUrl }) => canonical(currentUrl.pathname) !== canonical(nextUrl.pathname),
  }], { hydrationData: { loaderData: { page: initial } } });

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || !canonical(url.pathname)) return;
    event.preventDefault();
    void router.navigate(url.pathname + url.search + url.hash);
  });
  createRoot(document.getElementById("site-page")!).render(<RouterProvider router={router} />);
}
