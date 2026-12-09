import { Parser } from "htmlparser2";
import { escapeAttribute } from "entities";
import copy from "./locales.json" with { type: "json" };
import imageData from "./images.json" with { type: "json" };
import shortTitles from "./short-titles.json" with { type: "json" };

export const origin = "https://www.projektz.sk";
export const absolute = path => new URL(path, origin).href;
const brand = "Projekt:Z";
const defaultImage = "/assets/projektz-social.jpg";
const locales = {sk:"sk_SK", en:"en_US", de:"de_DE", fr:"fr_FR", hu:"hu_HU", ru:"ru_RU", "zh-cn":"zh_CN"};

export function indexable(data) {
  return data.kind !== "error" && data.current !== "archive" && !data.noindex;
}

// The root selects a language. All eight entry points must return the same set.
export function alternates(data, groups) {
  if (!indexable(data)) return [];
  const home = ["intro","welcome"].includes(data.kind);
  const family = (groups[home ? "intro" : data.translationKey] || []).filter(item => item.indexable);
  if (!family.length) return [];
  const fallback = home ? "/" : (family.find(i => i.lang === "sk") || family.find(i => i.lang === "en") || family[0]).url;
  return [...family, {lang:"x-default", url:fallback}];
}

function excerpt(text, limit = 155) {
  const clean = text.replace(/\s+/gu, " ").trim();
  const chars = Array.from(clean);
  if (chars.length <= limit) return clean;
  const cut = chars.slice(0, limit - 1).join("");
  return (cut.replace(/\s+\S{0,17}$/u, "") || cut).trimEnd() + "…";
}

function pageTitle(data, ui, pageNumber, languageName, groups) {
  const {kind, current, lang, translationKey, heading, title} = data;
  if (kind === "welcome" || kind === "error") return title;
  if (kind === "intro" && lang === "sk") return title;
  let label;
  if (current === "archive") label = "Archív článkov a kapitol – " + ui.page.replace("%", pageNumber);
  else if (pageNumber > 1) label = ui.list + " – " + ui.page.replace("%", pageNumber);
  else if (kind !== "article") label = ui[current] || heading;
  else {
    const number = /^articles-(\d+)$/.exec(translationKey)?.[1];
    let name = heading.replace(/^\s*\d+\s*[/／.、]\s*/u, "").trim();
    if (number && shortTitles[number] && (Array.from(heading).length > 53 || ["32","36","40"].includes(number))) {
      name = shortTitles[number][lang];
    }
    label = number ? number + "/ " + name : heading;
    const sameHeading = groups[translationKey]?.some(other => other.lang !== lang &&
      other.heading.trim().toLowerCase() === heading.trim().toLowerCase());
    if (sameHeading || (lang === "zh-cn" && ["4","8"].includes(number)) || ["6","7","39"].includes(number) || Array.from(label).length + 11 < 20) {
      label += " – " + (current === "series" ? ui.chapter : ui.essay);
    }
    if (lang === "zh-cn" && Array.from(label).length + 11 < 20) label += " · " + languageName;
  }
  return excerpt(label, 53) + " | " + brand;
}

function readContent(html, lang) {
  const words = [];
  let length = 0, offset = 0, firstImage, seen = false;
  const output = [];
  // Preserve the author's original markup byte for byte outside image tags.
  const parser = new Parser({
    ontext(text) {
      words.push(text);
      length += text.trim().length;
    },
    onopentag(name, attrs) {
      if (name !== "img") return;
      const image = imageData[attrs.src];
      if (!image) throw Error("Missing image metadata: " + attrs.src);
      if (!firstImage && !/\/(podpis|zaver3|podpora5|qr)/.test(attrs.src)) firstImage = attrs.src;
      const alt = attrs.alt || image.alt[lang];
      if (!alt) throw Error("Missing image description: " + lang + " " + attrs.src);
      const fields = {...attrs, alt, width:attrs.width || image.width, height:attrs.height || image.height};
      if (seen || length > 250) fields.loading = "lazy";
      output.push(html.slice(offset, parser.startIndex), "<img" + Object.entries(fields).map(([k,v]) =>
        ' ' + k + '="' + escapeAttribute(String(v)) + '"').join("") + ">");
      offset = parser.endIndex + 1;
      seen = true;
    },
  });
  parser.end(html);
  output.push(html.slice(offset));
  return {html:output.join(""), text:words.join(" "), firstImage};
}

export function pageMetadata(data, content, groups, local) {
  const {lang, kind, current, page, heading, dateISO} = data;
  const ui = copy[lang];
  const body = readContent(String(content || ""), lang);
  const match = /\/newscbm_\d+\/(\d+)\/$/.exec(page.url);
  const number = match ? 1 + Number(match[1]) / 10 : 1;
  const title = pageTitle(data, ui, number, local.name, groups);
  let desc = data.description || body.text || title;
  if (current === "contact") desc = ui.contactDescription;
  if (kind === "intro" && !data.description) desc = local.aboutAuthor;
  if (current === "archive") desc = "Archív článkov a kapitol – " + ui.page.replace("%", number) + ". " + body.text;
  if (current === "articles" && kind === "page" && (number > 1 || !data.description)) {
    desc = ui.list + " – " + ui.page.replace("%", number) + ". " + ui.browse + " " + body.text;
  }
  if (data.noindex) desc = heading + ". " + ui.pending;
  const description = excerpt(desc);
  const url = absolute(page.url);
  const image = absolute((kind === "article" && body.firstImage) || defaultImage);
  const author = {"@type":"Person", "@id":origin + "/#author", name:"Juraj Tušš"};
  let schema;
  if (["intro","welcome"].includes(kind)) {
    schema = {"@context":"https://schema.org", "@graph":[
      {"@type":"WebSite", "@id":origin + "/#website", name:brand, url:origin + "/",
        inLanguage:Object.keys(locales), author:{"@id":author["@id"]}}, author]};
  } else if (kind === "article") {
    schema = {"@context":"https://schema.org", "@type":"BlogPosting", headline:heading, author,
      datePublished:dateISO, inLanguage:lang, mainEntityOfPage:{"@type":"WebPage","@id":url}, image, description};
  }
  return {title, description, url, image, locale:locales[lang], type:kind === "article" ? "article" : "website",
    robots:!data.site.production || kind === "error" ? "noindex, nofollow" : indexable(data) ? "index, follow" : "noindex, follow",
    alternates:alternates(data, groups), schema:schema && JSON.stringify(schema).replace(/</g,"\\u003c"),
    html:body.html, homeHeading:kind === "welcome" ? local.chooseLanguage : ui.intro};
}
