import {HOST, groupStart, localDay, midnight, shift} from './archiv.mjs';

const labels = {dni: 'Dni', tyzdne: 'Týždne', mesiace: 'Mesiace', roky: 'Roky'};
const sizes = {dni: 14, tyzdne: 12, mesiace: 12, roky: 10};
const number = new Intl.NumberFormat('sk');
const full = new Intl.DateTimeFormat('sk', {timeZone:'UTC', day:'numeric', month:'numeric', year:'numeric'});
const month = new Intl.DateTimeFormat('sk', {timeZone:'UTC', month:'long', year:'numeric'});
const updated = new Intl.DateTimeFormat('sk', {timeZone:'Europe/Bratislava', dateStyle:'short', timeStyle:'short'});
const style = `
:root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;color:#f6f4f0;background:#151719}
*{box-sizing:border-box}body{margin:0}main{max-width:850px;margin:auto;padding:clamp(16px,5vw,48px)}
header,nav,.cards,footer,.metrics{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:30px}header strong{letter-spacing:.07em}a{color:#ffe09c}
h1{font-size:clamp(2rem,6vw,3rem);letter-spacing:-.04em;margin:0 0 .25em}h2{font-size:1.15rem}
p{margin:.4em 0 1em;color:#d4d4d2}nav{gap:6px;margin:1.2em 0}nav a,footer a{border:1px solid #666b69;padding:8px 14px;border-radius:7px;text-decoration:none;color:inherit}
nav a[aria-current=page]{background:#f0c473;color:#251e12;border-color:#f0c473}
a:focus-visible{outline:3px solid white;outline-offset:3px}.cards{align-items:stretch}.card,section{background:#202326;border:1px solid #3a4143;border-radius:12px;padding:17px}.card{flex:1;min-width:110px}.card b{display:block;font-size:1.65rem}
section{margin-top:18px}section h2{margin:0 0 10px}.metrics{font-size:.88rem;margin-bottom:14px}.vis,.pv{border-left:6px solid #efc675;padding-left:6px}.pv{border-color:#79cfc0}
ol{list-style:none;padding:0;margin:0}.row{display:grid;grid-template-columns:minmax(90px,1fr) minmax(0,2.4fr);align-items:center;gap:10px;padding:7px 0;border-top:1px solid #353b3d}
.track{display:grid;grid-template-columns:minmax(0,1fr) minmax(3ch,auto);gap:7px;align-items:center}
.bar{background:#efc675;height:7px;border-radius:4px}.track+.track .bar{background:#79cfc0}.track b{text-align:right;font-variant-numeric:tabular-nums;font-weight:550}
small{display:block;color:#c0c6c6}.row small{font-size:.72em}footer{justify-content:space-between;margin-top:14px}.foot{font-size:.85rem;margin-top:20px}
`;

function dayLabel(day) { return full.format(new Date(day + 'T12:00:00Z')); }
function keyLabel(key, period) {
  if (period === 'roky') return key.slice(0,4);
  if (period === 'mesiace') return month.format(new Date(key + 'T12:00:00Z'));
  if (period === 'tyzdne') return dayLabel(key) + ' – ' + dayLabel(shift(key,6));
  return dayLabel(key);
}

export function groupDays(rows, period, today) {
  // Coverage begins at the first recorded page view; earlier time is unknown.
  const start = rows.find(row => row.views > 0)?.day;
  if (!start) return [];
  const byDay = new Map(rows.map(row => [row.day,row]));
  const buckets = new Map();
  for (let day = start; day <= today; day = shift(day,1)) {
    const key = groupStart(day,period);
    const bucket = buckets.get(key) || {key,visits:0,views:0,measured:0,missing:false,partial:false};
    const row = byDay.get(day);
    if (row) {
      bucket.visits += row.visits; bucket.views += row.views; bucket.measured++;
      if (row.fetched_at < midnight(shift(day,1))) bucket.partial = true;
    } else {
      bucket.missing = true;
    }
    if (key < start || day === today) bucket.partial = true;
    buckets.set(key,bucket);
  }
  return [...buckets.values()];
}

export function page(rows, params, now = new Date()) {
  const choice = params.get('obdobie');
  const period = Object.hasOwn(labels,choice) ? choice : 'dni';
  const all = groupDays(rows,period,localDay(now));
  const size = sizes[period];
  const last = Math.max(0,Math.ceil(all.length/size)-1);
  const index = Math.max(0,Math.min(last,Math.floor(Number(params.get('strana')))||0));
  const end = all.length-index*size;
  const visible = all.slice(Math.max(0,end-size),end);
  const measured = visible.filter(row=>row.measured);
  const peak = Math.max(1,...measured.map(row=>Math.max(row.visits,row.views)));
  const total = metric => measured.length ? number.format(measured.reduce((n,r)=>n+r[metric],0)) : '—';
  const link = (offset,caption)=>`<a href="?obdobie=${period}&amp;strana=${offset}">${caption}</a>`;
  const series = (value,label)=>`<div class="track"><span class="bar" style="width:${100*value/peak}%"></span><b aria-label="${label}: ${value}">${number.format(value)}</b></div>`;
  const graph = visible.map(row=>`<li class="row"><span>${keyLabel(row.key,period)}${row.missing ? '<small>Chýbajú údaje</small>' : row.partial ? '<small>Časť obdobia</small>' : ''}</span><div>${row.measured ? series(row.visits,'Návštevy')+series(row.views,'Zobrazenia') : '—'}</div></li>`).join('');
  const latest = rows.reduce((max,row)=>row.fetched_at>max?row.fetched_at:max,'');
  const range = visible.length ? keyLabel(visible[0].key,period)+(visible.length>1?' → '+keyLabel(visible.at(-1).key,period):'') : '';
  return `<!doctype html><html lang="sk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Návštevnosť | Projekt:Z</title><style>${style}</style><main>
<header><strong>PROJEKT:Z</strong><a href="https://${HOST}/">Otvoriť verejný web ↗</a></header>
<h1>Návštevnosť</h1><p>${HOST} · Bratislavský čas</p>
<nav aria-label="Zoskupenie údajov">${Object.entries(labels).map(([key,label])=>`<a href="?obdobie=${key}" ${key===period?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
<div class="cards"><div class="card">Návštevy<b>${total('visits')}</b></div><div class="card">Zobrazenia stránok<b>${total('views')}</b></div></div>
<section aria-label="Graf návštevnosti"><h2>${range || 'Prehľad návštevnosti'}</h2>${graph ? '<div class="metrics"><span class="vis">Návštevy</span><span class="pv">Zobrazenia stránok</span></div><ol>'+graph+'</ol>' : '<p>Čakám na prvé namerané zobrazenia.</p>'}</section>
<footer>${index<last?link(index+1,'← Staršie obdobie'):''}${index>0?link(index-1,'Novšie obdobie →'):''}</footer>
<p class="foot">Jedna návšteva môže zahŕňať viac zobrazení stránok.${latest?' Posledná aktualizácia '+updated.format(new Date(latest))+'.':''}</p>
</main></html>`;
}
