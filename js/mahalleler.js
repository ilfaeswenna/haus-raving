// Aradığımız 11 ilçenin mahalleleri (K-033). sahibinden bildirim e-postasında yalnızca
// başlık, ilan no ve fiyat var; mahalleyi başlıktan bulmak için kullanılır.
// Anahtar biçimi puanlamayla aynı: küçük harf, "mahallesi" eki yok.
export const ILCE_MAHALLELERI = {
  'avcılar': ['ambarlı', 'cihangir', 'denizköşkler', 'firuzköy', 'gümüşpala', 'merkez', 'mustafa kemal paşa', 'tahtakale', 'üniversite', 'yeşilkent'],
  'bağcılar': ['100. yıl', '15 temmuz', 'bağlar', 'barbaros', 'çınar', 'demirkapı', 'evren', 'fatih', 'fevzi çakmak', 'göztepe', 'güneşli', 'hürriyet', 'inönü', 'kazım karabekir', 'kemalpaşa', 'kirazlı', 'mahmutbey', 'merkez', 'sancaktepe', 'yavuz selim', 'yenigün', 'yenimahalle', 'yıldıztepe', 'ziya gökalp'],
  'bahçelievler': ['bahçelievler', 'cumhuriyet', 'çobançeşme', 'fevzi çakmak', 'hürriyet', 'kocasinan merkez', 'siyavuşpaşa', 'soğanlı', 'şirinevler', 'yenibosna merkez', 'zafer'],
  'bakırköy': ['ataköy 1. kısım', 'ataköy 2-5-6. kısım', 'ataköy 3-4-11. kısım', 'ataköy 7-8-9-10. kısım', 'basınköy', 'cevizlik', 'kartaltepe', 'osmaniye', 'sakızağacı', 'şenlikköy', 'yenimahalle', 'yeşilköy', 'yeşilyurt', 'zeytinlik', 'zuhuratbaba'],
  'başakşehir': ['altınşehir', 'bahçeşehir 1. kısım', 'bahçeşehir 2. kısım', 'başak', 'başakşehir', 'güvercintepe', 'kayabaşı', 'şahintepe', 'şamlar', 'ziya gökalp'],
  'beylikdüzü': ['adnan kahveci', 'barış', 'büyükşehir', 'cumhuriyet', 'dereağzı', 'gürpınar', 'kavaklı', 'marmara', 'sahil', 'yakuplu'],
  'esenler': ['birlik', 'çiftehavuzlar', 'davutpaşa', 'fatih', 'fevzi çakmak', 'havaalanı', 'kazım karabekir', 'kemer', 'menderes', 'mimar sinan', 'namık kemal', 'nine hatun', 'oruçreis', 'tuna', 'turgut reis', 'yavuz selim'],
  'esenyurt': ['akevler', 'akşemsettin', 'ardıçlı', 'aşık veysel', 'atatürk', 'bağlarçeşme', 'balıkyolu', 'barbaros hayrettin paşa', 'battalgazi', 'cumhuriyet', 'çınar', 'esenkent', 'fatih', 'gökevler', 'güzelyurt', 'hürriyet', 'incirtepe', 'inönü', 'istiklal', 'koza', 'mehmet akif ersoy', 'mehterçeşme', 'mevlana', 'namık kemal', 'naldöken', 'necip fazıl kısakürek', 'orhan gazi', 'osmangazi', 'pınar', 'saadetdere', 'selahaddin eyyubi', 'sultaniye', 'süleymaniye', 'talatpaşa', 'turgut özal', 'üçevler', 'yenikent', 'yeşilkent', 'yunus emre', 'zafer'],
  'güngören': ['abdurrahman nafiz gürman', 'akıncılar', 'gençosman', 'güneştepe', 'güven', 'haznedar', 'mareşal çakmak', 'mehmet nezih özmen', 'merkez', 'sanayi', 'tozkoparan'],
  'küçükçekmece': ['atakent', 'atatürk', 'beşyol', 'cennet', 'cumhuriyet', 'fatih', 'fevzi çakmak', 'gültepe', 'halkalı merkez', 'inönü', 'istasyon', 'kanarya', 'kartaltepe', 'kemalpaşa', 'mehmet akif', 'söğütlüçeşme', 'sultanmurat', 'tevfikbey', 'yarımburgaz', 'yeni mahalle', 'yeşilova'],
  'zeytinburnu': ['beştelsiz', 'çırpıcı', 'gökalp', 'kazlıçeşme', 'maltepe', 'merkezefendi', 'nuripaşa', 'seyitnizam', 'sümer', 'telsiz', 'veliefendi', 'yenidoğan', 'yeşiltepe'],
};

// Günlük dilde başka anlamı da olan adlar: yalnızca arkasından "mah/mahallesi" gelirse sayılır.
const GENEL_SOZCUK = new Set(['merkez', 'sahil', 'marmara', 'barış', 'sanayi', 'zafer', 'güven', 'birlik', 'başak',
  'istasyon', 'cennet', 'fatih', 'cumhuriyet', 'hürriyet', 'inönü', 'atatürk', 'yenimahalle', 'yeni mahalle', 'menderes',
  'kemer', 'koza', 'pınar', 'çınar', 'evren', 'mevlana', 'sultaniye', 'tuna', 'bahçelievler', 'başakşehir', 'üniversite',
  'havaalanı', 'barbaros', 'göztepe', 'osmaniye', 'maltepe', 'telsiz', 'sümer', 'cihangir', 'kartaltepe', 'yeşilkent',
  'gökalp', 'güneşli', 'kirazlı', 'mahmutbey', 'yenibosna', 'halkalı', 'istiklal', 'akevler', 'yunus emre', 'osmangazi', 'orhan gazi', 'namık kemal', 'kemalpaşa', 'fevzi çakmak',
  'kazım karabekir', 'yavuz selim', 'ziya gökalp', 'mehmet akif', 'turgut reis', 'atakent']);

const kaydir = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MAH_EKI = String.raw`\s*(?:mah\.?|mahallesi(?:nde|nden)?|mh\.?)`;

// Başlıktan { ilce, mahalle } bulur; emin değilse ilgili alanı null bırakır.
// bilinenIlce: e-postadan/başlıktan zaten bulunmuş ilçe (belirsiz adları ayırmak için).
export function mahalleBul(metin, bilinenIlce = null) {
  const t = ` ${String(metin ?? '').toLocaleLowerCase('tr').replace(/['’]/g, ' ')} `;
  const ilceAnahtar = bilinenIlce ? bilinenIlce.toLocaleLowerCase('tr') : null;

  // Ataköy: "ataköy 9-10. kısım", "ataköy 7.kısım" → Bakırköy
  const atakoy = t.match(/ataköy\s*([\d\s,\-–.]+)\s*(?:\.|\s)?\s*kısım/);
  if (atakoy && (!ilceAnahtar || ilceAnahtar === 'bakırköy')) {
    const no = Number(atakoy[1].match(/\d+/)?.[0]);
    const m = ILCE_MAHALLELERI['bakırköy'].find((x) => x.startsWith('ataköy') && x.match(/\d+/g).map(Number).includes(no));
    if (m) return { ilce: 'Bakırköy', mahalle: buyukBas(m) };
  }

  const adaylar = [];
  for (const [ilce, liste] of Object.entries(ILCE_MAHALLELERI)) {
    if (ilceAnahtar && ilce !== ilceAnahtar) continue;
    for (const mah of liste) {
      const ekli = new RegExp(`[\\s(,/-]${kaydir(mah)}${MAH_EKI}[\\s.,)]`).test(t);
      const yalin = !GENEL_SOZCUK.has(mah) && new RegExp(`[\\s(,/-]${kaydir(mah)}(?:da|de|ta|te|daki|deki|nda|nde)?[\\s.,)]`).test(t);
      if (ekli || yalin) adaylar.push({ ilce, mahalle: mah, ekli });
    }
  }
  if (!adaylar.length) return { ilce: null, mahalle: null };
  // En uzun ad (ör. "yenibosna merkez" > "merkez"); "mahallesi" ekli olan öne.
  adaylar.sort((a, b) => (b.ekli - a.ekli) || (b.mahalle.length - a.mahalle.length));
  const enIyi = adaylar[0];
  if (enIyi.ilce === 'bağcılar' && enIyi.mahalle === 'güneşli') enIyi.mahalle = '15 temmuz'; // 2016'da adı değişti
  const ayniAd = adaylar.filter((a) => a.mahalle === enIyi.mahalle);
  if (ayniAd.length > 1) return { ilce: null, mahalle: null }; // aynı ad birden çok ilçede
  return { ilce: buyukBas(enIyi.ilce), mahalle: buyukBas(enIyi.mahalle) };
}

function buyukBas(s) {
  return s.split(' ').map((p) => p.charAt(0).toLocaleUpperCase('tr') + p.slice(1)).join(' ');
}
