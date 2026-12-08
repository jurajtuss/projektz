// Run against a production build: npm run check:seo [-- path/to/dist].
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseDocument, DomUtils } from "htmlparser2";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import pagination from "../paginacia.json" with { type: "json" };
import { onRequest } from "../functions/_middleware.js";

const dir = path.resolve(process.argv[2] || "dist");
const origin = "https://www.projektz.sk";
const languages = ["sk","en","de","fr","hu","ru","zh-cn"];
const homes = {sk:"/uvod/", en:"/en/", de:"/de/", fr:"/fr/", hu:"/hu/", ru:"/ru/", "zh-cn":"/zh-cn/"};
const ogLocales = {sk:"sk_SK", en:"en_US", de:"de_DE", fr:"fr_FR", hu:"hu_HU", ru:"ru_RU", "zh-cn":"zh_CN"};
const samples = ["/news/webova-prezentacia-bola-spustena/", "/news/informacie-pre-navstevnikov/"];
const read = file => fs.readFileSync(path.join(dir, file), "utf8");
const doc = (file, xmlMode = false) => parseDocument(read(file), {xmlMode, decodeEntities:true});
const tags = (element, name) => DomUtils.getElementsByTagName(name, element.children || []);
const text = el => DomUtils.textContent(el).trim();
const attr = (el, name) => el.attribs[name];
const resolved = url => path.join(dir, decodeURIComponent(new URL(url, origin).pathname));
const pages = new Map(), sitemap = new Map(), titles = new Map(), descriptions = new Map();
const imageFiles = new Set(), counts = {}, noindex = [], articles = new Set();
let images = 0, lazy = 0, contacts = 0, homeCount = 0, paged = 0, cards = 0;
const unique = (map, value, id) => {
  assert(!map.has(value), id + " duplicates " + map.get(value));
  map.set(value, id);
};

const source = fileURLToPath(new URL("../src/obsah/", import.meta.url));
const expected = new Map();
const errorPages = new Map(languages.map(lang => [lang === "sk" ? "404.html" : lang + "/404.html", lang]));
for (const file of fs.readdirSync(source, {recursive:true}).filter(f => f.endsWith(".html"))) {
  const raw = fs.readFileSync(path.join(source, file), "utf8");
  const header = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  assert(header, file + " has no front matter");
  const data = yaml.load(header[1]);
  const id = new URL(data.permalink.replace(/\/index\.html$/, "/"), origin).href;
  unique(expected, id, {lang:data.lang, excluded:data.current === "archive" || data.noindex === true});
}

for (const item of tags(doc("sitemap.xml", true), "url")) {
  const url = text(tags(item, "loc")[0]), date = text(tags(item, "lastmod")[0]);
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert(new Date(date).toISOString().startsWith(date) && date <= new Date().toISOString().slice(0,10), url);
  const links = {};
  for (const link of tags(item, "xhtml:link")) links[attr(link,"hreflang")] = attr(link,"href");
  unique(sitemap, url, links);
}
for (const file of fs.readdirSync(dir, {recursive:true}).sort().filter(f => f.endsWith(".html"))) {
  const dom = doc(file);
  const lang = attr(tags(dom, "html")[0],"lang");
  assert(languages.includes(lang), file);
  const head = tags(dom,"head")[0], main = tags(dom,"main")[0];
  const links = tags(head,"link"), metas = tags(head,"meta");
  const content = key => {
    const matches = metas.filter(m => [attr(m,"property"),attr(m,"name")].includes(key));
    assert.equal(matches.length, 1, file + " " + key);
    const value = attr(matches[0],"content"); assert(value, file + " empty " + key); return value;
  };
  const id = new URL("/" + file.replace(/(^|\/)index\.html$/, "$1"), origin).href;
  const pathname = new URL(id).pathname;
  const home = pathname === "/" || Object.values(homes).includes(pathname);
  const isArticle = pathname.startsWith("/news/");
  const error = errorPages.has(file);
  if (error) assert.equal(lang, errorPages.get(file), file);
  const h1 = tags(main,"h1");
  assert.equal(tags(dom,"h1").length, 1, id);
  assert.equal(h1.length,1,id);
  const heading = text(h1[0]);
  const excluded = expected.get(id)?.excluded;
  if (!error) assert.equal(expected.get(id)?.lang, lang, id + " source language or URL");
  const robots = content("robots");
  assert.equal(robots, error ? "noindex, nofollow" : excluded ? "noindex, follow" : "index, follow", id);
  if (excluded) noindex.push(id);
  const title = text(tags(head,"title")[0]), description = content("description");
  assert(Array.from(title).length >= 20 && Array.from(title).length <= 65, id + " " + title);
  unique(titles, title.toLowerCase(), id);
  unique(descriptions, description, id);
  assert.equal(content("og:site_name"),"Projekt:Z");
  assert.equal(content("og:title"),title); assert.equal(content("twitter:title"),title);
  assert.equal(content("og:description"),description); assert.equal(content("twitter:description"),description);
  assert.equal(content("og:url"),id); assert.equal(content("og:type"),isArticle ? "article":"website");
  assert.equal(content("og:locale"),ogLocales[lang]);
  assert.equal(content("twitter:card"),"summary_large_image");
  const image = content("og:image");
  assert(image.startsWith(origin + "/assets/") && fs.existsSync(resolved(image)), id + " image");
  assert.equal(content("twitter:image"),image); cards++;
  const icon = links.find(l => attr(l,"rel") === "apple-touch-icon");
  assert(icon && fs.existsSync(resolved(attr(icon,"href"))), id);
  if (!error) {
    const canon = links.filter(l => attr(l,"rel") === "canonical");
    assert.equal(canon.length,1,id); assert.equal(attr(canon[0],"href"),id);
    counts[lang] = (counts[lang] || 0) + 1;
  }
  assert.equal(sitemap.has(id), !error && !excluded, id + " sitemap");
  const alts = {};
  for (const l of links.filter(l => attr(l,"hreflang"))) {
    assert(!Object.hasOwn(alts,attr(l,"hreflang")), id);
    alts[attr(l,"hreflang")] = attr(l,"href");
  }
  if (sitemap.has(id)) {
    assert.deepEqual(alts,sitemap.get(id),id);
    assert(alts["x-default"], id + " x-default");
    assert.equal(alts[pathname === "/" ? "x-default" : lang],id);
    if (home) {
      assert.equal(alts["x-default"],origin + "/");
      for (const language of languages) assert.equal(alts[language], origin + homes[language]);
    }
  } else assert.equal(Object.keys(alts).length,0,id);
  pages.set(id, alts);
  const json = tags(head,"script").filter(s=>attr(s,"type")==="application/ld+json").map(s=>JSON.parse(DomUtils.getInnerHTML(s)));
  if (home) {
    const graph = json[0]["@graph"];
    assert(graph.some(o=>o["@type"]==="WebSite") && graph.some(o=>o["@type"]==="Person" && o.name==="Juraj Tušš"),id);
    assert.notEqual(heading,"PROJEKT:Z");
    if (pathname !== "/") assert.equal(tags(main,"h2").length,4,id);
    homeCount++;
  }
  if (isArticle) {
    const item=json[0]; assert(["BlogPosting","Article"].includes(item["@type"]),id);
    assert.equal(item.headline,heading); assert.equal(item.author.name,"Juraj Tušš");
    assert.equal(item.inLanguage,lang); assert.equal(item.mainEntityOfPage["@id"],id);
    assert.equal(item.image,image); assert.equal(item.description,description);
    assert.equal(item.datePublished,attr(tags(main,"time")[0],"datetime"));
    assert(Number.isFinite(Date.parse(item.datePublished)),id);
    if (!excluded) articles.add(id);
  }
  if (/\/(contact|kontakt)\/$/.test(pathname)) {
    assert(Array.from(description).length >= 110 && Array.from(description).length <=155, id); contacts++;
  }
  if (/\/newscbm_\d+\//.test(pathname)) {
    const number = 1 + Number(pathname.split("/").at(-2))/10;
    assert(title.includes(String(number)) && description.includes(String(number)), id); paged++;
  }
  let level=1;
  for (const el of DomUtils.findAll(e=>/^h[1-6]$/.test(e.name),main.children)) {
    if (pathname==="/en/between-us-2026/" || home) assert(Number(el.name[1]) <= level+1, id + " heading skip");
    level=Number(el.name[1]);
  }
  for (const img of tags(dom,"img")) {
    const src=attr(img,"src");
    assert(fs.existsSync(resolved(src)) && Number(attr(img,"width"))>0 && Number(attr(img,"height"))>0, id + " " + src);
    if (src.includes("/flags/") || ["/assets/banner.webp","/assets/logo-mestecko.webp"].includes(src)) {
      if (src==="/assets/banner.webp") assert.notEqual(attr(img,"loading"),"lazy");
      continue;
    }
    assert(attr(img,"alt")?.trim(), id + " alt " + src);
    imageFiles.add(src); images++;
    if (attr(img,"loading")==="lazy") lazy++;
  }
  for (const a of tags(dom,"a")) {
    const href=attr(a,"href") || "";
    assert(!href.startsWith("http://") && !samples.includes(href), id+" "+href);
  }
}
for (const file of errorPages.keys()) assert(pages.has(origin + "/" + file), file + " missing from output");
for (const id of expected.keys()) assert(pages.has(id), id + " missing from output");
for (const [id, family] of pages) {
  for (const dest of Object.values(family)) {
    assert(sitemap.has(dest), id + " linked noindex " + dest);
    assert.deepEqual(pages.get(dest),family,id + " inconsistent return links from " + dest);
  }
}
for (const url of sitemap.keys()) assert(pages.has(url),url);
const feed = tags(doc("rss/all.xml",true),"item").map(i => text(tags(i,"link")[0]));
assert.equal(new Set(feed).size,feed.length);
assert.deepEqual(new Set(feed),articles);
const redirects = read("_redirects").split(/\r?\n/).map(x=>x.trim().split(/\s+/));
for (const url of samples) {
  assert(!pages.has(origin+url));
  assert(redirects.some(([from,to,status])=>from===url && status==="301" && sitemap.has(origin+to)),url);
}
assert(fs.readFileSync(path.join(dir,"favicon.ico")).equals(fs.readFileSync(path.join(dir,"assets/projektz.ico"))));
for (const [base,list] of Object.entries(pagination)) for (const offset of list.offsets) {
  const request = new Request(origin + base + "?" + list.key + "=" + offset);
  const actual = await onRequest({request, env:{ASSETS:{fetch:r=>r.url}},next:()=>null});
  assert.equal(actual,origin + base + list.key + "/" + offset + "/"); assert(pages.has(actual));
}
assert.deepEqual(Object.keys(counts).sort(),[...languages].sort());
assert.equal(homeCount,8); assert.equal(contacts,7);
console.log(JSON.stringify({html:pages.size, byLanguage:counts, sitemap:sitemap.size, noindexFollow:noindex.length,
  removed301:samples.length, rss:feed.length, socialCards:cards, homeGraphs:homeCount, paginated:paged,
  contentImages:images, distinctImages:imageFiles.size, lazyContentImages:lazy, contactDescriptions:contacts},null,2));
