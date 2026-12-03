const original = "https://www.projektz.sk";
const game = "https://jurajtuss.github.io/mestecko-vedomosti/hra/index.html";

export default {
  languages: [
    ["sk", "Slovenčina", original + "/uvod/"], ["en", "English", "/en/"],
    ["ru", "Русский", original + "/ru/"], ["zh-cn", "中文（简体）", original + "/zh-cn/"],
    ["de", "Deutsch", original + "/de/"], ["fr", "Français", original + "/fr/"],
    ["hu", "Magyar", original + "/hu/"]
  ],
  nav: {
    sk: [
      ["welcome", "Vitajte", "/"], ["intro", "Úvod", original + "/uvod/"],
      ["articles", "Články", original + "/clanky/"], ["series", "Medzi nami (2026)", original + "/medzi-nami-2026/"],
      ["game", "Mestečko vedomostí", game], ["support", "Podpora", original + "/podpora/"],
      ["contact", "Kontakt", original + "/kontakt/"]
    ],
    en: [
      ["introduction", "Introduction", "/en/"], ["articles", "Articles", original + "/articles/"],
      ["series", "Between Us (2026)", original + "/en/between-us-2026/"],
      ["game", "Know It Town", game], ["support", "Support", original + "/support/"], ["contact", "Contact", original + "/contact/"]
    ]
  }
};
