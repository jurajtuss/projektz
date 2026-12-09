// Run against a production build, or against a directory containing a copy of the live HTML.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {DomUtils, parseDocument} from "htmlparser2";
import yaml from "js-yaml";

const root = path.resolve(process.argv[2] || "dist");
const origin = "https://www.projektz.sk";
const all = (node, tag) => DomUtils.getElementsByTagName(tag, node.children);
const text = node => DomUtils.innerText(node).replace(/\s+/gu, " ").trim();
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const doc = url => parseDocument(read(path.join(decodeURIComponent(url),"index.html")));
const classed = (node, name) => DomUtils.findOne(el => el.attribs.class?.split(/\s+/u).includes(name), node.children);
const paths = new Map(), oldPaths = new Map(), keys = new Map();
for (const lang of ["sk","de"]) {
  for (const name of fs.readdirSync("src/obsah/" + lang)) {
    if (!name.endsWith(".html")) continue;
    const source = fs.readFileSync(path.join("src/obsah",lang,name),"utf8");
    const {translationKey, permalink} = yaml.load(source.split("---\n",2)[1]);
    if (!translationKey) continue;
    const url = permalink.replace(/index\.html$/u, "");
    paths.set(lang + "/" + translationKey,url);
    keys.set(url, translationKey);
    if (lang === "de" && /^articles-\d+$/u.test(translationKey)) {
      oldPaths.set(translationKey, "/news/" + name.slice(5,-5) + "/");
    }
  }
}
function article(lang,n) {
  const page = doc(paths.get(lang+"/articles-"+n)), reading = classed(page,"reading");
  const blocks = reading.children.filter(el => ["p","h2","h3","blockquote"].includes(el.name) && el.attribs.class !== "continue-reading");
  const links = blocks.flatMap(el => all(el,"a").map(a => new URL(a.attribs.href,origin)));
  return {page,blocks,links,body:blocks.map(text).join("\n")};
}
function sourceLink(url) {
  if (url.origin === origin) {
    if (["/","/uvod/","/de/"].includes(url.pathname)) return "intro";
    return keys.get(decodeURIComponent(url.pathname)) || url.pathname;
  }
  return url.hostname.replace(/^www\./u,"") + decodeURI(url.pathname).replace(/\/$/u,"") + url.search + url.hash;
}
const entries = new Map();
for (const [k,u] of paths) {
  if (!/^de\/articles(?:-page-\d+)?$/u.test(k)) continue;
  for (const el of all(doc(u),"article").filter(el=>el.attribs.class==="entry")) {
    const link=all(all(el,"h2")[0],"a")[0];
    assert(!entries.has(link.attribs.href),u);
    entries.set(link.attribs.href,text(link));
  }
}
for (const [pageKey, source, target] of [["articles",6,5],["articles-page-10",13,12]]) {
  const list=doc(paths.get("de/"+pageKey));
  const entry=all(list,"article").find(el=>el.attribs.class==="entry" && text(all(el,"h2")[0]).startsWith(source+"/"));
  assert(all(all(entry,"p")[0],"a").some(link=>link.attribs.href===paths.get("de/articles-"+target)),"Excerpt link "+source+" → "+target);
}
assert.equal(entries.size,44);
const dePaths=new Set([...paths].filter(([key])=>key.startsWith("de/")).map(([,value])=>value));
let internal=0;
function checkLinks(node,id,inAnchor=false) {
  if (node.type === "text" && !inAnchor) {
    assert.doesNotMatch(node.data,/(?:www\.)?projektz(?:\.webnode)?\.sk\s*\/news\/|(?:^|\s)\/news\//iu,id);
  }
  if (node.name === "a") {
    const url = new URL(node.attribs.href,origin);
    if (url.origin===origin && url.pathname.startsWith("/news/")) {
      assert(dePaths.has(decodeURIComponent(url.pathname)),id + " → " + url.pathname);
      assert(fs.existsSync(path.join(root,decodeURIComponent(url.pathname),"index.html")),url.pathname);
      for (const match of text(node).matchAll(/projektz\.sk(\/news\/[^\s]+)/giu))
        assert.equal(decodeURIComponent(match[1]),decodeURIComponent(url.pathname),id+" link label");
      internal++;
    }
  }
  for(const child of node.children || []) checkLinks(child,id,inAnchor || node.name==="a");
}
const essays=new Map();
for (let n=1;n<=44;n++) {
  const id=paths.get("de/articles-"+n), de=article("de",n);
  essays.set(n,de);
  const title=text(all(de.page,"h1")[0]);
  assert.equal(title,entries.get(id),id);
  assert.notEqual(title,title.toUpperCase(),id+" all caps");
  assert.doesNotMatch(de.body,/Es wird übersetzt\.|Ich kann leider keine Links öffnen|hier ist eine Übersetzung des Satzes/iu,id);
  de.blocks.forEach(block=>checkLinks(block,id));
}
for(const [k,u] of paths) {
  if (/^de\/articles(?:-page-\d+)?$/u.test(k)) checkLinks(all(doc(u),"main")[0],u);
}
for (const n of [13,20,21,24]) {
  const de=essays.get(n), sk=article("sk",n);
  assert.deepEqual(de.blocks.map(el=>el.name),sk.blocks.map(el=>el.name),"German/Slovak block order #"+n);
  assert.deepEqual(de.links.map(sourceLink).sort(),sk.links.map(sourceLink).sort(),"Source references #"+n);
}
const keyPhrases = new Map([
  [13, [/japanisch/iu,/solange.{0,60}Neid und Hass/iu,/7,35\s*(?:bis|[–-])\s*7,4/iu]],
  [19,[/Viertel\s+Teelöffel\s+Ascorbinsäure/iu,/halben Teelöffel (?:Küchen)?salz/iu,/niedrigeren (?:Blut-?)?pH/iu]],
  [21,[/Kasachstan/iu]], [24,[/29\.\s*Januar/iu,/24\.\s*Februar/iu,/Samo Chalupka/iu]],
  [26,[/echten Pocken/iu,/ihnen gegenüber passiv/iu]],
  [27,[/DAS PASSSPIEL/u,/slowakischen? Politiker/iu,/Einfluss zu entziehen/iu]],
  [31,[/Chihuahuas/iu,/Manipulationserfolge/iu]], [32,[/Weg zueinander/iu,/schöpferische Arbeit/iu,/INCHEBA/iu]],
  [37,[/Einpark.{0,35}Incheba/iu,/Spülboy/iu,/Pilsner Hladinka/iu]],
  [42,[/durch Informationen die Desinformation/iu,/dazu dienen sollen/iu]]
]);
for (const [n,patterns] of keyPhrases) for (const pattern of patterns) assert.match(essays.get(n).body,pattern,"Essay "+n+" "+pattern);
assert(essays.get(21).blocks.filter(el=>el.name==="h2").length===11);
for(const host of ["jurajtuss.blog.pravda.sk","blog.hlavnespravy.sk"]) assert(essays.get(31).links.some(url=>url.hostname===host),host);
const redirects = fs.readFileSync("hosting/_redirects","utf8").trim().split(/\r?\n/u).map(line=>line.split(/\s+/u));
const sitemap=read("sitemap.xml"), feed=read("rss/all.xml");
const relocated=[];
for(const [key,old] of oldPaths) {
  const target=paths.get("de/"+key);
  if(old===target) continue;
  relocated.push(Number(key.slice(9)));
  for(const alias of [old,old.slice(0,-1),old+"index.html"])
    assert(redirects.some(([from,to,status])=>from===alias && to===target && status==="301"),alias);
  assert(sitemap.includes("<loc>"+origin+target+"</loc>") && !sitemap.includes(origin+old),key);
  assert(feed.includes("<link>"+origin+target+"</link>") && !feed.includes(origin+old),key);
}
assert.deepEqual(relocated.sort((a,b)=>a-b),[1,8,17,20,24,28,32,37,40]);
console.log("German OK: 44 essays, 44 listing entries, "+internal+" German article links in the texts and listings, "+relocated.length+" permanent URL moves.");
