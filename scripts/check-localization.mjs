// Run on the generated site with npm run check:l10n [-- path/to/dist].
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {parseDocument, DomUtils} from "htmlparser2";
import ui from "../src/_data/locales.json" with {type:"json"};
import navigation from "../src/_data/navigation.json" with {type:"json"};

const dir = path.resolve(process.argv[2] || "dist");
const doc = file => parseDocument(fs.readFileSync(path.join(dir, file), "utf8"));
const all = (root, tag) => DomUtils.getElementsByTagName(tag, root.children);
const first = (root, tag) => all(root, tag)[0];
const text = el => DomUtils.textContent(el).replace(/\s+/gu, " ").trim();
const sitePath = url => decodeURIComponent(new URL(url, "https://www.projektz.sk").pathname);
const urlDoc = url => doc(sitePath(url).slice(1) + "index.html");
const section = (lang, key) => urlDoc(navigation[lang].find(([label]) => label === key)[2]);
const entryLinks = dom => all(first(dom, "main"), "article").filter(el => el.attribs.class === "entry")
  .map(el => ({a:first(first(el, "h2"), "a"), summary:first(el, "p")}));
const assertAbsent = (value, phrases, page) => {
  for (const phrase of phrases) assert(!value.toLocaleLowerCase().includes(phrase.toLocaleLowerCase()), page + " contains " + phrase);
};
const oldPhrases = {
  en:["as simple as a slap","the present tense is the only","make an action of the type","does not do so out of passion","dispose of the needed","having appropriated the knowledge","Boo-boo-boo","stinks of tripping","bring closer to you","bring my project closer to you","I will not address everyone","bounce in your own direction","a certain time it takes","we interchange for human abilities","from which they did not know how to help themselves","problematique","we would still be buried","just to be sure people","yourselves with the help of experiences","will no longer perish","Project:Z"],
  de:["Verständnis und Verständnis","nicht aus Leidenschaft","alle Stress","an Alter,","Nach mir ist das Böse","uns Freude und Glück verhindern","uns jeden Widerstand verhindern","schrecklicher Schrecken","Sonst stelle ich mich Ihnen vor","einfach wie eine Ohrfeige","lassen Sie sich nicht fangen","stinkt immer nach Stolpern","Zur Sicherheit befinden sich die Menschen"],
  fr:["ce singe les a presque tirés","que en soi","compréhension et de la compréhension","pas par passion","échangeons contre des capacités","je fais une action","je n’adresserai pas tout le monde","n’a pas approprié","empêchent la joie","simple comme une gifle","sent toujours le trébuchement","vous rapprocher les pensées","vous rapprocher mon projet","ne périra plus","Pour être sûrs les gens"],
  hu:["saját irányba pattanhatok","a építőegysége","a egész lehetőségeinek","a élet","a emberi fajták","a összekapcsolt fejek","a ostobaságban","össpontosít","megeszszük","a Česká pivničkében","e mellett a teória mellett","„ immár örökké","Nézzetek a közeleitekre","láttassam","láttatás","láttató","nem szenvedélyből","egyszerű, mint egy pofon","botlást szaglik","Biztonság kedvéért a jelenben nem is"],
  ru:["тот организационный чудо","наш собственный развитие","они не хотят нас влиять","мешают нам радости и счастью","помешало бы нам любому сопротивлению","проходят своим собственным развитием","влияния, развития и развития","понимание и понимание","встретились с внушением","делает это не из страсти","каждый один","каждое одно","Иначе представлюсь","приближать вам мысли","приближу вам свой проект","просто как пощёчина","не дайте себя поймать","наблюдённые опыты","пахнет спотыканием","На всякий случай люди в настоящем","Держим кулаки, друзья"],
  "zh-cn":["灭菌","现在时","出于激情","向你们靠近","当文明会比我们","bla-bla","简单得像一记耳光","可怕的恐怖","绊到路缘的味道","为保险起见，人们甚至不太处在现在","在科学和新研究中","项目：Z","项目:Z","Z计划"],
};
const oldCount = {sk:"štyrmi spôsobmi", en:"four ways", de:"vier Arten", fr:"quatre manières", hu:"négyféleképpen", ru:"четырьмя способами", "zh-cn":"四种方式"};
const threeWays = {sk:/tromi spôsobmi/i, en:/three ways/i, de:/drei (?:Arten|Möglichkeiten|Weisen)/i, fr:/trois (?:manières|façons|moyens)/i, hu:/háromféleképpen|három módon/i, ru:/тремя способами/i, "zh-cn":/三种(?:方式|方法)/};
const conjunction = {sk:"alebo", en:"or", de:"oder", fr:"ou", hu:"vagy", ru:"или", "zh-cn":"或"};
const oldNames = {de:"Wissenschaftliche Erfindungen",fr:"Inventions scientifiques",hu:"Tudományos feltalálások","zh-cn":"科学发明"};
const files = fs.readdirSync(dir, {recursive:true}).filter(file => file.endsWith(".html"));
for (const file of files) {
  const page=doc(file), lang=first(page,"html").attribs.lang, copy=ui[lang];
  const brand=all(first(page,"header"),"a").find(el=>el.attribs.class==="brand");
  assert.equal(brand.attribs["aria-label"], ["Projekt:Z",copy.story,copy.game,copy.languages].join(" · "),file);
  const footer=all(first(page,"footer"),"p").map(text);
  assert.deepEqual(footer,["Juraj Tušš © 1.8.2018", ...(copy.translationCredit ? [copy.translationCredit] : [])],file);
  if (lang==="zh-cn") assertAbsent(text(first(page,"main")), ["项目：Z","项目:Z","Z计划"], file);
}
// The archive links to the current articles; old Webnode bookmarks redirect.
const redirectLines = fs.readFileSync(path.join(dir, "_redirects"), "utf8").split(/\r?\n/);
const chineseListings = files.filter(f => /^zh-cn\/clanky\/(?:newscbm_\d+\/\d+\/)?index\.html$/.test(f));
let chineseExcerpts = 0;
for (const file of chineseListings) {
  for (const {a,summary} of entryLinks(doc(file))) {
    assert(Array.from(text(summary)).length <= 120, file + " long excerpt: " + text(a));
    assert(text(summary).length >= 20, file + " incomplete excerpt: " + text(a));
    const article = urlDoc(a.attribs.href);
    assert.equal(first(article,"html").attribs.lang,"zh-cn",a.attribs.href);
    if (/^4\s*\//.test(text(a))) {
      const currentPath = "/news/4-全球化-民族与种族主义/";
      assert.equal(sitePath(a.attribs.href), currentPath);
      assert(redirectLines.includes(encodeURI("/news/4-全球化和種族主義/") + " " + encodeURI(currentPath) + " 301"));
      assert(!text(a).includes("種"), "traditional character in the displayed title of the fourth essay");
    }
    chineseExcerpts++;
  }
}
assert.equal(chineseExcerpts,44);
let chapters=0;
for (const lang of Object.keys(ui)) {
  const intro=first(section(lang,"intro"),"main");
  assert.equal(all(intro,"h2").length,4,lang);
  assert.equal(new Set(all(intro,"h2").map(text)).size,4,lang);
  assert.equal(all(intro,"blockquote").length,12,lang+" highlighted passages");
  assertAbsent(text(intro),oldPhrases[lang] || [],lang);
  if (lang==="en") {
    const options=all(intro,"p").filter(p=>/^\s*[123]\s*\//.test(text(p)));
    assert.deepEqual(options.map(p=>text(p).slice(0,1)),["1","2","3"]);
  }
  const support=first(section(lang,"support"),"main"), body=text(support);
  assertAbsent(body, [oldCount[lang]], lang+" support");
  assert.match(body, threeWays[lang], lang+" support");
  const ways=all(support,"strong").map(text).filter(s=>/^\d\s*[/／]/u.test(s));
  assert.deepEqual(ways.map(s=>s[0]),["1","2","3"],lang);
  const payment=all(support,"p").find(p=>all(p,"a").some(a=>a.attribs.href?.includes("paypal.me")));
  assert.match(text(payment),new RegExp("PayPal,?\\s*"+conjunction[lang]+"\\s*Ko-fi","iu"),lang);
  assert(all(payment,"a").some(a=>a.attribs.href==="https://ko-fi.com/jurajtuss"));
  if (lang!=="sk") assert.doesNotMatch(body, /\b(?:BA|BB|TT)\b/,lang);
  if (lang==="hu") assertAbsent(body,["tárgyba/üzenet","amely szórakoztat titeket","fordítókra/fordítónőkre","A Z-projekt"],lang);
  if (lang==="ru") assertAbsent(body,["в теме/предмете сообщения"],lang);

  const error=doc(lang==="sk"?"404.html":lang+"/404.html");
  assert.equal(first(error,"html").attribs.lang,lang);
  assert.equal(text(first(first(error,"main"),"h1")),ui[lang].notFound);
  if (lang==="sk") assert(text(first(error,"main")).includes(ui.en.notFound));

  if (lang in oldNames) {
    const entries=entryLinks(section(lang,"articles"));
    const article=first(urlDoc(entries[0].a.attribs.href),"main");
    assertAbsent(text(entries[0].a),[oldNames[lang]],lang);
    assert.equal(text(entries[0].a).toLocaleLowerCase(),text(first(article,"h1")).toLocaleLowerCase(),lang);
    if (lang==="fr" || lang==="zh-cn") {
      const target=entries[4].a.attribs.href;
      assert(all(entries[5].summary,"a").some(a=>sitePath(a.attribs.href)===sitePath(target)),lang+" essay 6 → 5");
      assertAbsent(text(entries[5].summary),["miesto-prepojenia"],lang);
    }
  }
  if (lang==="sk" || lang==="en") {
    const series=section(lang,"series");
    assert(all(first(series,"main"),"a").some(a=>a.attribs.href==="https://ko-fi.com/jurajtuss"));
    for (const {a} of entryLinks(series).filter(({a})=>/^[1-4]\s*\//.test(text(a)))) {
      const article=first(urlDoc(a.attribs.href),"main");
      assert.equal(text(first(article,"h1")).toLocaleLowerCase(),text(a).toLocaleLowerCase(),a.attribs.href);
      chapters++;
    }
  }
}
assert.equal(chapters,8);
const townSk=section("sk","game");
const islandSk=all(first(townSk,"main"),"img").find(img=>img.attribs.src==="/assets/mestecko-vedomosti-sk.webp");
assert(islandSk?.attribs.alt.includes("Mestečka vedomostí"));
const town=section("en","game");
const island=all(first(town,"main"),"img").find(img=>img.attribs.src==="/assets/mestecko-vedomosti.webp");
assert(island.attribs.alt.includes(text(first(first(town,"main"),"h1"))));
console.log("Localization OK:",files.length,"HTML pages, 7 languages, 7 introductions, 7 support pages, 7 error pages and",chapters,"chapter links.");
