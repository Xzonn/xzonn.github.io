import { Fragment, useEffect, useMemo, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";

type Post = { title: string; link: string; date: string; update: string; head_image: string | null;
  info: string; wechat_link: string | null; tags: string[] };
type Sort = "update" | "create";

type Navigate = (url: string, options?: { preventScrollReset?: boolean }) => void;

async function refresh(cache: RequestCache = "no-cache") {
  const response = await fetch("/pages.json", { signal: AbortSignal.timeout(5000), cache });
  if (!response.ok) throw new Error(`pages.json: ${response.status}`);
  const list: Post[] = await response.json();
  return list;
}

function HomePosts({ initialPosts, navigate, onReady }: { initialPosts: Post[]; navigate: Navigate; onReady: () => void }) {
  const [posts, setPosts] = useState(initialPosts);
  const [sort, setSort] = useState<Sort>(() => window.xzLocalStorage.get<Sort>("post-block-radio", "update"));
  const pageSize = Number(window.xzLocalStorage.get("page-count", 10)) || 10;
  const selectedPage = () => Number(new URLSearchParams(location.search).get("page")) || 1;
  const [requestedPage, setRequestedPage] = useState(selectedPage);
  const [jump, setJump] = useState(String(requestedPage));

  useEffect(() => {
    const onPopState = () => { setRequestedPage(selectedPage()); setJump(String(selectedPage())); };
    window.addEventListener("site:location", onPopState);
    return () => window.removeEventListener("site:location", onPopState);
  }, []);
  useEffect(() => { onReady(); }, [onReady]);

  const total = Math.max(1, Math.ceil(posts.length / pageSize));
  const page = Math.min(total, Math.max(1, Math.floor(requestedPage)));
  const ordered = useMemo(() => posts.toSorted((a, b) => sort === "update"
    ? b.update.localeCompare(a.update) || b.date.localeCompare(a.date)
    : b.date.localeCompare(a.date) || b.update.localeCompare(a.update)), [posts, sort]);
  useEffect(() => { window.Han(document.getElementById("home-posts")!).render(); }, [ordered, page, pageSize]);
  const pageNumbers = Array.from({ length: total }, (_, index) => index + 1)
    .filter((number) => number === 1 || number === total || Math.abs(number - page) <= 2);
  const wechat = /MicroMessenger/.test(navigator.userAgent);

  function changePage(number: number) {
    const next = Math.min(total, Math.max(1, Math.floor(number)));
    setRequestedPage(next);
    setJump(String(next));
    navigate(next === 1 ? "/" : `/?page=${next}`, { preventScrollReset: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (Number.isFinite(Number(jump))) changePage(Number(jump));
  }

  function pageLink(number: number, label: string | number, disabled = false) {
    const active = number === page;
    return <li key={label} className={`page-item${active && label === number ? " active" : ""}${disabled ? " disabled" : ""}`}>
      <a className="page-link" href={number > 1 ? `?page=${number}` : "/"} onClick={(event) => {
        event.preventDefault();
        if (!disabled) changePage(number);
      }}>{label}</a>
    </li>;
  }

  return <>
    <a href="/" className="page-list-refresh" onClick={(event) => { event.preventDefault(); void refresh("reload").then(setPosts); }}>清除缓存</a>
    <h2 className="page-block-heading">文章一览</h2>
    <div className="btn-group">{(["update", "create"] as const).map((value) => <Fragment key={value}>
      <input type="radio" className="btn-check" name="post-block-radio" id={`post-block-radio-${value}`} autoComplete="off"
        value={value} checked={sort === value} onChange={() => { setSort(value); window.xzLocalStorage.set("post-block-radio", value); }} />
      <label className="btn btn-outline-primary" htmlFor={`post-block-radio-${value}`}>按{value === "update" ? "更新时间" : "创建时间"}排序</label>
    </Fragment>)}</div>
    <div className="post-block-list">{ordered.slice((page - 1) * pageSize, page * pageSize).map((post) => {
      const href = wechat && post.wechat_link ? post.wechat_link : post.link;
      return <div className={`post-block${post.head_image ? " post-block-with-image" : ""}`} key={post.link}>
        <div className="post-block-header">
          <h3 className="post-title"><a href={href} title={post.title}>{post.title}</a></h3>
          <ul className="post-time"><li className="post-create">{post.date}</li><li className="post-update">{post.update}</li></ul>
          {post.tags.length > 0 && <ul className="post-tags">{post.tags.map((tag) =>
            <li className="post-tag" key={tag}><a href={`/posts/#${encodeURIComponent(tag)}`}>{tag}</a></li>)}</ul>}
        </div>
        {post.head_image && <div className="post-block-image"><a className="post-image-link" href={href} title={post.title}>
          <img className="post-image" src={post.head_image} alt={post.title} />
        </a></div>}
        <div className="post-block-summary"><p className="post-summary" dangerouslySetInnerHTML={{ __html: post.info }} /></div>
      </div>;
    })}</div>
    <div className="page-count text-center">本站共有 <span className="post-total">{posts.length}</span> 篇文章，共 <span className="page-total">{total}</span> 页。</div>
    <div className="row justify-content-sm-center">
      <div className="xz-pagination-list col-sm-7"><ul className="pagination">
        {pageLink(page - 1, "«", page === 1)}
        {pageNumbers.flatMap((number, index) => [
          ...(index > 0 && number - pageNumbers[index - 1] > 1
            ? [<li key={`gap-${number}`} className="page-item disabled"><span className="page-link">…</span></li>] : []),
          pageLink(number, number),
        ])}
        {pageLink(page + 1, "»", page === total)}
      </ul></div>
      <form className="xz-pagination-form col-sm-3" onSubmit={submit}><div className="input-group">
        <span className="input-group-text">页码：</span>
        <input name="page" className="xz-pagination-input form-control" placeholder="请输入页码" value={jump} onChange={(event) => setJump(event.target.value)} />
        <button className="btn btn-primary">前往</button>
      </div></form>
    </div>
  </>;
}

export async function initialize(signal: AbortSignal, navigate: Navigate) {
  const posts = await refresh();
  if (signal.aborted) return;
  const root = createRoot(document.getElementById("home-posts")!);
  const ready = new Promise<void>((resolve) => root.render(<HomePosts initialPosts={posts} navigate={navigate} onReady={resolve} />));
  signal.addEventListener("abort", () => queueMicrotask(() => root.unmount()), { once: true });
  return ready;
}
