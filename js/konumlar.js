// Harita konumları (OpenStreetMap / Nominatim, 2026-12-19). [enlem, boylam]
// Mahalle konumu mahallenin ortası; ilanların tam adresi e-postalarda olmadığı için
// harita mahalle düzeyindedir. Listede olmayan bir mahalleden ilan gelirse uygulama
// konumunu OpenStreetMap'ten bir kez sorar ve telefonda saklar.
// Anahtar: "ilçe|mahalle" (küçük harf, "Mahallesi" eki olmadan) — puanla.js ile aynı.
export const MAHALLE_KONUMLARI = {
  'küçükçekmece|atakent': [41.05533, 28.78193],
  'bağcılar|15 temmuz': [41.03791, 28.81953],
  'başakşehir|ziya gökalp': [41.07518, 28.78791],
  'bahçelievler|yenibosna merkez': [41.01349, 28.82513],
  'küçükçekmece|mehmet akif': [41.05310, 28.80586],
  'bağcılar|bağlar': [41.02289, 28.82483],
  'bakırköy|ataköy 7-8-9-10. kısım': [40.98639, 28.84647],
};

// M9 durakları, Ataköy'den Olimpiyat'a sırayla.
// "Atatürk Mahallesi" durağı OSM'de bulunamadı; komşu duraklar arasından tahmini.
export const M9_KONUMLARI = [
  ['Ataköy', 40.98023, 28.85623],
  ['Yenibosna', 40.98940, 28.83682],
  ['Çobançeşme', 40.99974, 28.82261],
  ['29 Ekim Cumhuriyet', 41.00617, 28.81861],
  ['Doğu Sanayi', 41.01494, 28.81792],
  ['Mimar Sinan', 41.02509, 28.81658],
  ['15 Temmuz', 41.03689, 28.81400],
  ['Halkalı Caddesi', 41.04501, 28.80651],
  ['Atatürk Mahallesi', 41.05200, 28.80250],
  ['Bahariye', 41.05847, 28.79930],
  ['MASKO', 41.06411, 28.80414],
  ['İkitelli Sanayi', 41.07113, 28.80390],
  ['Ziya Gökalp Mahallesi', 41.07455, 28.78645],
  ['Olimpiyat', 41.07957, 28.76724],
];

// Deniz'in iş yeri.
export const VIZYON_PARK = [41.00285, 28.81983];

// Site / rezidans konumları (K-029): ilan başlığında ya da açıklamasında site adı geçiyorsa ilan
// haritada o sitenin yerinde gösterilir. Konumlar OpenStreetMap (Nominatim) aramasıyla bir kez
// bulundu (2026-12-19); emin olunamayanlar (başka ilçeye ya da başka bir yere düşenler) alınmadı.
export const SITE_KONUMLARI = [
  [/nurol\s*park/, 41.04127, 28.81062, 'Nurol Park'],
  [/ng\s*resi[dz]/, 41.04388, 28.81178, 'NG Residence'],
  [/toya\s*next/, 41.04395, 28.81054, 'Toya Next'],
  [/karmar|sakura/, 41.03839, 28.81764, 'Karmar Sakura'],
  [/home\s*aves/, 41.03857, 28.81856, 'Home Aves'],
  [/sur\s*yapı|suryapı|corr[iı]dor/, 41.02067, 28.82317, 'Sur Yapı Corridor'],
  [/motto/, 41.02867, 28.82166, 'Motto İstanbul'],
  [/mall\s*of\s*[iı]stanbul/, 41.06323, 28.80756, 'Mall of İstanbul'],
  [/my\s*world|ağaoğlu/, 41.06624, 28.7771, 'Ağaoğlu My World Europe'],
  [/yuvam\s*başakşehir/, 41.0764, 28.78932, 'Yuvam Başakşehir'],
  [/masko\s*evleri/, 41.07322, 28.79211, 'Kiptaş Masko Evleri'],
  [/ayazma\s*(emlak|konak|konut)/, 41.07399, 28.7771, 'Ayazma Emlak Konutları'],
  [/huzzak/, 41.0767, 28.78186, 'Huzzak Vadi'],
  [/hayat\s*park/, 41.07879, 28.78505, 'Hayatpark'],
  [/nidapark|nida\s*park/, 41.09287, 28.7757, 'Nidapark'],
  [/mavera/, 41.08502, 28.77306, 'Mavera Comfort'],
  [/tema\s*[iı]stanbul|tema\s*world/, 41.05332, 28.77009, 'Tema İstanbul'],
  [/park\s*aparts/, 41.03856, 28.76303, 'Soyak Park Aparts'],
  [/evostar/, 41.0364, 28.76674, 'Soyak Evostar'],
  [/olymp[iı]akent|ol[iı]mp[iı]akent/, 41.04947, 28.78509, 'Soyak Olympiakent'],
  [/bosphorus\s*c[iı]ty/, 41.04792, 28.76047, 'Bosphorus City'],
  [/[iı]stanbul\s*saray/, 41.04331, 28.7654, 'İstanbul Sarayları'],
  [/miks/, 41.05753, 28.75831, 'Dumankaya Miks'],
  [/manolya\s*evler/, 41.03931, 28.77648, 'TOKİ Manolya Evleri'],
  [/arena\s*park|arenapark/, 41.05387, 28.79092, 'Arenapark çevresi'],
  [/ege\s*yakası/, 41.04475, 28.76693, 'Ege Yakası'],
  [/lounge/, 41.04002, 28.76506, 'İstanbul Lounge'],
  [/nef\s*(ataköy\s*)?22|nef22/, 40.99113, 28.83492, 'Nef Ataköy 22'],
  [/[iı]stwest/, 41.00921, 28.81557, 'İstwest'],
];

// Başlıktan/açıklamadan "X Sitesi", "X Residence" gibi bir yer adı çıkarır (K-031).
// Google'a yazı olarak verilir; Google o siteyi kendisi bulur.
const SITE_TURU = /([\p{L}\d.]+(?:\s+[\p{L}\d.]+){0,3})\s+(sitesi|residence|rezidans|konakları|konutları|evleri|towers?|park evleri)/u;
const DOLGU = new Set(['mah', 'mah.', 'mahallesi', 'merkez', 'kiralık', 'kiralik', 'sahibinden', 'satılık', 'eşyalı', 'esyali', 'lüks', 'yeni', 'sıfır', 've', 'de', 'da', 'içinde', 'içi', 'site', 'sitede', 'metroya', 'yakın', 'daire', '1+1', '2+1', '3+1', '4+1', 'cad.', 'sok.', 'no']);
export function siteAdiCikar(ilan) {
  const bilinen = siteBul(ilan);
  if (bilinen) return bilinen.ad;
  const t = `${ilan.baslik ?? ''}. ${ilan.aciklama ?? ''}`.toLocaleLowerCase('tr').replace(/['’](n?[dt][ae]|n[iı]n|y[ae])\b/g, '');
  const m = t.match(SITE_TURU);
  if (!m) return null;
  const yerAdlari = new Set(`${ilan.mahalle ?? ''} ${ilan.ilce ?? ''}`.toLocaleLowerCase('tr').split(/\s+/));
  const kelimeler = m[1].split(/\s+/).filter((k) => !DOLGU.has(k) && !yerAdlari.has(k));
  if (!kelimeler.length) return null;
  const buyuk = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
  return [...kelimeler.slice(-3), m[2]].map(buyuk).join(' ');
}

// Yalnızca kullanıcı düğmeye bastığında, tek sorgu (OpenStreetMap Nominatim, ücretsiz).
export async function siteAra(ad, ilan) {
  const il = ilan.il ?? 'İstanbul';
  const q = [ad, ilan.ilce, il].filter(Boolean).join(', ');
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=tr${il === 'İstanbul' ? '&viewbox=27.9,41.6,29.95,40.8&bounded=1' : ''}&q=${encodeURIComponent(q)}`;
  try {
    const r = await fetch(url, { headers: { 'Accept-Language': 'tr' } });
    const [s] = await r.json();
    return s ? [Number(s.lat), Number(s.lon)] : null;
  } catch { return null; }
}

export function siteBul(ilan) {
  if (ilan.il && ilan.il !== 'İstanbul') return null; // site listesi yalnızca İstanbul
  const t = `${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`.toLocaleLowerCase('tr');
  const s = SITE_KONUMLARI.find(([r]) => r.test(t));
  return s ? { ad: s[3], konum: [s[1], s[2]] } : null;
}
