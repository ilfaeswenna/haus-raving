// docs/kriterler.md'nin koddaki karşılığı. Bir kriter değişirse önce
// kriterler.md, sonra bu dosya güncellenir. Puan formülü puanla.js'de.

export const KRITERLER = {
  butce: {
    normal: 65000,          // kira + aidat normal üst sınır
    esnek: 70000,           // bunun üstü elenir
    esnekIcinEnAzPuan: 75,  // 65-70 bin arası ancak bu puanın üstündeyse sunulur
  },
  enAzM2: 40,               // net varsa net, yoksa brüt
  enEskiYapimYili: 2000,
  asansorGerekenKat: 5,

  anadoluIlceleri: [
    'adalar', 'ataşehir', 'beykoz', 'çekmeköy', 'kadıköy', 'kartal', 'maltepe',
    'pendik', 'sancaktepe', 'sultanbeyli', 'şile', 'tuzla', 'ümraniye', 'üsküdar',
  ],

  atakent: {
    ilce: 'küçükçekmece',
    mahalle: 'atakent',
    // ilan metninde geçerse artı puan
    tercihNoktalari: ['sütek', 'sutek', 'orhan cemal', 'ticaret meslek', 'arena park', 'kültür merkezi'],
  },

  agirliklar: {
    m9: 3, isyeri: 2, butce: 2, buyukluk: 2, binaYasi: 2,
    kombi: 2, yerdenIsitma: 2, siteIci: 2, balkon: 2, araKat: 2,
    otopark: 2, asansor: 2, yesil: 2, market: 2, atakentNokta: 2, banyoMutfak: 2,
  },
  cezaPuani: 5, // her eksi durum puandan bu kadar düşer

  // Açılıp kapatılabilen eleme kuralları (uygulamadaki Ayarlar sayfası).
  // Hiç önerilmeyecek mahalleler ("ilçe|mahalle"). Kullanıcı, 2026-12-19: oturdukları yer, istemiyorlar.
  istenmeyenIlceler: ['beylikdüzü', 'avcılar', 'esenyurt'], // yalnızca kiralıkta (K-046)
  istenmeyenMahalleler: ['küçükçekmece|mehmet akif', 'küçükçekmece|atatürk'],
  elemeler: { anadolu: true, donusum: true, bakimsiz: true, studyo: true },
};

// Uygulamanın Ayarlar sayfasında değiştirilebilen alanlar. Kayıtlı ayarlar
// (veritabanındaki "ayarlar" tablosu) yalnızca bu alanları değiştirebilir;
// gerisi her zaman koddaki varsayılandır.
export const AYARLANABILIR = {
  butce: ['normal', 'esnek', 'esnekIcinEnAzPuan'],
  sayilar: ['enAzM2', 'enEskiYapimYili', 'asansorGerekenKat'],
  elemeler: ['anadolu', 'donusum', 'bakimsiz', 'studyo'],
  listeler: ['istenmeyenMahalleler'],
  agirliklar: Object.keys(KRITERLER.agirliklar),
};

const sayiMi = (x) => typeof x === 'number' && Number.isFinite(x);

// Varsayılan kriterlerin üstüne kayıtlı ayarları koyar (bilinmeyen ya da bozuk değerler yok sayılır).
export function kriterleriBirlestir(kayitli) {
  const K = structuredClone(KRITERLER);
  if (!kayitli || typeof kayitli !== 'object') return K;
  for (const k of AYARLANABILIR.butce) if (sayiMi(kayitli.butce?.[k])) K.butce[k] = kayitli.butce[k];
  for (const k of AYARLANABILIR.sayilar) if (sayiMi(kayitli[k])) K[k] = kayitli[k];
  for (const k of AYARLANABILIR.elemeler) if (typeof kayitli.elemeler?.[k] === 'boolean') K.elemeler[k] = kayitli.elemeler[k];
  for (const k of AYARLANABILIR.agirliklar) if (sayiMi(kayitli.agirliklar?.[k])) K.agirliklar[k] = Math.max(0, Math.min(3, kayitli.agirliklar[k]));
  for (const k of AYARLANABILIR.listeler) {
    if (Array.isArray(kayitli[k])) K[k] = [...new Set(kayitli[k].filter((x) => typeof x === 'string' && x.includes('|')))];
  }
  return K;
}

// Kaydedilecek biçim: yalnızca ayarlanabilir alanlar.
export function ayarlanabilirKisim(K) {
  return {
    butce: Object.fromEntries(AYARLANABILIR.butce.map((k) => [k, K.butce[k]])),
    ...Object.fromEntries(AYARLANABILIR.sayilar.map((k) => [k, K[k]])),
    elemeler: { ...K.elemeler },
    agirliklar: { ...K.agirliklar },
    istenmeyenMahalleler: [...(K.istenmeyenMahalleler ?? [])],
  };
}

// M9 durakları, Ataköy'den Olimpiyat'a sırayla (Wikipedia, 2026-12-19).
export const M9_DURAKLARI = [
  'Ataköy', 'Yenibosna', 'Çobançeşme', '29 Ekim Cumhuriyet', 'Doğu Sanayi',
  'Mimar Sinan', '15 Temmuz', 'Halkalı Caddesi', 'Atatürk Mahallesi', 'Bahariye',
  'MASKO', 'İkitelli Sanayi', 'Ziya Gökalp Mahallesi', 'Olimpiyat',
];
// Deniz'in iş yerine (Vizyon Park, Yenibosna Merkez) en yakın durak.
export const DENIZ_DURAGI = '29 Ekim Cumhuriyet';

// Mahalle bilgisi: hangi M9 durağı orada, kullanıcının Esenyurt'taki işine yakınlık (0-1).
// İşyeri yakınlığı TAHMİNİDİR (servis güzergahı bilinmiyor); kullanıcı düzeltebilir.
// Anahtar: "ilçe|mahalle", küçük harf, "Mah./Mh." eki olmadan.
export const MAHALLELER = {
  'bakırköy|ataköy 2-5-6. kısım': { durak: 'Ataköy', isyeri: 0.3 },
  'bakırköy|ataköy 7-8-9-10. kısım': { durak: 'Yenibosna', isyeri: 0.3 },
  'bahçelievler|yenibosna merkez': { durak: '29 Ekim Cumhuriyet', isyeri: 0.4 },
  'bağcılar|bağlar': { durak: 'Mimar Sinan', isyeri: 0.5 },
  'bağcılar|15 temmuz': { durak: '15 Temmuz', isyeri: 0.5 },
  'küçükçekmece|atatürk': { durak: 'Atatürk Mahallesi', isyeri: 0.8 },
  'küçükçekmece|mehmet akif': { durak: 'Bahariye', isyeri: 0.8 },
  'başakşehir|ziya gökalp': { durak: 'MASKO', isyeri: 0.7 },
  // Atakent M9 üzerinde değil; Deniz'in yolu için değer tahmini.
  'küçükçekmece|atakent': { durak: null, m9: 0.3, isyeri: 0.9 },
};

// Mahalle tabloda yoksa ilçeye göre kaba tahmin.
export const ILCELER = {
  'bahçelievler': { m9: 0.6, isyeri: 0.4 },
  'bakırköy': { m9: 0.5, isyeri: 0.3 },
  'bağcılar': { m9: 0.5, isyeri: 0.5 },
  'küçükçekmece': { m9: 0.4, isyeri: 0.8 },
  'başakşehir': { m9: 0.4, isyeri: 0.7 },
  'güngören': { m9: 0.3, isyeri: 0.4 },
  'esenler': { m9: 0.3, isyeri: 0.5 },
  'zeytinburnu': { m9: 0.2, isyeri: 0.2 },
  'avcılar': { m9: 0.2, isyeri: 0.9 },
  'beylikdüzü': { m9: 0.1, isyeri: 0.9 },
  'esenyurt': { m9: 0.1, isyeri: 1.0 },
};

// ---------------------------------------------------------------------------
// Kentsel dönüşüm (K-024). Bu mahallelerde riskli alan / rezerv yapı alanı
// (6306) ya da kentsel dönüşüm alanı (5393 md. 73, belediye dönüşüm planı)
// ilan edilmiş. Kararlar çoğu zaman mahallenin yalnızca bir kısmını kapsar;
// kullanıcının isteğiyle mahallenin tamamı elenir. Kaynaklar: docs/kriterler.md.
// Anahtar: "ilçe|mahalle" (küçük harf, "Mah." eki olmadan).
// Dönüşüm kararı olan mahallelerde bile ELENMEYEN yeni / marka siteler (K-029, kullanıcı 2026-12-19:
// "yeni sitelere, rezidanslara eleme; hem kötü alanda hem marka/yeni değilse ele").
// Liste, bu mahallelerdeki ilan başlıklarından çıkarıldı; Ayarlar'dan değil buradan güncellenir.
export const YENI_SITE_IFADESI = new RegExp([
  'nurol\\s*park', 'ng\\s*resi[dz]', 'toya\\s*next', 'flat\\s*\\.?\\s*24', 'perola', 'home\\s*aves',
  'güneşli\\s*homes', 'ark\\s*resi', 'karmar', 'sakura', 'leda\\s*nexa', 'sun\\s*flamingo', 'greenist',
  '105\\s*güneşli', 'g\\s*\\.?\\s*plus', 'g\\s*towers?', 'divan\\s*re[sz]i', 'vegüneşli', 'motto\\s*istanbul', 'istanbul\\s*motto',
  'sur\\s*yapı', 'suryapı', 'corr[iı]dor', 'valory', 'nirvana\\s*resi', 'sağlam\\s*park',
  'ağaoğlu', 'my\\s*world', 'mall\\s*of\\s*[iı]stanbul', 'yuvam\\s*başakşehir', 'masko\\s*evleri',
  'ayazma\\s*(emlak|konak|konut)', 'toki.{0,20}ayazma', 'fuzul', 'huzzak', 'hayat\\s*park', 'nidapark', 'mavera',
].join('|'));

// Kontrol (2026-12-19, K-028): aramadaki 7 mahalle resmi kaynaklarda tek tek arandı.
// Yenibosna Merkez, Atakent, Mehmet Akif, Ataköy 7-8-9-10. Kısım için alan ilanı bulunamadı
// (yalnızca bina bazında riskli yapı tespiti ve İBB'nin riskli yapı plan notu var).
// Aşağıdaki üç karar mahallenin tamamını değil, bir parçasını kapsar.
export const DONUSUM_MAHALLELERI = {
  // Bağcılar
  'bağcılar|15 temmuz': 'rezerv yapı alanı (6306; yalnızca bazı parseller, Mahmutbey ve Güneşli ile birlikte, 2023 planı)',
  'bağcılar|güneşli': 'riskli alan ve rezerv yapı alanı (6306)',
  'bağcılar|mahmutbey': 'riskli alan ve rezerv yapı alanı (6306)',
  'bağcılar|bağlar': 'riskli alan (6306; 2017/11146 sayılı BKK, yalnızca yaklaşık 9.000 m²)',
  'bağcılar|göztepe': 'riskli alan (6306, 2020)',
  'bağcılar|kemalpaşa': 'riskli alan (6306)',
  'bağcılar|fatih': 'riskli alan (6306)',
  'bağcılar|yenimahalle': 'riskli alan (6306)',
  'bağcılar|merkez': 'riskli alan (6306, Bağcılar Meydanı)',
  'bağcılar|sancaktepe': 'riskli alan (6306, Bağcılar Meydanı)',
  'bağcılar|çınar': 'riskli alan (6306, Bağcılar Meydanı)',
  'bağcılar|yavuz selim': 'riskli alan (6306, Bağcılar Meydanı)',
  'bağcılar|yavuzselim': 'riskli alan (6306, Bağcılar Meydanı)',
  'bağcılar|inönü': 'riskli alan (6306, Bağcılar Meydanı)',
  // Başakşehir
  'başakşehir|ziya gökalp': 'riskli alan (6306; 2015/7410 sayılı BKK, yaklaşık 35 hektar, Olimpiyat Stadı-TEM bağlantısı çevresi)',
  'başakşehir|başak': 'rezerv yapı alanı (6306)',
  'başakşehir|başakşehir': 'rezerv yapı alanı (6306)',
  'başakşehir|ikitelli osb': 'rezerv yapı alanı (6306)',
  // Bahçelievler
  'bahçelievler|zafer': 'rezerv yapı alanı (6306)',
  // Bakırköy
  'bakırköy|basınköy': 'rezerv yapı alanı (6306)',
  'bakırköy|şenlikköy': 'rezerv yapı alanı (6306)',
  'bakırköy|zeytinlik': 'belediye kentsel dönüşüm planı',
  'bakırköy|sakızağacı': 'belediye kentsel dönüşüm planı',
  'bakırköy|cevizlik': 'belediye kentsel dönüşüm planı',
  'bakırköy|osmaniye': 'belediye kentsel dönüşüm planı',
  'bakırköy|yenimahalle': 'belediye kentsel dönüşüm planı',
  'bakırköy|kartaltepe': 'belediye kentsel dönüşüm planı',
  'bakırköy|zuhuratbaba': 'belediye kentsel dönüşüm planı',
  // Küçükçekmece
  'küçükçekmece|fatih': 'riskli alan (6306)',
  'küçükçekmece|kanarya': 'İBB/KİPTAŞ yerinde dönüşüm alanı',
  // Esenler
  'esenler|oruçreis': 'riskli alan (6306)',
  'esenler|atışalanı': 'riskli alan (6306)',
  'esenler|çiftehavuzlar': 'rezerv yapı alanı (6306)',
  // Güngören
  'güngören|mehmet nesih özmen': 'riskli alan (6306)',
  'güngören|tozkoparan': 'riskli alan (6306)',
  // Avcılar
  'avcılar|firüzköy': 'rezerv yapı alanı (6306)',
  'avcılar|tahtakale': 'rezerv yapı alanı (6306)',
  'avcılar|yeşilkent': 'rezerv yapı alanı (6306)',
  // Zeytinburnu
  'zeytinburnu|sümer': 'kentsel dönüşüm ve gelişim alanı (5393 md. 73)',
  'zeytinburnu|veliefendi': 'rezerv yapı alanı (6306)',
  'zeytinburnu|çırpıcı': 'rezerv yapı alanı (6306)',
};

// İlan metninde bunlardan biri geçerse ilan elenir (kullanıcı: "açıkça yazıyorsa hiç koyma").
// Binanın dönüşüme gireceğini ya da riskli olduğunu söyleyen ifadeler: her durumda eler.
export const RISKLI_IFADESI = new RegExp([
  'riskli\\s*(yapı|alan|bina)', 'rezerv\\s*(yapı\\s*)?alan', 'afete\\s*maruz',
  'yıkıla(cak|bilir)', 'yıkım\\s*kararı', 'yıkılması\\s*planlan', 'müteahhit(le|e)\\s*anlaş',
  'dönüşüme\\s*(gir|alın|aday)', 'dönüşüm\\s*(kapıda|riski|yakın)', 'dönüşüm\\s*olabilir',
  // ev sahibinin "dönüşüme girer mi diye aramayın" gibi uyarıları (kullanıcı, 2026-12-19)
  'dönüşüm[a-zçğıöşü]*\\s.{0,40}aramayın',
].join('|'));
// Genel dönüşüm ifadeleri: eler, AMA bina dönüşümle yeni yapılmışsa elemez (kullanıcı, 2026-12-19).
export const DONUSUM_IFADESI = new RegExp([
  'kentsel\\s*dönüşüm', 'dönüşüm\\s*(alan|bölge|kapsam|proje|süreci)',
].join('|'));
// "Dönüşümle yeni yapılmış bina" işaretleri. Bina yaşı 0-5 ise de yeni sayılır.
export const YENI_BINA_IFADESI = new RegExp([
  'dönüşüm(den|le|ile)\\s*(yeni\\s*)?(yapıl|tamamlan|çıkmış|inşa)',
  'dönüşüm\\s*(binası|konutu|projesi)[a-zçğıöşü]*\\s*(sıfır|yeni|teslim)',
  'sıfır\\s*(bina|daire|binada)', 'yeni\\s*(yapılmış\\s*)?(bina|binada)', 'yeni\\s*teslim',
].join('|'));

// Banyo / mutfak (K-024). Kötü durum ifadesi geçerse ilan elenir; iyi durum artı puandır.
export const BAKIMSIZ_IFADESI = new RegExp([
  'tadilat\\s*(gerek(?!tirme|me|miy|siz)|lazım(?!\\s*değil)|ister|istiyor)',
  'bakımsız', 'bakım\\s*(ister|gerek)', 'alaturka', 'masraflı', 'yıpranmış',
  'eski\\s*(banyo|mutfak|tip\\s*(banyo|mutfak))', '(banyo|mutfak)[a-zçğıöşü]*\\s*eski',
  'elden\\s*geçmesi\\s*gerek',
].join('|'));
export const YAPILI_IFADESI = new RegExp([
  'ankastre', 'tadilatl[ıi]', 'tadilatı\\s*(yeni\\s*)?yapılmış', 'yeni\\s*tadilat', 'masrafsız',
  'yeni\\s*(banyo|mutfak)', '(banyo|mutfak)[a-zçğıöşü]*\\s*(yeni|yenilen|sıfır|yapıl)', 'yapılı(?!ş)',
].join('|'));
