import { liteClient } from "algoliasearch/lite";
import instantsearch from "instantsearch.js";
import { configure, hits, pagination, poweredBy, searchBox } from "instantsearch.js/es/widgets";
import { renderTypography } from "@xzonn/han-css";

type SearchRecord = { url: string; external_url?: string; anchor?: string; lang?: string; title: string;
  headings?: string[]; tags?: string[]; content: string };

export function initialize(signal: AbortSignal) {
  const container = document.querySelector<HTMLElement>(".xz-search-box")!;
  const { application, index, key } = container.dataset;
  const lang = document.documentElement.lang;
  const english = lang === "en";
  const search = instantsearch({ indexName: index!, searchClient: liteClient(application!, key!) });
  let timeout: ReturnType<typeof setTimeout>;

  search.addWidgets([
    searchBox({
      container: ".xz-search-searchbar",
      placeholder: english ? "Please enter keywords" : "请输入关键词",
      cssClasses: { form: "xz-search-form", input: "xz-search-input", submit: "xz-search-submit", reset: "xz-search-reset" },
      queryHook(query, refine) { clearTimeout(timeout); timeout = setTimeout(() => refine(query), 500); },
    }),
    hits<SearchRecord>({
      container: ".xz-search-hits",
      templates: {
        empty: () => english ? "No results" : "无结果",
        item(hit, { html, components }) {
          const href = `${hit.external_url ?? hit.url}${hit.anchor ? `#${encodeURIComponent(hit.anchor)}` : ""}`;
          const tagsUrl = hit.lang === "en" ? "/posts/en/" : "/posts/";
          return html`<dl class="xz-search-list-item">
            <dt class="xz-search-list-title">
              <a href=${href}>${components.Highlight({ attribute: "title", hit })}</a>
              ${hit.headings?.length ? html`<span class="xz-search-list-heading">${components.Highlight({
                attribute: ["headings", String(hit.headings.length - 1)], hit,
              })}</span>` : null}
            </dt>
            ${hit.tags?.length ? html`<dd class="xz-search-list-tags"><ul>${hit.tags.map((tag, index) =>
              html`<li><a href=${`${tagsUrl}#${encodeURIComponent(tag)}`}>#${components.Highlight({ attribute: ["tags", String(index)], hit })}</a></li>`,
            )}</ul></dd>` : null}
            <dd class="xz-search-list-content">${components.Highlight({ attribute: "content", hit })}</dd>
          </dl>`;
        },
      },
    }),
    pagination({
      container: ".xz-search-pagination",
      cssClasses: { root: "xz-pagination-bar", list: "xz-pagination", item: "xz-page-item", link: "xz-page-link",
        previousPageItem: "xz-hidden", nextPageItem: "xz-hidden", selectedItem: "active", disabledItem: "disabled" },
    }),
    configure({ hitsPerPage: 10, filters: `lang:${lang}` }),
    poweredBy({ container: ".xz-search-poweredby" }),
  ]);
  signal.addEventListener("abort", () => { clearTimeout(timeout); search.dispose(); }, { once: true });
  search.on("render", () => {
    renderTypography(document.body);
    window.windowScroll();
  });
  search.start();
}
