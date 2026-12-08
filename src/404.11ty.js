export default class {
  data() {
    return {
      layout: "zaklad.njk",
      kind: "error",
      pagination: { data: "locales", size: 1, alias: "errorLang" },
      permalink: ({errorLang}) => errorLang === "sk" ? "/404.html" : "/" + errorLang + "/404.html",
      eleventyComputed: {
        lang: ({errorLang}) => errorLang,
        heading: ({locales, errorLang}) => locales[errorLang].notFound,
        title: ({locales, errorLang}) => "404 · " + locales[errorLang].notFound + " | Projekt:Z",
      },
    };
  }

  render({errorLang, locales, navigation}) {
    const [, , articles] = navigation[errorLang].find(([key]) => key === "articles");
    const ui = locales[errorLang];
    // Unprefixed article URLs in every language also fall back to the root 404.
    const fallback = errorLang === "sk"
      ? '<p lang="en">Page not found. <a href="/en/">Go to the English home page</a>.</p>'
      : "";
    return '<p><a href="' + articles + '">' + ui.browseArticles + '</a> · <a href="/">' +
      ui.chooseLanguage + '</a></p>' + fallback;
  }
}
