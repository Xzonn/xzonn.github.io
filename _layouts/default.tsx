import { Fragment, type ReactNode } from "react";
import { ArrowUp, BookOpen, Languages, List, PanelRightClose, PanelRightOpen, Search, X } from "lucide-react";
import type { Page, Translations } from "../_plugins/content.ts";
import { imageUrl, site, timestamp, type Assets, type Heading, type NavigationData } from "../_plugins/page.ts";

type Translate = (key: string) => string;

function Navigation({ page, alternate, t }: { page: Page; alternate?: string; t: Translate }) {
  const links = [
    ...(alternate ? [{ url: alternate, label: t(page.lang === "en" ? "lang-zh-cn" : "lang-en"), Icon: Languages }] : []),
    { url: t("header-list-url"), label: t("header-list"), Icon: List },
    { url: t("header-search-url"), label: t("header-search"), Icon: Search },
  ];
  return <header className="xz-header"><div className="xz-header-inner">
    <a href="/" className="xz-brand" title={t("site-name")}>
      <img src={`${site.static_cdn}/assets/images/icon_32x32.svg`} alt="" width="30" height="30" />
      <span>{t("site-name")}</span>
    </a>
    <nav aria-label={t("site-name")}>
      <ul className="xz-nav">{links.map(({ url, label, Icon }) =>
        <li key={url}><a className={`xz-nav-link${page.url === url ? " active" : ""}`} href={url} aria-label={label}>
          <Icon aria-hidden="true" /><span className="xz-nav-label">{label}</span>
        </a></li>
      )}</ul>
    </nav>
  </div></header>;
}

function ArticleHeading({ page, t }: { page: Page; t: Translate }) {
  const cover = imageUrl(page.head_image);
  const hasDates = (page.date && !page.no_date) || (page.last_modified_at && !page.no_date);
  return <section className="xz-banner">
    {cover && <div className="xz-banner-bg" style={{ backgroundImage: `url(${cover})` }} />}
    <div className="xz-banner-inner"><div className="xz-banner-main">
      {hasDates && <div className="xz-meta-infomation">
        {page.date && !page.no_date && <span className="xz-meta-create-top">{page.date.slice(0, 10).split("-").map(Number).join(".")}</span>}
        {page.last_modified_at && !page.no_date && <time className="xz-meta-update" dateTime={timestamp(page.last_modified_at)}>{page.last_modified_at}</time>}
      </div>}
      {page.title && <h1>{page.title}</h1>}
      {page.info && <p className="xz-meta-summary" dangerouslySetInnerHTML={{ __html: page.info }} />}
      {page.tags.length > 0 && <ul className="xz-meta-tags">{page.tags.map((tag) =>
        <li key={tag}><a href={`${t("header-list-url")}#${tag}`}>{tag}</a></li>
      )}</ul>}
    </div></div>
  </section>;
}

function TableOfContents({ headings, submenu = false }: { headings: Heading[]; submenu?: boolean }) {
  return <ul className={submenu ? undefined : "xz-sidenav-list"}>
    {headings.map((heading) => <li key={heading.id}>
      <a href={`#${heading.id}`}>{heading.title}</a>
      {heading.children.length > 0 && <TableOfContents headings={heading.children} submenu />}
    </li>)}
  </ul>;
}

function ArticleContent({ page, t, children }: { page: Page; t: Translate; assets: Assets; children?: ReactNode }) {
  const headings = page.headings;
  const hasToc = !page.no_sidenav && headings.length > 0;
  const isHome = page.source === "index.html";
  const english = page.lang === "en";
  const collapseLabel = english ? "Collapse table of contents" : "收起目录";
  const expandLabel = english ? "Expand table of contents" : "展开目录";
  const cover = imageUrl(page.head_image);
  const lists = [["references", page.references], ["links", page.links], ["logs", page.logs]] as const;
  return <>
    <ArticleHeading page={page} t={t} />
    <main className="xz-content"><div className={`xz-layout${hasToc ? " xz-layout-toc" : ""}`}>
      <div className={`xz-content-main ${isHome ? "xz-content-home" : "xz-card-surface"}`}>
        {cover && page.head_image_shown && <figure className="xz-cover"><img className="figure-image" src={cover} alt={page.title}
          width={page.head_image_width} height={page.head_image_height} decoding="async" loading="lazy"
          style={{ aspectRatio: `${page.head_image_width}/${page.head_image_height}` }} /></figure>}
        {hasToc && <details className="xz-toc-mobile">
          <summary><BookOpen aria-hidden="true" /><span>{english ? "Table of Contents" : "目录"}</span></summary>
          <TableOfContents headings={headings} />
        </details>}
        {children ? <article>{children}</article> : <article dangerouslySetInnerHTML={{ __html: page.html }} />}
        {(page.footnotes.length > 0 || lists.some(([, entries]) => entries?.length)) && <div className="xz-infobox-bottom">
          {page.footnotes.length > 0 && <div className="xz-info-footnotes">
            <div className="xz-info-footnotes-head">{t("content-footnotes")}</div>
            <ol>{page.footnotes.map((note, index) => <li key={index} id={`footnote-${index + 1}`}>
              <span className="xz-footnote-body" dangerouslySetInnerHTML={{ __html: note }} />{" "}
              <a className="xz-footnote-back" href={`#footnote-ref-${index + 1}`}
                aria-label={english ? `Back to footnote ${index + 1}` : `返回正文第 ${index + 1} 条脚注`}>↩</a>
            </li>)}</ol>
          </div>}
          {lists.map(([kind, entries]) => entries?.length ? <div key={kind} className={`xz-info-${kind}`}>
            <div className={`xz-info-${kind}-head`}>{t(`content-${kind === "logs" ? "history" : kind}`)}</div>
            <ul>{entries.map((entry, index) => typeof entry === "string" ? <li key={index}>{entry}</li> :
              <li key={index}><a href={entry[0]} target={/^https?:/.test(entry[0]) ? "_blank" : undefined}>{entry[1]}</a></li>)}</ul>
          </div> : null)}
        </div>}
      </div>
      {hasToc && <>
        <aside className="xz-sidenav" id="xz-sidenav"><div className="xz-sidenav-card">
          <div className="xz-sidenav-title">
            <span className="xz-sidenav-heading"><BookOpen aria-hidden="true" /><span>{english ? "On this page" : "目录"}</span></span>
            <button type="button" className="xz-toc-collapse" title={collapseLabel} aria-label={collapseLabel}>
              <PanelRightClose aria-hidden="true" />
            </button>
          </div>
          <TableOfContents headings={headings} />
        </div></aside>
        <button type="button" className="xz-toc-expand" title={expandLabel} aria-label={expandLabel}>
          <PanelRightOpen aria-hidden="true" />
        </button>
      </>}
    </div></main>
  </>;
}

function Footer({ page, t }: { page: Page; t: Translate }) {
  const links = [["/posts/About.html", "about-site"], ["/xzonn.html", "about-me"], ["/feed.xml", "feed"],
    ["https://github.com/Xzonn/Xzonn.github.io/", "source-codes"]];
  return <>
    <button type="button" className="xz-back-to-top" aria-label={page.lang === "en" ? "Back to top" : "回到顶部"}>
      <ArrowUp aria-hidden="true" />
    </button>
    <footer id="xz-footer" className="xz-footer"><div className="xz-footer-inner">
      {page.license && <div className="xz-footer-license">
        <a href={`https://creativecommons.org/licenses/${page.license}/4.0/`}>
          <img src={`${site.static_cdn}/assets/images/${page.license}.svg`} alt={t(`footer-license-${page.license}`)} width="88" height="31" />
        </a>
        <p dangerouslySetInnerHTML={{ __html: t(`footer-license-${page.license}-info`) }} />
      </div>}
      <ul className="xz-footer-links">
        <li>© 2017 - {new Date().getFullYear()} {t("from-site-name")}</li>{" "}
        {page.environment === "production" && ["generated-by", "deployed-by"].map((key) => <Fragment key={key}>
          <li dangerouslySetInnerHTML={{ __html: t(`footer-${key}`) }} />{" "}</Fragment>)}
        {links.map(([url, key]) => <Fragment key={url}><li><a href={url}>{t(`footer-${key}`)}</a></li>{" "}</Fragment>)}
      </ul>
    </div></footer>
    <dialog className="xz-modal">
      <div className="xz-modal-backdrop" />
      <div className="xz-modal-content" />
      <button type="button" className="xz-modal-close" aria-label={t("modal-close")}><X aria-hidden="true" /></button>
    </dialog>
  </>;
}

export function PageBody({ page, translations, assets, children }: { page: Page; translations: Translations; assets: Assets; children?: ReactNode }) {
  const t: Translate = (key) => translations[page.lang][key];
  const alternate = page.i18n ? page.lang === "en"
    ? (page.i18n_zh ?? page.url.replace("/posts/en/", "/posts/"))
    : (page.i18n_en ?? page.url.replace("/posts/", "/posts/en/")) : undefined;
  return <>
    <Navigation page={page} alternate={alternate} t={t} />
    <ArticleContent page={page} t={t} assets={assets}>{children}</ArticleContent>
    <Footer page={page} t={t} />
  </>;
}

export function Layout({ page, translations, navigation, children }: { page: Page; translations: Translations; navigation: NavigationData; children?: ReactNode }) {
  const { assets } = navigation.initial;
  const t: Translate = (key) => translations[page.lang][key];
  const alternate = page.i18n ? page.lang === "en"
    ? (page.i18n_zh ?? page.url.replace("/posts/en/", "/posts/"))
    : (page.i18n_en ?? page.url.replace("/posts/", "/posts/en/")) : undefined;
  const styles = (names?: string) => names?.split(/\s+/).map((name) => <link key={name} rel="stylesheet" href={assets[`assets/css/${name}.scss`]} />);
  const settings = `window.scriptDomain = ${JSON.stringify(site.url)};
try { if (JSON.parse(localStorage.getItem("xz-local-storage") || "{}")["toc-collapsed"]) document.documentElement.dataset.tocCollapsed = "true"; } catch {}
const theme = window.matchMedia("(prefers-color-scheme: dark)");
const updateTheme = () => document.documentElement.dataset.theme = theme.matches ? "dark" : "light";
theme.addEventListener("change", updateTheme);
updateTheme();`;
  return <html lang={page.lang}>
    <head>
      <meta charSet="utf-8" /><meta name="author" content={site.author} /><meta name="generator" content="Eleventy" />
      <meta name="description" content={`${page.title} - ${t("from-site-name")}`} />
      <meta name="keywords" content={[site.author, ...page.tags].join(",")} />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="referrer" content="same-origin" />
      <link rel="alternate" type="application/atom+xml" title={translations["zh-cn"]["site-name"]} href={`${site.url}/feed.xml`} />
      {alternate && <link rel="alternate" hrefLang={page.lang === "en" ? "zh-CN" : "en"} href={alternate} />}
      {[["apple-touch-icon", "", "180x180.png"], ["fluid-icon", "", "180x180.png"], ["icon", "32x32", "32x32.svg"], ["icon", "16x16", "16x16.png"]].map(([rel, size, icon]) =>
        <link key={`${rel}${size}`} rel={rel} sizes={size || undefined} href={`${site.static_cdn}/assets/images/icon_${icon}`} />
      )}
      <style id="xz-local-storage-style" />
      <script dangerouslySetInnerHTML={{ __html: settings }} />
      {styles(page.base_css)}
      <link rel="stylesheet" href={assets["assets/css/style.scss"]} />
      <script type="module" src={assets["assets/js/main.ts"]} />
      {styles(page.css)}
      <title>{`${page.title ? `${page.title} - ` : ""}${t("site-name")}`}</title>
      {page.environment === "production" && <script src="https://hm.baidu.com/hm.js?e51c63f6dc2ddbf35c41b08cd39eb20a" referrerPolicy="no-referrer-when-downgrade" />}
    </head>
    <body lang={page.lang} className={page.class}>
      <div id="site-page" style={{ display: "contents" }}><PageBody page={page} translations={translations} assets={assets}>{children}</PageBody></div>
      <script src={assets["assets/js/han.min.js"]} />
      <script id="site-navigation" type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify(navigation).replaceAll("<", "\\u003c") }} />
    </body>
  </html>;
}

export function Redirect({ to }: { to: string }) {
  return <html><head><meta httpEquiv="refresh" content={`0;url=${to}`} /></head><body>
    <script dangerouslySetInnerHTML={{ __html: `location.href = ${JSON.stringify(to)};` }} />
  </body></html>;
}
