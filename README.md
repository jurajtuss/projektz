# Projekt:Z
Vizuálna vzorka 02 pre migráciu projektz.sk. Zostavenie používa Eleventy a Node.js 22 alebo novší.

```sh
npm ci
npm run build
```

Príkaz `npm run dev` spustí lokálny náhľad. Eleventy vytvorí verejné súbory v priečinku `dist/`.

Vzorka obsahuje slovenskú uvítaciu stránku `/`, anglický úvod `/en/` a článok `/news/44-spolocna-bezpecnost/`. Odkazy na ďalšie rubriky otvárajú pôvodný web. Mestečko vedomostí otvára zverejnenú hru. Vzorka používa lokálne obrázky a písmo, povoľuje otvorenie rozbalených súborov cez `index.html` a má nastavené `noindex`.

Zdrojom obsahu a obrazových podkladov je záloha Projekt:Z z 3. decembra 2026. Súbor `mapa_adries.csv` priraďuje overené adresy k pôvodným súborom v zálohe. Open Sans má licenciu uvedenú v `src/assets/fonts/OFL.txt`.
