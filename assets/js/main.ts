import { autoUpdate, computePosition, flip, offset, shift } from "@floating-ui/dom";
import { Copy, createElement } from "lucide";
import { startRouter } from "./router.tsx";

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
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".xz-sidenav .xz-sidenav-list a"));
  const headings = links.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  if (headings.length) {
    const updateActive = () => {
      const position = headings.findLastIndex((heading) => heading && heading.getBoundingClientRect().top <= innerHeight / 4);
      links.forEach((link) => link.classList.remove("active"));
      let entry = links[position]?.parentElement;
      while (entry?.tagName === "LI") {
        entry.querySelector(":scope > a")?.classList.add("active");
        entry = entry.parentElement?.parentElement ?? null;
      }
    };
    const observer = new IntersectionObserver(updateActive);
    headings.forEach((heading) => { if (heading) observer.observe(heading); });
    window.addEventListener("scroll", updateActive, { passive: true, signal });
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
    updateActive();
  }

  const setTocCollapsed = (collapsed: boolean) => {
    if (collapsed) document.documentElement.dataset.tocCollapsed = "true";
    else delete document.documentElement.dataset.tocCollapsed;
    window.xzLocalStorage.set("toc-collapsed", collapsed);
  };
  document.querySelector(".xz-toc-collapse")?.addEventListener("click", () => setTocCollapsed(true), { signal });
  document.querySelector(".xz-toc-expand")?.addEventListener("click", () => setTocCollapsed(false), { signal });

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

  document.querySelectorAll<HTMLAnchorElement>('a.footnote-icon[href^="#footnote-"]').forEach((link) => {
    const targetId = link.getAttribute("href")?.slice(1);
    const body = targetId ? document.getElementById(targetId)?.querySelector<HTMLElement>(".xz-footnote-body") : null;
    if (!body) return;

    const popover = document.createElement("div");
    popover.className = "xz-footnote-popover";
    popover.setAttribute("popover", "auto");
    document.body.append(popover);

    let stopAutoUpdate: (() => void) | null = null;
    let wasOpenOnPointerDown = false;

    const updatePosition = () => {
      if (!popover.matches(":popover-open") || signal.aborted) return;
      const rect = link.getBoundingClientRect();
      const headerBottom = document.querySelector<HTMLElement>(".xz-header")?.getBoundingClientRect().bottom ?? 0;
      if (rect.bottom <= headerBottom || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) {
        popover.hidePopover();
        return;
      }
      void computePosition(link, popover, {
        strategy: "fixed",
        placement: "bottom",
        middleware: [
          offset(8),
          flip({ padding: { top: headerBottom + 8, bottom: 12, left: 12, right: 12 } }),
          shift({ padding: 12 }),
        ],
      }).then(({ x, y }) => {
        if (!popover.matches(":popover-open") || signal.aborted) return;
        popover.style.left = `${x}px`;
        popover.style.top = `${y}px`;
        popover.dataset.positioned = "true";
      });
    };

    const startTracking = () => {
      if (stopAutoUpdate) return;
      stopAutoUpdate = autoUpdate(link, popover, updatePosition);
    };

    const stopTracking = () => {
      stopAutoUpdate?.();
      stopAutoUpdate = null;
      delete popover.dataset.positioned;
    };

    popover.addEventListener("toggle", (event) => {
      if ((event as ToggleEvent).newState === "open") startTracking();
      else stopTracking();
    }, { signal });

    link.addEventListener("pointerdown", () => {
      wasOpenOnPointerDown = popover.matches(":popover-open");
    }, { signal });

    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (wasOpenOnPointerDown || popover.matches(":popover-open")) {
        wasOpenOnPointerDown = false;
        if (popover.matches(":popover-open")) popover.hidePopover();
        return;
      }
      popover.innerHTML = body.innerHTML;
      delete popover.dataset.positioned;
      popover.showPopover();
      startTracking();
    }, { signal });

    signal.addEventListener("abort", () => {
      stopTracking();
      if (popover.matches(":popover-open")) popover.hidePopover();
      popover.remove();
    }, { once: true });
  });

  const backToTop = document.querySelector<HTMLButtonElement>(".xz-back-to-top");
  window.windowScroll = () => {
    backToTop?.classList.toggle("visible", window.scrollY > window.innerHeight * 0.6);
  };
  backToTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, { signal });
  window.addEventListener("scroll", window.windowScroll, { passive: true, signal });
  window.windowScroll();

  const dialog = document.querySelector<HTMLDialogElement>(".xz-modal");
  const backdrop = dialog?.querySelector<HTMLElement>(".xz-modal-backdrop");
  const preview = dialog?.querySelector<HTMLElement>(".xz-modal-content");
  const closeButton = dialog?.querySelector<HTMLButtonElement>(".xz-modal-close");
  if (dialog && backdrop && preview && closeButton) {
    let trigger: HTMLAnchorElement | null = null;
    let activeSource: HTMLImageElement | null = null;
    let activeMedia: HTMLElement | null = null;
    let closing = false;
    const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const flipTransform = (target: HTMLElement, origin: HTMLImageElement | null) => {
      if (!origin) return null;
      const from = origin.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      if (!from.width || !from.height || !to.width || !to.height) return null;
      if (from.bottom < 0 || from.top > window.innerHeight || from.right < 0 || from.left > window.innerWidth) return null;
      const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      const dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      return `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    };

    const cleanup = () => {
      activeSource = null;
      activeMedia = null;
      closing = false;
      preview.replaceChildren();
      backdrop.getAnimations().forEach((anim) => anim.cancel());
      closeButton.getAnimations().forEach((anim) => anim.cancel());
      if (!signal.aborted) trigger?.focus({ preventScroll: true });
      trigger = null;
    };

    const closeModal = () => {
      if (closing || !dialog.open) return;
      if (reducedMotion() || !activeMedia) {
        dialog.close();
        return;
      }
      closing = true;
      const invert = flipTransform(activeMedia, activeSource);
      const mediaAnim = activeMedia.animate(
        invert
          ? [
              { transform: "translate(0, 0) scale(1, 1)", boxShadow: "0 16px 48px rgb(0 0 0 / 45%)" },
              { transform: invert, boxShadow: "0 0 0 rgb(0 0 0 / 0%)" },
            ]
          : [
              { opacity: 1, transform: "scale(1)" },
              { opacity: 0, transform: "scale(0.92)" },
            ],
        { duration: invert ? 270 : 210, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
      );
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "ease-in", fill: "forwards" });
      closeButton.animate(
        [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.85)" }],
        { duration: 180, easing: "ease-in", fill: "forwards" },
      );
      void mediaAnim.finished.catch(() => {}).finally(() => {
        if (dialog.open) dialog.close();
      });
    };

    closeButton.addEventListener("click", closeModal, { signal });
    backdrop.addEventListener("click", closeModal, { signal });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeModal();
    }, { signal });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeModal();
    }, { signal });
    dialog.addEventListener("close", cleanup, { signal });
    signal.addEventListener("abort", () => {
      if (dialog.open) dialog.close();
    }, { once: true });

    document.querySelectorAll<HTMLAnchorElement>(".figure-link, .video-link").forEach((link) => {
      link.addEventListener("click", (event) => {
        let href = link.href;
        let sourceImg = link.querySelector<HTMLImageElement>("img");
        const figure = link.closest("figure");
        if (!sourceImg && figure) {
          const imgs = Array.from(figure.querySelectorAll<HTMLImageElement>("img"));
          const figLinks = Array.from(figure.querySelectorAll<HTMLAnchorElement>("a.figure-link"));
          const hitIndex = imgs.findIndex((img) => {
            const rect = img.getBoundingClientRect();
            return event.clientX >= rect.left && event.clientX <= rect.right
              && event.clientY >= rect.top && event.clientY <= rect.bottom;
          });
          const index = hitIndex >= 0 ? hitIndex : Math.max(0, figLinks.indexOf(link));
          sourceImg = imgs[index] ?? imgs[0] ?? null;
          if (hitIndex >= 0 && figLinks[hitIndex]) href = figLinks[hitIndex].href;
        }

        const url = new URL(href);
        let media: HTMLVideoElement | HTMLImageElement | HTMLIFrameElement;
        if (/\.mp4$/i.test(url.pathname)) {
          const video = document.createElement("video");
          video.src = href;
          video.controls = true;
          video.autoplay = true;
          media = video;
          sourceImg = null;
        } else if (/\.(?:bmp|jpe?g|gif|png|webp|svg|avif)$/i.test(url.pathname)
          || (sourceImg !== null && (href === sourceImg.src || href === sourceImg.currentSrc))) {
          const image = document.createElement("img");
          if (sourceImg) {
            const w = sourceImg.naturalWidth || sourceImg.width;
            const h = sourceImg.naturalHeight || sourceImg.height;
            if (w > 0 && h > 0) {
              const maxW = Math.min(window.innerWidth * 0.92, 1080);
              const maxH = window.innerHeight * 0.88;
              const thumbRect = sourceImg.getBoundingClientRect();
              const fitScale = Math.min(maxW / w, maxH / h);
              const targetW = w * Math.min(fitScale, Math.max(1, thumbRect.width / w));
              image.style.width = `${targetW}px`;
              image.style.aspectRatio = `${w} / ${h}`;
            }
            const previewSrc = sourceImg.currentSrc || sourceImg.src;
            image.src = previewSrc || href;
            if (previewSrc && previewSrc !== href) {
              const full = new Image();
              full.src = href;
              void full.decode().then(() => {
                if (!image.isConnected || closing) return;
                image.src = href;
                if (full.naturalWidth > 0 && full.naturalHeight > 0) {
                  const maxW = Math.min(window.innerWidth * 0.92, 1080);
                  const maxH = window.innerHeight * 0.88;
                  const scale = Math.min(maxW / full.naturalWidth, maxH / full.naturalHeight, 1);
                  image.style.width = `${full.naturalWidth * scale}px`;
                  image.style.aspectRatio = `${full.naturalWidth} / ${full.naturalHeight}`;
                }
              }).catch(() => {
                if (image.isConnected) image.src = href;
              });
            }
          } else {
            image.src = href;
          }
          image.addEventListener("click", closeModal, { signal });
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
          sourceImg = null;
        } else return;

        event.preventDefault();
        closing = false;
        activeSource = sourceImg;
        activeMedia = media;
        trigger = link;
        preview.replaceChildren(media);
        dialog.showModal();

        if (reducedMotion()) return;

        const invert = flipTransform(media, activeSource);
        media.animate(
          invert
            ? [
                { transform: invert, boxShadow: "0 0 0 rgb(0 0 0 / 0%)" },
                { transform: "translate(0, 0) scale(1, 1)", boxShadow: "0 16px 48px rgb(0 0 0 / 45%)" },
              ]
            : [
                { opacity: 0, transform: "scale(0.92)" },
                { opacity: 1, transform: "scale(1)" },
              ],
          { duration: invert ? 320 : 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
        backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
        closeButton.animate(
          [{ opacity: 0, transform: "scale(0.85)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 220, easing: "ease-out" },
        );
      }, { signal });
    });
  }

  document.querySelectorAll<HTMLElement>("article div.highlight > pre").forEach((pre) => {
    const container = pre.parentElement!;
    const button = document.createElement("a");
    const english = document.documentElement.lang === "en";
    const label = english ? "Copy code" : "复制代码";
    button.href = "#";
    button.className = "button-copy";
    button.title = label;
    const icon = createElement(Copy);
    icon.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = label;
    button.append(icon, text);
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      const lines = Array.from(pre.querySelectorAll(".code-line"));
      const source = lines.length ? lines.map((line) => line.textContent).join("\n") : pre.textContent;
      await navigator.clipboard.writeText(source);
      container.classList.add("copy-success");
      text.textContent = english ? "Copied!" : "已复制！";
      setTimeout(() => { container.classList.remove("copy-success"); text.textContent = label; }, 2000);
    }, { signal });
    pre.before(button);
  });
}

startRouter(initializePage);
