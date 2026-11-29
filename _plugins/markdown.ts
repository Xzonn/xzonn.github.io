import { load } from "cheerio";
import hljs from "highlight.js";
import markdownIt, { type MarkdownIt, type Token } from "markdown-it";
import attrs from "@marked-it/markdown-it-attrs";
import attrsUtils from "@marked-it/markdown-it-attrs/utils.js";
import { cjkFriendly } from "@mdit/plugin-cjk-friendly";
import footnote from "markdown-it-footnote";
import replacements from "markdown-it-replace-it";
import math from "markdown-it-math/no-default-renderer";
import { parseFragment, type DefaultTreeAdapterTypes } from "parse5";

type HtmlNode = DefaultTreeAdapterTypes.ChildNode;
type HtmlElement = DefaultTreeAdapterTypes.Element;

function markdownElements(node: HtmlNode): HtmlElement[] {
  if (!("tagName" in node)) return [];
  if (node.attrs.some(({ name, value }) => name === "markdown" && ["1", "block", "span"].includes(value))) {
    return [node];
  }
  return node.childNodes.flatMap(markdownElements);
}

function kramdownHtml(md: MarkdownIt) {
  md.block.ruler.before("html_block", "markdown_in_html", (state, start, end, silent) => {
    const offset = state.bMarks[start] + state.tShift[start];
    if (state.sCount[start] - state.blkIndent >= 4 || !/^<(?:!--|(?:div|section|aside|article|details|figure|table|blockquote|ol|ul|p)\b)/i.test(state.src.slice(offset))) {
      return false;
    }
    const source = state.src.slice(offset, state.bMarks[end]);
    const root = parseFragment(source, { sourceCodeLocationInfo: true }).childNodes[0];
    if (root?.nodeName === "#comment" && root.sourceCodeLocation) {
      const stop = root.sourceCodeLocation.endOffset;
      const trailing = source.slice(stop).split("\n", 1)[0];
      if (!trailing.trim()) return false;
      if (silent) return true;
      const token = state.push("html_block", "", 0);
      token.content = `${source.slice(0, stop)}\n${md.render(trailing, state.env)}`;
      state.line = start + source.slice(0, stop).split("\n").length;
      token.map = [start, state.line];
      return true;
    }
    if (!root || !("tagName" in root) || !root.sourceCodeLocation?.endTag) return false;
    const stop = root.sourceCodeLocation.endOffset;
    if (source.slice(stop).split("\n", 1)[0].trim()) return false;
    const elements = markdownElements(root);
    if (silent) return true;
    let cursor = 0;
    let html = "";
    for (const element of elements) {
      const location = element.sourceCodeLocation;
      if (!location?.startTag || !location.endTag) continue;
      const startTagEnd = location.startTag.endOffset;
      const endTagStart = location.endTag.startOffset;
      const inner = source.slice(startTagEnd, endTagStart);
      const span = element.attrs.some(({ name, value }) => name === "markdown" && value === "span");
      html += source.slice(cursor, startTagEnd);
      html += span ? md.renderInline(inner, state.env) : md.render(inner, { ...state.env, insideHtml: true });
      cursor = endTagStart;
    }
    const token = state.push("html_block", "", 0);
    token.content = html + source.slice(cursor, stop) + "\n";
    state.line = start + source.slice(0, stop).split("\n").length;
    token.map = [start, state.line];
    return true;
  }, { alt: ["paragraph", "reference", "blockquote"] });
}

const plainHeading = (tokens: Token[]): string => tokens.map((token) => {
  if (["text", "code_inline", "math_inline"].includes(token.type)) return token.content;
  if (token.type === "softbreak" || token.type === "hardbreak") return " ";
  return token.type !== "image" && token.children ? plainHeading(token.children) : "";
}).join("");

const delimiters = { leftDelimiter: "{:", rightDelimiter: "}", allowedAttributes: [] };
const attributeList = /^\{:\s*[^\r\n}]+\}/;

function kramdownAttributes(md: MarkdownIt) {
  md.core.ruler.before("inline", "kramdown_attributes", ({ tokens }) => {
    for (let index = 0; index < tokens.length; index++) {
      const token = tokens[index];
      if (token.type !== "inline") continue;
      const attributes = attributeList.exec(token.content)?.[0];
      if (!attributes) continue;
      const block = tokens[index - 1];
      const previous = tokens[index - 2];
      if (previous?.type === "list_item_open") {
        attrsUtils.addAttrs(attrsUtils.getAttrs(attributes, 0, delimiters), previous);
        token.content = token.content.slice(attributes.length).trimStart();
      } else if (previous?.type === "heading_close" && block.type === "paragraph_open" &&
        tokens[index - 4].map?.[1] === block.map?.[0] && !token.content.slice(attributes.length).trim()) {
        attrsUtils.addAttrs(attrsUtils.getAttrs(attributes, 0, delimiters), tokens[index - 4]);
        tokens.splice(index - 1, 3);
        index -= 2;
      }
    }
  });
}

function kramdownLinks(md: MarkdownIt) {
  const destination = md.helpers.parseLinkDestination;
  md.helpers = {
    ...md.helpers,
    parseLinkDestination(source, start, end) {
      const result = destination(source, start, end);
      if (!result.ok || source[result.pos] !== " ") return result;
      const path = /^\/[^\r\n()<>"']+\)/.exec(source.slice(start, end))?.[0].slice(0, -1);
      if (!path || !path.trimEnd().includes(" ")) return result;
      const enclosed = `<${path.trimEnd()}>`;
      const str = destination(enclosed, 0, enclosed.length).str;
      return { ...result, str, pos: start + path.length };
    },
  };
}

function codeLines(html: string, escape: (text: string) => string) {
  const code = parseFragment(html);
  const lines = [""];
  function write(node: HtmlNode, classes: string[]) {
    if ("value" in node) {
      node.value.split("\n").forEach((part, index) => {
        if (index) lines.push("");
        if (part) lines[lines.length - 1] += classes.reduceRight((text, name) =>
          `<span class="${escape(name)}">${text}</span>`, escape(part));
      });
    } else if ("tagName" in node) {
      const className = node.attrs.find((attr) => attr.name === "class")?.value;
      for (const child of node.childNodes) write(child, className ? [...classes, className] : classes);
    }
  }
  for (const node of code.childNodes) write(node, []);
  if (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return lines.map((line) => `<span class="code-line">${line}</span>`).join("\n");
}

function makeMarkdown(withMath: boolean) {
  const md = markdownIt({ html: true, typographer: true, xhtmlOut: true });
  md.use(footnote).use(attrs, delimiters).use(cjkFriendly).use(replacements, { plusminus: false })
    .use(kramdownHtml).use(kramdownAttributes).use(kramdownLinks);
  md.block.ruler.before("table", "table_attribute_boundary", (state, start, _end, silent) =>
    silent && String(state.parentType) === "table" && /^\{:[^\n]*\}\s*$/.test(state.getLines(start, start + 1, state.blkIndent, false)),
  { alt: ["blockquote"] });
  md.inline.ruler.before("emphasis", "escaped_path_placeholder", (state, silent) => {
    if (state.src.charAt(state.pos) !== "*" || state.src.slice(state.pos - 2, state.pos) !== "\\\\") return false;
    const value = /^\*<[^<>\\\r\n]+>\*/.exec(state.src.slice(state.pos, state.posMax))?.[0];
    if (!value) return false;
    if (!silent) state.pending += value;
    state.pos += value.length;
    return true;
  });
  md.core.ruler.push("heading_ids", (state) => {
    if (state.env.insideHtml) return;
    const counts = new Map<string, number>();
    state.tokens.forEach((token, index) => {
      if (token.type !== "heading_open" || token.attrGet("id") !== null) return;
      const inline = state.tokens[index + 1];
      const suffix = inline.content.match(/\s*\{#([^}\s]+)\}$/);
      if (suffix && inline.children?.at(-1)?.type === "text") {
        inline.children.at(-1)!.content = inline.children.at(-1)!.content.replace(suffix[0], "");
        token.attrSet("id", suffix[1]);
        return;
      }
      const slug = plainHeading(inline.children ?? []).toLowerCase()
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- \t]/gu, "").replace(/[ \t]/g, "-");
      const count = counts.get(slug) ?? 0;
      counts.set(slug, count + 1);
      token.attrSet("id", count ? `${slug}-${count}` : slug);
    });
  });
  md.renderer.rules.fence = (tokens, index) => {
    const { content, info } = tokens[index];
    const lang = info.trim().split(/\s+/)[0];
    const languageClass = lang ? `language-${md.utils.escapeHtml(lang)} ` : "";
    const code = lang && hljs.getLanguage(lang)
      ? hljs.highlight(content, { language: lang }).value
      : md.utils.escapeHtml(content);
    return `<div class="${languageClass}highlighter-rouge"><div class="highlight"><pre class="highlight"><code>${codeLines(code, md.utils.escapeHtml)}</code></pre></div></div>\n`;
  };
  if (withMath) md.use(math, {
    inlineDelimiters: ["$$", "$", ["\\(", "\\)"]],
    inlineAllowWhiteSpacePadding: true,
    blockDelimiters: ["$$", ["\\[", "\\]"]],
    inlineRenderer: (source: string) => `\\(${md.utils.escapeHtml(source)}\\)`,
    blockRenderer: (source: string) => `\\[${md.utils.escapeHtml(source)}\\]\n`,
  });
  return md;
}

const markdown = makeMarkdown(false);
const markdownWithMath = makeMarkdown(true);

export function renderMarkdown(source: string, withMath: boolean) {
  const $ = load((withMath ? markdownWithMath : markdown).render(source), {}, false);
  $("[markdown]").removeAttr("markdown");
  $("table").addClass("table");
  $("a[href^='http']:not([target])").attr("target", "_blank");
  return $.html();
}
