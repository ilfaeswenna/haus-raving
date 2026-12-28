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
  // Satılık ilanların mahalle ve ilçeleri (K-045, 2026-12-28). İstanbul dışında anahtar şehirle başlar.
  'Ankara|keçiören|ayvalı': [39.98336, 32.81825],
  'Ankara|polatlı|şehitlik': [39.58219, 32.12594],
  'Ankara|keçiören|etlik': [39.97996, 32.82840],
  'Ankara|keçiören|incirli': [39.98458, 32.84636],
  'Ankara|sincan|saraycık': [39.93881, 32.57710],
  'Ankara|etimesgut|yukarıyurtçu': [39.82308, 32.54978],
  'Ankara|keçiören|yükseltepe': [40.00064, 32.80778],
  'Ankara|keçiören|sancaktepe': [39.99612, 32.81299],
  'Ankara|altındağ|gültepe': [39.94875, 32.88494],
  'Ankara|keçiören|çiçekli': [39.98225, 32.85665],
  'Ankara|keçiören|basınevleri': [39.96965, 32.85312],
  'Ankara|keçiören|tepebaşı': [39.98444, 32.86103],
  'Ankara|keçiören|19 mayıs': [39.98739, 32.85329],
  'Ankara|keçiören|ovacık': [40.00971, 32.83199],
  'Ankara|mamak|aşık veysel': [39.92402, 32.89542],
  'Ankara|mamak|ekin': [39.96117, 32.94330],
  'Ankara|keçiören|karargahtepe': [39.97121, 32.86074],
  'Ankara|mamak|lalahan': [39.99375, 33.11971],
  'Ankara|sincan|yeniçimşit': [39.95014, 32.55293],
  'Ankara|mamak|yeşilbayır': [39.90890, 32.95873],
  'Ankara|çankaya|ileri': [39.92161, 32.86918],
  'Ankara|çankaya|arka topraklık': [39.91862, 32.87255],
  'Ankara|mamak|general zeki doğan': [39.91677, 32.90617],
  'Ankara|sincan|atatürk': [39.96411, 32.58169],
  'Ankara|pursaklar|merkez': [40.03716, 32.89709],
  'Ankara|keçiören|yeşiltepe': [39.99565, 32.89329],
  'Ankara|mamak|dutluk': [39.92018, 32.92690],
  'Ankara|altındağ|battalgazi': [39.96674, 32.92696],
  'Ankara|çankaya|ilkadım': [39.88139, 32.84088],
  'Ankara|yenimahalle|çiğdemtepe': [39.99291, 32.79348],
  'Ankara|mamak|zirvekent': [39.85834, 32.96762],
  'Ankara|etimesgut|topçu': [39.95445, 32.61629],
  'Ankara|çubuk|cumhuriyet': [40.22810, 33.03013],
  'İzmir|konak|turgut reis': [38.40913, 27.11749],
  'İzmir|konak|kılıç reis': [38.40706, 27.11779],
  'İzmir|konak|mithatpaşa': [38.40688, 27.10634],
  'beylikdüzü|cumhuriyet': [41.00983, 28.64125],
  'esenyurt|cumhuriyet': [41.01695, 28.64892],
  'esenyurt|üçevler': [41.02665, 28.68014],
  'beylikdüzü|yakuplu': [40.98842, 28.66974],
  'esenyurt|fatih': [41.02990, 28.67465],
  'esenyurt|barbaros hayrettin paşa': [41.01825, 28.64145],
  'esenyurt|güzelyurt': [41.01059, 28.66556],
  'başakşehir|bahçeşehir 2. kısım': [41.06648, 28.67807],
  'esenyurt|zafer': [41.01768, 28.68557],
  'avcılar|mustafa kemal paşa': [41.00179, 28.70604],
  'avcılar|cihangir': [40.98733, 28.70973],
  'beylikdüzü|kavaklı': [40.98195, 28.64033],
  'esenyurt|pınar': [41.03351, 28.66558],
  'esenyurt|piri reis': [41.01997, 28.64808],
  'esenyurt|mehterçeşme': [41.01856, 28.66287],
  'esenyurt|mehmet akif ersoy': [41.01381, 28.66680],
  'esenyurt|süleymaniye': [41.04392, 28.68102],
  'fatih|seyyid ömer': [41.00948, 28.93138],
  'esenyurt|balıkyolu': [41.03966, 28.69043],
  'pendik|kavakpınar': [40.88114, 29.28682],
  'silivri|gümüşyaka': [41.04544, 28.04371],
  'bahçelievler|şirinevler': [40.99565, 28.84863],
  'bağcılar|100. yıl': [41.06366, 28.85257],
  'tuzla|aydıntepe': [40.85328, 29.29768],
  'esenyurt|şehitler': [41.03330, 28.65505],
  'esenyurt|merkez': [41.03504, 28.67600],
  'kağıthane|harmantepe': [41.08174, 28.99118],
  'esenyurt|talatpaşa': [41.02300, 28.67212],
  'sancaktepe|merve': [41.00614, 29.24054],
  'küçükçekmece|kanarya': [41.00868, 28.77746],
  'küçükçekmece|atatürk': [41.05043, 28.79737],
  'esenyurt|yeşilkent': [41.02653, 28.66373],
  'sultanbeyli|mecidiye': [40.95753, 29.29657],
  'kağıthane|ortabayır': [41.07809, 29.00399],
  'bahçelievler|cumhuriyet': [41.01711, 28.85293],
  'ataşehir|kayışdağı': [40.98370, 29.14320],
  'Kars|merkez|örnek': [40.58943, 43.09401],
  'İzmir|konak|barbaros': [38.41021, 27.12200],
  'Ankara|mamak|': [39.93298, 32.90822],
  'Ankara|keçiören|': [39.97771, 32.86698],
  'Ankara|sincan|': [39.96551, 32.57944],
  'Ankara|altındağ|': [39.95236, 32.86620],
  'Ankara|akyurt|': [40.13075, 33.08707],
  'Ankara|pursaklar|': [40.03811, 32.89691],
  'Ankara|etimesgut|': [39.94894, 32.66208],
  'Ankara|çankaya|': [39.92078, 32.85405],
  'Ankara|çubuk|': [40.23890, 33.02895],
  'Ankara|polatlı|': [39.58522, 32.14370],
  'Ankara|yenimahalle|': [39.96611, 32.80878],
  'Ankara|elmadağ|': [39.91732, 33.23439],
  'silivri|': [41.07425, 28.24817],
  'sultangazi|': [41.10433, 28.86144],
  'beylikdüzü|': [41.00381, 28.63729],
  'başakşehir|': [41.10758, 28.79507],
  'gaziosmanpaşa|': [41.05783, 28.91225],
  'esenyurt|': [41.03429, 28.68011],
  'kağıthane|': [41.08121, 28.97302],
  'küçükçekmece|': [40.99187, 28.77120],
  'bağcılar|': [41.03455, 28.85676],
  'büyükçekmece|': [41.02165, 28.57976],
  'avcılar|': [40.97994, 28.72167],
  'eyüpsultan|': [41.04784, 28.93274],
  'tuzla|': [40.81617, 29.30342],
  'fatih|': [41.00638, 28.97587],
  'maltepe|': [40.92475, 29.13108],
  'ataşehir|': [40.99294, 29.11352],
  'Kars|merkez|şehitler': [40.59231, 43.08465],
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
