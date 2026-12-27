// Konum düğmesi (yer imi, K-031/K-041): ilan sayfasını kullanıcı açar ve düğmeye dokunur;
// sayfadaki haritanın noktası uygulamaya gönderilir. Üç sitede de çalışır.
// Bu işlev yazıya çevrilip yer imine konur: içinde yorum satırı ve yüzde işareti kullanma.
export function konumAl(adres) {
  const yer = location.host;
  const html = () => document.documentElement.innerHTML;
  let kaynak = null, no = null, lat = null, lon = null;
  if (/sahibinden\.com$/.test(yer)) {
    kaynak = 'sahibinden';
    const g = document.getElementById('gmap') || document.querySelector('[data-lat][data-lon]');
    if (g) { lat = g.dataset.lat; lon = g.dataset.lon; no = g.dataset.classifiedId; }
    if (!lat) {
      const h = html();
      const a = h.match(/lat(?:itude)?["'\s:=]+([34]\d\.\d{4,})/i), b = h.match(/(?:lon|lng|longitude)["'\s:=]+([234]\d\.\d{4,})/i);
      if (a && b) { lat = a[1]; lon = b[1]; }
    }
    no = no || (location.href.match(/(\d{8,})/) || [])[1];
  } else if (/hepsiemlak\.com$/.test(yer)) {
    kaynak = 'hepsiemlak';
    no = (location.pathname.match(/(\d{4,}-\d+)/) || [])[1];
    const veri = (window.__NUXT__ && window.__NUXT__.data) || [];
    for (const v of Object.values(veri)) {
      const m = v && v.detailData && v.detailData.mapLocation;
      if (m) { lat = m.lat; lon = m.lon; }
    }
  } else if (/emlakjet\.com$/.test(yer)) {
    kaynak = 'emlakjet';
    no = (location.pathname.match(/-(\d{5,})\/?$/) || [])[1];
    const m = html().match(/coordinates\\*":\{\\*"lat\\*":([\d.]+),\\*"lng\\*":([\d.]+)/);
    if (m) { lat = m[1]; lon = m[2]; }
  } else { alert('Bu düğme sahibinden, Hepsiemlak ve Emlakjet ilan sayfalarında çalışır.'); return; }
  if (!lat || !lon || !no) { alert('Konum bulunamadı. Sayfadaki haritayı ya da Konum bölümünü açıp tekrar dokunun.'); return; }
  location.href = adres + '#/konum/' + kaynak + '-' + no + '/' + lat + '/' + lon;
}
export const yerImi = (adres) => `javascript:(${konumAl.toString().replace(/\s+/g, ' ')})(${JSON.stringify(adres)})`;
