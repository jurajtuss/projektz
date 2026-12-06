import { decodeHTML } from "entities";
const domain = "https://www.projektz.sk";

export default function (config) {
  config.addPassthroughCopy("src/assets");
  for (const rule of ["_redirects", "_routes.json"]) {
    config.addPassthroughCopy({["hosting/" + rule]: rule});
  }
  config.addFilter("absolute", path => new URL(path, domain).href);
  config.addFilter("excerpt", html => {
    const text = decodeHTML(String(html || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
    if (Array.from(text).length <= 155) return text;
    const short = Array.from(text).slice(0, 154).join("");
    return (short.replace(/\s+\S{0,18}$/, "") || short) + "…";
  });
  config.addCollection("translations", api => {
    const groups = {};
    for (const item of api.getAll()) {
      const key = item.data.translationKey;
      if (!key) continue;
      const family = groups[key] ??= [];
      if (family.some(other => other.lang === item.data.lang)) throw Error("Duplicate translation: " + key);
      family.push({ lang: item.data.lang, url: item.url, heading: item.data.heading });
    }
    for (const family of Object.values(groups)) {
      family.sort((a, b) => a.lang < b.lang ? -1 : a.lang > b.lang ? 1 : 0);
    }
    return groups;
  });
  config.addFilter("languageUrl", (lang, key, groups) =>
    groups[key]?.find(item => item.lang === lang)?.url || (lang === "sk" ? "/uvod/" : "/" + lang + "/"));
  config.addFilter("nextReading", (key, lang, groups) => {
    const part = /^(articles|series)-(\d+|prolog)$/.exec(key || "");
    if (!part) return;
    const number = part[2] === "prolog" ? 1 : Number(part[2]) + 1;
    return groups[part[1] + "-" + number]?.find(item => item.lang === lang);
  });
  return { htmlTemplateEngine: false, dir: { input: "src", includes: "_includes", output: "dist" } };
}
