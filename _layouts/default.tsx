import { Fragment, type ReactNode } from "react";
import type { Page, Translations } from "../_plugins/content.ts";
import { imageUrl, site, timestamp, type Assets, type Heading, type NavigationData } from "../_plugins/page.ts";

type Translate = (key: string) => string;

function Navigation({ page, alternate, t }: { page: Page; alternate?: string; t: Translate }) {
  const links = [
    ...(alternate ? [[alternate, t(page.lang === "en" ? "lang-zh-cn" : "lang-en"), "translate"]] : []),
    [t("header-list-url"), t("header-list"), "card-list"],
    [t("header-search-url"), t("header-search"), "search"],
  ];
  return <nav className="xz-header navbar navbar-expand-md"><div className="container">
    <div className="navbar-header">
      <a href="/" className="xz-navimage navbar-brand" title={t("site-name")}>
        <img src={`${site.static_cdn}/assets/images/icon_32x32.svg`} alt={t("site-name")} width="32" height="32" />
      </a>
      <a href="/" className="navbar-brand">{t("site-name")}</a>
    </div>
    <button className="navbar-toggler ms-auto justify-content-end" type="button" data-bs-toggle="collapse" data-bs-target="#xz-navbar" aria-label={t("site-name")}>
      <span className="navbar-toggler-icon" />
    </button>
    <div className="xz-navbar collapse navbar-collapse ms-auto justify-content-end" id="xz-navbar">
      <ul className="navbar-nav navbar-right">{links.map(([url, label, icon]) =>
        <li className="nav-item" key={url}><a className={`nav-link${page.url === url ? " active disabled" : ""}`} href={url}>
          <i className={`bi bi-${icon}`} /> {label}
        </a></li>
      )}</ul>
    </div>
  </div></nav>;
}

function ArticleHeading({ page, t }: { page: Page; t: Translate }) {
  const cover = imageUrl(page.head_image);
  return <div className="xz-heading jumbotron">
    {cover && <div className="xz-heading-image" style={{ backgroundImage: `url(${cover})` }} />}
    <div className="container"><div className="xz-heading-text">
      {page.date && !page.no_date && <div className="xz-meta-create-top">{page.date.slice(0, 10).split("-").map(Number).join(".")}</div>}
      {page.title && <h1>{page.title}</h1>}
      {page.info && <p className="xz-meta-summary" dangerouslySetInnerHTML={{ __html: page.info }} />}
      {(page.last_modified_at || page.tags.length > 0) && <div className="xz-meta-infomation">
        {page.last_modified_at && !page.no_date && <time className="xz-meta-update" dateTime={timestamp(page.last_modified_at)}>{page.last_modified_at}</time>}
        {page.tags.length > 0 && <ul className="xz-meta-tags">{page.tags.map((tag) =>
          <li key={tag}><a href={`${t("header-list-url")}#${tag}`}>{tag}</a></li>
        )}</ul>}
      </div>}
    </div></div>
  </div>;
}

function TableOfContents({ headings, submenu = false }: { headings: Heading[]; submenu?: boolean }) {
  return <ul className={submenu ? "nav flex-column" : "xz-sidenav-list nav flex-column"}>
    {headings.map((heading) => <li key={heading.id} className="nav-item">
      <a href={`#${heading.id}`} className="nav-link">{heading.title}</a>
      {heading.children.length > 0 && <TableOfContents headings={heading.children} submenu />}
    </li>)}
  </ul>;
}

function ArticleContent({ page, t, children }: { page: Page; t: Translate; assets: Assets; children?: ReactNode }) {
  const headings = page.headings;
  const cover = imageUrl(page.head_image);
  const lists = [["references", page.references], ["links", page.links], ["logs", page.logs]] as const;
  return <div className="xz-content container-md"><div className="row">
    <div className={`xz-content-main col-md-${page.no_sidenav ? 12 : 9}`}>
      {cover && page.head_image_shown && <figure><img className="figure-image" src={cover} alt={page.title}
        width={page.head_image_width} height={page.head_image_height} decoding="async" loading="lazy"
        style={{ aspectRatio: `${page.head_image_width}/${page.head_image_height}` }} /></figure>}
      {children ? <article>{children}</article> : <article dangerouslySetInnerHTML={{ __html: page.html }} />}
      {lists.some(([, entries]) => entries?.length) && <div className="xz-infobox-bottom">
        {lists.map(([kind, entries]) => entries?.length ? <div key={kind} className={`xz-info-${kind}`}>
          <div className={`xz-info-${kind}-head`}>{t(`content-${kind === "logs" ? "history" : kind}`)}</div>
          <ul>{entries.map((entry, index) => typeof entry === "string" ? <li key={index}>{entry}</li> :
            <li key={index}><a href={entry[0]} target={/^https?:/.test(entry[0]) ? "_blank" : undefined}>{entry[1]}</a></li>)}</ul>
        </div> : null)}
      </div>}
      {/* {page.environment !== "development" && !page.no_comment && <div className="xz-content-comment d-print-none">
        <div className="alert alert-info text-center" dangerouslySetInnerHTML={{ __html: t("content-comment-info") }} />
        <div data-giscus="" data-repo="Xzonn/xzonn.github.io" data-repo-id="MDEwOlJlcG9zaXRvcnkxOTA2ODQ0MzU="
          data-category="General" data-category-id="DIC_kwDOC12dE84CaEKw" data-mapping="specific"
          data-term={page.title_zh ?? page.title ?? t("site-name")} data-strict="1" data-reactions-enabled="1" data-emit-metadata="0"
          data-input-position="top" data-theme={`${site.url}${assets["assets/css/giscus.scss"]}`} data-lang={page.lang === "en" ? "en" : "zh-CN"}
          data-loading="lazy" />
      </div>} */}
    </div>
    {!page.no_sidenav && <aside className="xz-sidenav col-md-3 d-print-none d-none d-md-block" id="xz-sidenav">
      {headings.length > 0 && <TableOfContents headings={headings} />}
    </aside>}
  </div></div>;
}

function Footer({ page, t }: { page: Page; t: Translate }) {
  const links = [["/posts/About.html", "about-site"], ["/xzonn.html", "about-me"], ["/feed.xml", "feed"],
    ["https://github.com/Xzonn/Xzonn.github.io/", "source-codes"]];
  return <>
    <div className="xz-footer-navtop d-print-none">
      <a className="xz-navtop" href="#"><i className="bi bi-caret-up-fill" /></a>
      <a className="xz-navbottom" href="#xz-footer"><i className="bi bi-caret-down-fill" /></a>
    </div>
    <footer id="xz-footer" className="xz-footer"><div className="container">
      {page.license && <>
        <ul className="xz-footer-icons d-none d-sm-block"><li className="xz-footer-copyright-icon">
          <a href={`https://creativecommons.org/licenses/${page.license}/4.0/`}>
            <img src={`${site.static_cdn}/assets/images/${page.license}.svg`} alt={t(`footer-license-${page.license}`)} width="88" height="31" />
          </a>
        </li></ul>
        <p dangerouslySetInnerHTML={{ __html: t(`footer-license-${page.license}-info`) }} />
      </>}
      <ul className="xz-footer-links">
        <li>© 2017 - {new Date().getFullYear()} {t("from-site-name")}</li>{" "}
        {page.environment === "production" && ["generated-by", "deployed-by"].map((key) =><Fragment key={key}>
          <li dangerouslySetInnerHTML={{ __html: t(`footer-${key}`) }} />{" "}</Fragment>)}
        {links.map(([url, key]) => <Fragment key={url}><li><a href={url}>{t(`footer-${key}`)}</a></li>{" "}</Fragment>)}
      </ul>
    </div></footer>
    <div className="xz-modal modal fade" tabIndex={-1} style={{ display: "none" }}><div className="modal-dialog modal-dialog-centered">
      <div className="modal-content"><div className="xz-modal-content modal-body" /></div>
    </div><button type="button" className="xz-modal-close" data-bs-dismiss="modal" aria-label={t("modal-close")}><i /></button></div>
  </>;
}

export function PageBody({ page, translations, assets, children }: { page: Page; translations: Translations; assets: Assets; children?: ReactNode }) {
  const t: Translate = (key) => translations[page.lang][key];
  const alternate = page.i18n ? page.lang === "en"
    ? (page.i18n_zh ?? page.url.replace("/posts/en/", "/posts/"))
    : (page.i18n_en ?? page.url.replace("/posts/", "/posts/en/")) : undefined;
  return <>
    <Navigation page={page} alternate={alternate} t={t} />
    <ArticleHeading page={page} t={t} />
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
const theme = window.matchMedia("(prefers-color-scheme: dark)");
const updateTheme = () => document.documentElement.dataset.bsTheme = theme.matches ? "dark" : "light";
theme.addEventListener("change", updateTheme);
updateTheme();`;
  return <html lang={page.lang}>
    <head>
      <meta charSet="utf-8" /><meta name="author" content={site.author} /><meta name="generator" content="Eleventy" />
      <meta name="description" content={`${page.title} - ${t("from-site-name")}`} />
      <meta name="keywords" content={[site.author, ...page.tags].join(",")} />
      <meta name="viewport" content="width=device-width, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no" />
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
