import { absolute, indexable, pageMetadata } from "./seo/pages.js";

export default function (config) {
  config.addPassthroughCopy("src/assets");
  config.addPassthroughCopy({"src/assets/projektz.ico": "favicon.ico"});
  for (const rule of ["_redirects", "_routes.json"]) {
    config.addPassthroughCopy({["hosting/" + rule]: rule});
  }
  config.addWatchTarget("./seo/");
  config.addFilter("absolute", absolute);
  config.addFilter("pageMetadata", pageMetadata);
  config.addCollection("translations", api => {
    const groups = {};
    for (const item of api.getAll()) {
      const key = item.data.translationKey;
      if (!key) continue;
      const family = groups[key] ??= [];
      if (family.some(other => other.lang === item.data.lang)) throw Error("Duplicate translation: " + key);
      family.push({ lang: item.data.lang, url: item.url, heading: item.data.heading, indexable: indexable(item.data) });
    }
    for (const family of Object.values(groups)) {
      family.sort((a, b) => a.lang < b.lang ? -1 : a.lang > b.lang ? 1 : 0);
    }
    return groups;
  });
  config.addFilter("languageUrl", (lang, key, groups) =>
    groups[key]?.find(item => item.lang === lang && item.indexable)?.url || (lang === "sk" ? "/uvod/" : "/" + lang + "/"));
  config.addFilter("nextReading", (key, lang, groups) => {
    const part = /^(articles|series)-(\d+|prolog)$/.exec(key || "");
    if (!part) return;
    const number = part[2] === "prolog" ? 1 : Number(part[2]) + 1;
    return groups[part[1] + "-" + number]?.find(item => item.lang === lang);
  });
  return { htmlTemplateEngine: false, dir: { input: "src", includes: "_includes", output: "dist" } };
}
