declare module "@marked-it/markdown-it-attrs" {
  import type { MarkdownIt } from "markdown-it";
  const attrs: (md: MarkdownIt, options: { leftDelimiter?: string; rightDelimiter?: string }) => void;
  export default attrs;
}

declare module "@marked-it/markdown-it-attrs/utils.js" {
  import type { Token } from "markdown-it";
  const attrs: {
    getAttrs(source: string, start: number, options: { leftDelimiter: string; rightDelimiter: string; allowedAttributes: string[] }): [string, string][];
    addAttrs(attributes: [string, string][], token: Token): void;
  };
  export default attrs;
}

declare module "markdown-it-footnote" {
  import type { MarkdownIt } from "markdown-it";
  const footnote: (md: MarkdownIt) => void;
  export default footnote;
}

declare module "markdown-it-replace-it" {
  import type { MarkdownIt } from "markdown-it";
  const replacements: (md: MarkdownIt, options: { plusminus?: boolean }) => void;
  export default replacements;
}
