import { useEffect, useMemo } from "react";
import { ArrowDownNarrowWide, ArrowDownWideNarrow, ArrowUpDown } from "lucide-react";
import { columnFilteringFeature, createFilteredRowModel, createSortedRowModel, rowSortingFeature,
  sortFn_alphanumeric, tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import { renderTypography } from "@xzonn/han-css";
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
      cell: ({ row }) => row.original.tags.map((value) => <span className="post-tag-simp" key={value}>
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
    renderTypography(document.querySelector<HTMLElement>("article")!);
    window.windowScroll();
  });
  return <>
    <ul className="xz-taglist">{tags.map(([value, count]) =>
      <li id={`tag-${value}`} key={value}>
        <a className={tag === value ? "active" : undefined} href={`#${encodeURIComponent(value)}`}>
          {value || (english ? "ALL" : "全部")} <span className="xz-badge">{count}</span>
        </a>
      </li>
    )}</ul>
    <div className="xz-postlist-wrap"><table className="xz-postlist table no-table">
      <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
        {group.headers.map((header) => {
          const direction = header.column.getIsSorted();
          const Icon = direction === "asc" ? ArrowDownNarrowWide : direction === "desc" ? ArrowDownWideNarrow : ArrowUpDown;
          return <th key={header.id} className={`xz-col-${header.column.id}`} scope="col"
            aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}>
            <button type="button" onClick={(event) => {
              if (event.ctrlKey) header.column.clearSorting();
              else header.column.toggleSorting(undefined, event.shiftKey);
            }}>
              <span><table.FlexRender header={header} /></span>
              <Icon aria-hidden="true" />
            </button>
          </th>;
        })}
      </tr>)}</thead>
      <tbody>{table.getRowModel().rows.map((row) => <tr data-tags={row.original.tags.join(" ")} key={row.id}>
        {row.getAllCells().map((cell) => {
          const id = cell.column.id;
          const label = id === "date" ? (english ? "Created: " : "创建时间：")
            : id === "last_modified_at" ? (english ? "Updated: " : "修改时间：") : undefined;
          return <td key={cell.id} className={`xz-col-${id}`} data-label={label}><table.FlexRender cell={cell} /></td>;
        })}
      </tr>)}</tbody>
    </table></div>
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
