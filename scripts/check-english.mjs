// Check the published HTML against its Slovak counterpart and the English article index.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {DomUtils, parseDocument} from "htmlparser2";
import yaml from "js-yaml";

const root = path.resolve(process.argv[2] || "dist");
const origin = "https://www.projektz.sk";
const all = (node, tag) => DomUtils.getElementsByTagName(tag, node.children);
const text = node => DomUtils.innerText(node).replace(/\s+/gu, " ").trim();
const byClass = (node, name) => DomUtils.findOne(el => el.attribs.class?.split(/\s+/u).includes(name), node.children);
const urls = {sk:new Map(), en:new Map()};
for (const lang of Object.keys(urls)) {
  for (const name of fs.readdirSync("src/obsah/" + lang)) {
    if (!name.endsWith(".html")) continue;
    const source = fs.readFileSync(path.join("src/obsah",lang,name),"utf8");
    const data = yaml.load(source.split("---\n", 2)[1]);
    if (data.translationKey) urls[lang].set(data.translationKey, data.permalink.replace(/index\.html$/u, ""));
  }
}
function page(url) {
  return parseDocument(fs.readFileSync(path.join(root, decodeURIComponent(url), "index.html"), "utf8"));
}
function article(lang, number) {
  const dom = page(urls[lang].get("articles-" + number));
  const reading = byClass(dom, "reading");
  const blocks = reading.children.filter(el => ["p","h2","h3","blockquote"].includes(el.name) && el.attribs.class !== "continue-reading");
  const links = blocks.flatMap(el => all(el, "a").map(a => a.attribs.href));
  return {dom, blocks, links, body:blocks.map(text).join("\n")};
}
const essays = new Map();
for (let n = 1; n <= 44; n++) essays.set(n, article("en", n));
const englishPaths = new Set(urls.en.values());
for (const [n, {dom, links}] of essays) {
  const h1 = text(all(dom, "h1")[0]);
  assert(h1.startsWith(n + "/ "), h1);
  assert.notEqual(h1, h1.toUpperCase(), h1);
  for (const href of links) {
    const target = new URL(href, origin);
    if (target.origin === origin && target.pathname.startsWith("/news/")) {
      assert(englishPaths.has(target.pathname), n + ": " + href);
      assert(fs.existsSync(path.join(root, decodeURIComponent(target.pathname), "index.html")), href);
    }
  }
}
const listed = new Set();
for (const [key, url] of urls.en) {
  if (!/^articles(?:-page-\d+)?$/u.test(key)) continue;
  const entries = all(page(url), "article").filter(el => el.attribs.class === "entry");
  for (const entry of entries) {
    const link = all(all(entry,"h2")[0],"a")[0];
    const label = text(link), n = Number.parseInt(label,10);
    assert.equal(link.attribs.href, urls.en.get("articles-" + n));
    assert.equal(label, text(all(essays.get(n).dom,"h1")[0]));
    assert(!listed.has(n), label);
    listed.add(n);
  }
}
assert.equal(listed.size, 44);
const comparable = [13,20,21,23,24];
for (const n of comparable) {
  const sk = article("sk", n), en = essays.get(n);
  assert.deepEqual(en.blocks.map(el=>el.name), sk.blocks.map(el=>el.name), "Block order in essay " + n);
  assert.equal(en.links.length, sk.links.length, "Source links in essay " + n);
}
const markers = new Map([
  [13,["THE GOAL OF THE CORPORATE ELITE","SLOVAKIA’S ROLE DURING THE CORONAVIRUS CRISIS","A DECISIVE EVENT THIS SEPTEMBER","HELL ON EARTH","THE LIMIT OF WHAT IS PERMITTED","Japanese cities","for as long as envy and hatred prevail"]],
  [19,["roughly a quarter of a teaspoon of ascorbic acid","a lower blood pH"]],
  [20,["Decentralisation is the path of life","Each of us is an utterly unique","WE’RE ALREADY BURNING!"]],
  [21,["FUTURE OUTLOOK"]], [23,["1/ Conceptual power","5/ Executive power","David","two masters"]],
  [24,["29 January.","24 February.","WAS MILITARY INTERVENTION NECESSARY?","Samo Chalupka"]],
  [32,["find our way to one another","I will be happy to serve you","Juraj Tušš"]],
  [37,["near Einpark, across from Incheba"]]
]);
for (const [n, phrases] of markers) {
  for (const phrase of phrases) assert(essays.get(n).body.includes(phrase), n + ": " + phrase);
}
for (const [n,re] of [[4,/Advantage have nations|In this era, people are divided into smaller units/i],
  [21,/CONTINUED ANALYSIS|I will proceed with the next section|LOOKING AHEAD/],
  [24,/\*"The European Union|800 years ago\.\*/], [32,/personally, I believe it.s a year, at most two/i]]) {
  assert.doesNotMatch(essays.get(n).body, re, "Essay " + n);
}
for (const [n, title] of [[21,"FUTURE OUTLOOK"],[23,"WHO GOVERNS US, AND HOW?"],[24,"THE RUSSIAN MILITARY OPERATION"]]) {
  assert.equal(essays.get(n).blocks.filter(block=>text(block) === title).length,1,title);
}
assert(all(essays.get(24).dom,"em").some(el=>text(el).includes("European Union")));
assert.equal(essays.get(37).body.match(/up to the fill line/gu)?.length,4);
const keyLinks = new Map([
  [6,["/news/5-connection-point/"]],[14,[urls.en.get("articles-13"),urls.en.get("articles-5")]],
  [15,[urls.en.get("articles-14")]],[24,["www.nazorobcana.sk/novinka-sprava-aktualita/"]],
  [25,["cz.sputniknews.com/","doi.org/10.3389/fphy.2020.525731"]],[26,["/vieme-uplatnit-vyraz-house-negro-v-nasej-spolocnosti/"]],
  [29,[urls.en.get("articles-5"),urls.en.get("articles-25")]],[31,["jurajtuss.blog.pravda.sk/2023/03/31/","blog.hlavnespravy.sk/31762/"]]
]);
for (const [n, targets] of keyLinks) {
  for (const target of targets) assert(essays.get(n).links.some(url=>url.includes(target)), n + ": " + target);
}
for (const key of ["prolog",1,2,3,4,5,6,7,8,9]) {
  const reading = byClass(page(urls.en.get("series-" + key)), "reading");
  assert.doesNotMatch(text(reading), /wind-powered windmill thing|you only look it\b|whose a candle is|\b(?:burned|learned|leaned|smelled|dreamed)\b/iu);
  if (key !== "prolog") {
    assert.equal(all(reading,"h2").filter(el=>text(el)==="Below the line").length,1,"Chapter " + key);
    assert(!all(reading,"p").some(el=>/^Below the line\b/iu.test(text(el))),"Chapter " + key);
  }
}
console.log("English OK: 44 essays, 44 index entries, prologue and 9 chapters. Critical sections, links, translation artefacts and British spellings passed.");
