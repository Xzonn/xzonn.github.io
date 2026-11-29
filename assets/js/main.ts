import { startRouter } from "./router.tsx";
import Modal from "bootstrap/js/dist/modal.js";
import Popover from "bootstrap/js/dist/popover.js";
import "bootstrap/js/dist/collapse.js";

type StorageValue = string | number | boolean;
declare global {
  interface Window {
    _hmt?: ["_trackPageview", string][];
    Han: (element: HTMLElement) => { render(): void };
    MathJax?: {
      Hub: { Config(options: object): void; Queue(...steps: unknown[]): void; getAllJax(): { Remove(): void }[] };
      Ajax: { config: { path: Record<string, string> } };
    };
    mathjaxRendered: boolean;
    windowScroll: () => void;
    xzLocalStorage: {
      get<T extends StorageValue>(key: string, defaultValue: T): T;
      set(key: string, value: StorageValue): void;
    };
  }
}

const preferences: Record<string, StorageValue> = JSON.parse(localStorage.getItem("xz-local-storage") ?? "{}");
window.xzLocalStorage = {
  get: (key, defaultValue) => (preferences[key] ?? defaultValue) as typeof defaultValue,
  set(key, value) {
    preferences[key] = value;
    localStorage.setItem("xz-local-storage", JSON.stringify(preferences));
  },
};
const customStyle = window.xzLocalStorage.get("custom-style", "");
if (customStyle) document.querySelector<HTMLStyleElement>("#xz-local-storage-style")?.sheet?.insertRule(customStyle);

export function initializePage(signal: AbortSignal) {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".xz-sidenav-list a.nav-link"));
  const headings = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  if (headings.length) {
    const observer = new IntersectionObserver(() => {
      const position = headings.findLastIndex((heading) => heading && heading.getBoundingClientRect().top <= innerHeight / 4);
      links.forEach((link) => link.classList.remove("active"));
      let entry = links[position]?.parentElement;
      while (entry?.classList.contains("nav-item")) {
        entry.querySelector(":scope > a")?.classList.add("active");
        entry = entry.parentElement?.parentElement ?? null;
      }
    });
    headings.forEach((heading) => { if (heading) observer.observe(heading); });
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  }

  document.querySelectorAll<HTMLTableElement>("article table").forEach((table, index) => {
    if (table.caption) {
      table.caption.classList.add("caption-table");
      table.caption.id ||= table.dataset.id ?? `table-${index + 1}`;
    }
    if (!table.matches("article > table:not(.no-table)")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "table-responsive";
    table.before(wrapper);
    wrapper.append(table);
  });

  for (const [items, references, prefix] of [
    [".caption-figure", "a.xref-figure", "图"], [".caption-table", "a.xref-table", "表"], [".list-endnote li", ".ref-endnote > a", ""],
  ]) {
    const numbers = new Map(Array.from(document.querySelectorAll(items)).map((item, index) => [item.id, index + 1]));
    document.querySelectorAll<HTMLAnchorElement>(references).forEach((link) => {
      const number = numbers.get(decodeURIComponent(link.hash.slice(1)));
      if (number !== undefined) link.textContent = `${prefix}${number}`;
    });
  }

  document.querySelectorAll<HTMLSpanElement>("span.footnote").forEach((footnote, index) => {
    const link = document.createElement("a");
    link.className = "footnote-icon";
    link.textContent = String(index + 1);
    link.href = "";
    link.addEventListener("click", (event) => event.preventDefault());
    footnote.classList.add("d-none", "d-print-inline");
    footnote.after(link);
    const popover = new Popover(link, { content: footnote.innerHTML, html: true, placement: "bottom", trigger: "focus" });
    signal.addEventListener("abort", () => {
      if (link.hasAttribute("aria-describedby")) {
        link.addEventListener("hidden.bs.popover", () => popover.dispose(), { once: true });
        popover.hide();
      } else popover.dispose();
    }, { once: true });
  });

  const nav = document.querySelector<HTMLElement>(".xz-footer-navtop")!;
  const article = document.querySelector<HTMLElement>(".xz-content-main")!;
  let timer: ReturnType<typeof setTimeout>;
  const fade = () => { nav.style.opacity = "0"; nav.style.visibility = "hidden"; };
  window.windowScroll = () => {
    nav.style.bottom = `${Math.max(innerHeight - article.getBoundingClientRect().bottom, 25)}px`;
    nav.style.opacity = "1";
    nav.style.visibility = "visible";
    clearTimeout(timer);
    timer = setTimeout(fade, 2000);
  };
  nav.style.transition = "opacity 0.2s, visibility 0.2s";
  nav.addEventListener("mouseenter", () => { clearTimeout(timer); nav.style.opacity = "1"; nav.style.visibility = "visible"; });
  nav.addEventListener("mouseleave", () => { timer = setTimeout(fade, 500); });
  document.querySelector(".xz-navtop")?.addEventListener("click", (event) => {
    event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.querySelector(".xz-navbottom")?.addEventListener("click", (event) => {
    event.preventDefault(); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  });
  window.addEventListener("scroll", window.windowScroll, { signal });
  signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  window.windowScroll();

  const dialog = document.querySelector<HTMLElement>(".xz-modal")!;
  const modal = new Modal(dialog);
  const preview = dialog.querySelector<HTMLElement>(".xz-modal-content")!;
  let modalState = "hidden";
  let trigger: HTMLAnchorElement;
  for (const state of ["show", "shown", "hide", "hidden"]) {
    dialog.addEventListener(`${state}.bs.modal`, () => {
      modalState = state;
      if (state === "shown" && signal.aborted) modal.hide();
      if (state === "hidden") {
        preview.replaceChildren();
        if (signal.aborted) modal.dispose();
        else trigger.focus({ preventScroll: true });
      }
    });
  }
  signal.addEventListener("abort", () => {
    if (modalState === "shown") modal.hide();
    else if (modalState === "hidden") modal.dispose();
  }, { once: true });
  document.querySelectorAll<HTMLAnchorElement>(".figure-link, .video-link").forEach((link) => {
    link.addEventListener("click", (event) => {
      const url = new URL(link.href);
      let media: HTMLVideoElement | HTMLImageElement | HTMLIFrameElement;
      if (/\.mp4$/i.test(url.pathname)) {
        const video = document.createElement("video");
        video.src = link.href;
        video.controls = true;
        video.autoplay = true;
        media = video;
      } else if (/\.(?:bmp|jpe?g|gif|png|webp)$/i.test(url.pathname)) {
        const image = document.createElement("img");
        image.src = link.href;
        media = image;
      } else if (url.hostname.endsWith("youtube.com") && url.pathname === "/watch" && url.searchParams.has("v")) {
        const iframe = document.createElement("iframe");
        const videoId = url.searchParams.get("v");
        url.searchParams.set("autoplay", "1");
        url.searchParams.set("controls", "1");
        iframe.src = `https://www.youtube.com/embed/${videoId}${url.search}`;
        iframe.className = "xz-modal-youtube";
        iframe.allow = "accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        media = iframe;
      } else return;
      event.preventDefault();
      preview.replaceChildren(media);
      trigger = link;
      modal.show(link);
    });
  });

  document.querySelectorAll<HTMLElement>("article div.highlight > pre").forEach((pre) => {
    const container = pre.parentElement!;
    const button = document.createElement("a");
    const english = document.documentElement.lang === "en";
    const label = english ? "Copy code" : "复制代码";
    button.href = "#";
    button.className = "button-copy";
    button.title = label;
    const icon = document.createElement("i");
    icon.className = "bi bi-copy";
    const text = document.createElement("span");
    text.textContent = label;
    button.append(icon, " ", text);
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      const lines = Array.from(pre.querySelectorAll(".code-line"));
      const source = lines.length ? lines.map((line) => line.textContent).join("\n") : pre.textContent;
      await navigator.clipboard.writeText(source);
      container.classList.add("copy-success");
      text.textContent = english ? "Copied!" : "已复制！";
      setTimeout(() => { container.classList.remove("copy-success"); text.textContent = label; }, 2000);
    });
    pre.before(button);
  });

}

startRouter(initializePage);
