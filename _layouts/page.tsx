import { useEffect, useMemo } from "react";
import { columnFilteringFeature, createFilteredRowModel, createSortedRowModel, rowSortingFeature,
  sortFn_alphanumeric, tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import type { Article, PageData } from "../_plugins/page.ts";
import { search } from "../_plugins/page.ts";

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
});

function ArticleList({ page, posts, tag }: Pick<PageData, "page" | "posts"> & { tag: string }) {
  const english = page.lang === "en";
  const articles = useMemo(() => posts.filter((post) => post.lang === page.lang && !post.no_list), [posts, page.lang]);
  const columns = useMemo<ColumnDef<typeof features, Article>[]>(() => [
    { accessorKey: "title", header: english ? "Title" : "标题",
      cell: ({ row }) => <a href={row.original.url}>{row.original.title}</a> },
    { id: "tags", accessorFn: (post) => post.tags.join(" ") || undefined, header: english ? "Tags" : "标签",
      filterFn: (row, _id, value: string) => row.original.tags.includes(value),
      cell: ({ row }) => row.original.tags.map((value) => <span className="post-tag-simp badge" key={value}>
        <a href={`${page.url}#${encodeURIComponent(value)}`}>{value}</a>
      </span>) },
    { accessorKey: "date", header: english ? "Created on" : "创建时间" },
    { id: "last_modified_at", accessorFn: (post) => post.last_modified_at || undefined,
      header: english ? "Updated on" : "修改时间" },
  ], [english, page.url]);
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of articles) for (const value of post.tags) counts.set(value, (counts.get(value) ?? 0) + 1);
    return [["", articles.length] as const, ...Array.from(counts).sort((a, b) => b[1] - a[1])];
  }, [articles]);
  const table = useTable({
    features, data: articles, columns,
    getRowId: (post) => post.url,
    defaultColumn: { sortFn: sortFn_alphanumeric, sortDescFirst: false, sortUndefined: "last" },
    enableSortingRemoval: false,
    state: { columnFilters: tag ? [{ id: "tags", value: tag }] : [] },
  });
  useEffect(() => {
    window.Han(document.querySelector<HTMLElement>("article")!).render();
    window.windowScroll();
  });
  return <>
    {!english && <div className="text-center" style={{ fontWeight: "bold", marginBottom: 20 }}>
      如果您在查找学习资料，请前往<a href="/study/">此处</a>。
    </div>}
    <ul className="xz-taglist nav nav-pills">{tags.map(([value, count]) =>
      <li className="nav-item" id={`tag-${value}`} key={value}>
        <a className={`nav-link${tag === value ? " active" : ""}`} href={`#${encodeURIComponent(value)}`}>
          {value || (english ? "ALL" : "全部")} <span className="badge">{count}</span>
        </a>
      </li>
    )}</ul>
    <table className="xz-postlist table">
      <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
        {group.headers.map((header) => {
          const direction = header.column.getIsSorted();
          return <th key={header.id} scope="col" aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}>
            <button type="button" onClick={(event) => {
              if (event.ctrlKey) header.column.clearSorting();
              else header.column.toggleSorting(undefined, event.shiftKey);
            }}>
              <i className={`bi bi-${direction === "asc" ? "sort-down-alt" : direction === "desc" ? "sort-down" : "arrow-down-up"} float-end`} aria-hidden="true" />
              <table.FlexRender header={header} />
            </button>
          </th>;
        })}
      </tr>)}</thead>
      <tbody>{table.getRowModel().rows.map((row) => <tr data-tags={row.original.tags.join(" ")} key={row.id}>
        {row.getAllCells().map((cell) => <td key={cell.id}><table.FlexRender cell={cell} /></td>)}
      </tr>)}</tbody>
    </table>
  </>;
}

export function PageView({ page, posts, tag = "" }: PageData & { tag?: string }) {
  if (page.source === "search.html" || page.source === "_en/search.html") return <>
    <div className="xz-search-box" data-application={search.application} data-index={search.index} data-key={search.key}>
      <div className="xz-search-searchbar" /><div className="xz-search-poweredby" />
    </div>
    <div className="xz-search-hits" /><div className="xz-search-pagination" />
  </>;
  if (page.source !== "posts.html" && page.source !== "_en/posts.html") return null;
  return <ArticleList page={page} posts={posts} tag={tag} />;
}
