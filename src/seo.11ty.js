import { alternates, indexable, origin } from "../seo/pages.js";
import { lastmod } from "../seo/lastmod.js";
const feeds = ["/sitemap.xml", "/rss/all.xml", "/robots.txt", "/_headers"];
const xml = value => String(value).replace(/[<>&"']/g, char =>
  ({"<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;"})[char]);
const url = path => xml(new URL(path, origin).href);
export default class {
  data() {
    return { outputs: feeds, pagination: { data: "outputs", size: 1, alias: "output" },
      permalink: data => data.output, eleventyExcludeFromCollections: true };
  }
  render({output, collections, site}) {
    if (output === "/robots.txt") return site.production
      ? "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n" : "User-agent: *\nDisallow: /\n";
    if (output === "/_headers") return site.production ? "# Production\n" : "/*\n  X-Robots-Tag: noindex, nofollow\n";
    const pages = collections.all
      .filter(p => p.data.kind && indexable(p.data))
      .sort((a, b) => a.url < b.url ? -1 : a.url > b.url ? 1 : 0);
    const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
    if (output === "/sitemap.xml") {
      const entries = pages.map(p => {
        const links = alternates(p.data, collections.translations).map(other =>
          '<xhtml:link rel="alternate" hreflang="' + xml(other.lang) + '" href="' + url(other.url) + '"/>');
        return '<url><loc>' + url(p.url) + '</loc><lastmod>' + lastmod(p) + '</lastmod>' + links.join("") + '</url>';
      });
      return declaration + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
        entries.join("\n") + '\n</urlset>';
    }
    const articles = pages.filter(p => p.data.kind === "article").sort((a,b) =>
      Date.parse(b.data.dateISO) - Date.parse(a.data.dateISO));
    return declaration + '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>' +
      '<title>Projekt:Z</title><link>' + origin + '/</link><description>Projekt:Z · Články</description>' +
      '<atom:link href="' + origin + '/rss/all.xml" rel="self" type="application/rss+xml"/>' +
      articles.map(p => '<item><title>' + xml(p.data.heading) + '</title><link>' + url(p.url) +
        '</link><guid>' + url(p.url) + '</guid><pubDate>' + new Date(p.data.dateISO).toUTCString() +
        '</pubDate></item>').join("\n") + '</channel></rss>';
  }
}
