import "tsx/esm";
import { loadContent } from "./_plugins/content.ts";

export default function (config) {
  config.addExtension("11ty.tsx", { key: "11ty.js" });
  config.setUseGitIgnore(false);
  config.setWatchJavaScriptDependencies(false);
  config.setServerOptions({ domDiff: false, headers: { "Cache-Control": "no-cache" } });
  config.addGlobalData("siteContent", loadContent);
  for (const path of ["CNAME", "ads.txt", "LICENSE", "assets/attachments", "assets/images"]) {
    config.addPassthroughCopy(path);
  }
  for (const path of ["_posts", "_en", "_includes", "_i18n", "_layouts", "_plugins", "*.md", "*.html"]) {
    config.addWatchTarget(path);
  }
  config.ignores.add("Debug/**");
  config.ignores.add("node_modules/**");
  config.ignores.add("_drafts/**");
  config.ignores.add("_translations/**");
  return { templateFormats: ["11ty.tsx"] };
}
