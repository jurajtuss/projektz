# Projekt:Z

Sedemjazykový web Juraja Tušša. Verejné adresy a obsah vychádzajú zo zálohy Projekt:Z z 3. decembra 2026. Zdrojové stránky v `src/obsah/<jazyk>/` obsahujú pôvodnú adresu, titulok, text a pri článku aj dátum. Kľúč `translationKey` spája existujúce preklady. Mapu starých adries obsahuje `mapa_adries.csv`.

## Zostavenie

Použi Node.js 22 alebo novší a spusti:

```sh
npm ci
npm run build
npm run dev
```

Eleventy zapíše výstup do `dist/`. Otvor ho cez miestny server. Na Cloudflare Pages je príkaz zostavenia `npm run build` a výstupný priečinok `dist`. Adresy zoznamov s pôvodným parametrom obslúži `functions/_middleware.js` podľa `paginacia.json`. Na vyskúšanie vrátane smerovania použi Cloudflare Pages alebo Wrangler Pages Dev nad `dist/`.

Predvolené zostavenie používa `noindex`. Pre skúšobné štatistiky nastav v prostredí `CF_ANALYTICS_PREVIEW` na verejný identifikátor samostatného skúšobného webu v Cloudflare Web Analytics. Pre ostré vydanie nastav `SITE_ENV=production` a `CF_ANALYTICS_PRODUCTION` na verejný token z poľa `data-cf-beacon` v meracom skripte pre www.projektz.sk. Aktuálna hodnota je `07643e4cf44a4d3b905af3c9b6c1a88c`. Ak token chýba, je vyplnený jedným opakovaným znakom alebo sa zhoduje so skúšobným, ostré zostavenie sa zastaví. Používaj ručné vloženie meracieho skriptu. V prehľade príslušnej domény v Cloudflare Web Analytics možno filtrovať návštevy a zobrazenia podľa cesty vrátane `/mestecko/` a jazykových variantov. Na úpravu stránky a zostavenie ukážky bez merania prístup do účtu netreba.

## Kontrola SEO

Po produkčnom zostavení spusti `npm run check:seo`. Skript skontroluje aj stránky vyradené z vyhľadávania, spätné jazykové odkazy medzi HTML a sitemapou, RSS, obrázky, náhľady, štruktúrované dáta a pôvodné stránkovacie adresy.

Nehotové preklady označuje v zdroji `noindex: true`. Keď je schválený celý text, odstráň príznak a zostav web. Generátor preklad opäť zahrnie do sitemapy, RSS aj jazykovej skupiny. Dátum `lastmod` čerpá z histórie obsahu a vydania spoločnej šablóny. Pri úprave bez histórie Gitu možno v zdroji uviesť `lastModified` vo formáte YYYY-MM-DD.

## Externé služby

Obrázky, QR kódy, písmo a menu sa načítajú z vlastného webu. Licencia písma je v `src/assets/fonts/OFL.txt`.

- Vydanie s nakonfigurovanými štatistikami načíta pri zobrazení stránky Cloudflare Web Analytics.
- Až po kliknutí sa otvorí zverejnená hra Juraja Tušša na GitHub Pages, prehrávač YouTube, cieľ podpory (PayPal alebo Ko-fi), zdieľanie alebo e-mailový klient. Hra spravuje vlastné uložené pozície a vlastné meranie.
- Formulár registrácie, rubrika Audio a vyhľadávanie sú vyradené. Chýbajúce adresy používajú `404.html` s navigáciou. Pôvodné presmerovania sú v `hosting/_redirects`.

## Skúšobné vydanie na Cloudflare Pages

Skúšobný projekt `projektz-skuska` používa priame nahratie na [projektz-skuska.pages.dev](https://projektz-skuska.pages.dev/). Zdrojovou verziou každého vydania je commit z tohto repozitára. Po zostavení s identifikátorom skúšobného merania vytvor ZIP príkazom `python3 scripts/balik_pages.py ../projektz-skuska.zip` (Python 3.9+). V Cloudflare Pages otvor `projektz-skuska → Create deployment` a nahraj tento ZIP. Pre zachovanie rovnakej skúšobnej adresy vyber vetvu prostredia **Production** tohto samostatného skúšobného projektu. Balík obsahuje statické stránky aj smerovanie všetkých pôvodných stránkovacích parametrov.
