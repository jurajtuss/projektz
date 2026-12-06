const OWNER = 'juraj.tuss@gmail.com';
const BACKEND = 'https://projektz-statistiky.juraj-tuss.workers.dev/';

function doGet(e) {
  if (Session.getActiveUser().getEmail().toLowerCase() !== OWNER) {
    return HtmlService.createHtmlOutput('Vstup má iba vlastník.');
  }
  const params = (e && e.parameter) || {};
  const period = ['dni','tyzdne','mesiace','roky'].includes(params.obdobie) ? params.obdobie : 'dni';
  const page = /^\d{1,5}$/.test(params.strana || '') ? params.strana : '0';
  const result = UrlFetchApp.fetch(BACKEND + '?obdobie=' + period + '&strana=' + page, {
    headers:{Authorization:'Bearer ' + ScriptApp.getIdentityToken()}, followRedirects:false, muteHttpExceptions:true
  });
  if (result.getResponseCode() !== 200) return HtmlService.createHtmlOutput('Súkromný archív sa nepodarilo načítať. Skús stránku obnoviť o chvíľu.');
  const base = ScriptApp.getService().getUrl();
  const html = result.getContentText().replace(/href="\?obdobie=/g, 'target="_top" href="' + base + '?obdobie=')
      .replace('href="https://www.projektz.sk/"', 'target="_top" href="https://www.projektz.sk/"');
  return HtmlService.createHtmlOutput(html).setTitle('Návštevnosť | Projekt:Z').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Shows only the public OAuth client identifier during initial setup.
function identifikatorAplikacie() {
  const jwt = ScriptApp.getIdentityToken();
  if (!jwt) throw new Error('Chýba povolenie Google na overenie identity.');
  const payload = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(jwt.split('.')[1])).getDataAsString());
  console.log(String(payload.aud));
}
