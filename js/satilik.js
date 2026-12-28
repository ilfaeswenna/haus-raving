// Satılık ev kuralları (K-039): eleme, puan ve potansiyel kira. Saf fonksiyonlar;
// hem uygulama hem sabah işi kullanır. Testler: test/satilik.test.js
import { RISKLI_IFADESI, DONUSUM_IFADESI, YENI_BINA_IFADESI } from './kriterler.js';
import { mahalleAnahtari, odaCoz, yasCoz, kimdenBul, esyaliBul } from './puanla.js';
import { aciklamaCoz } from './aciklama.js';

export const SATILIK = {
  enFazlaFiyat: 4_000_000,
  ilFiyatSiniri: { kars: 1_100_000 },  // "1 milyona kadar falan"
  supheliM2Fiyati: 20_000,
  iyiGetiri: 8, zayifGetiri: 3,        // yıllık brüt kira getirisi, %
};

export const ILLER = ['İstanbul', 'İzmir', 'Ankara', 'Kars'];

const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const sinirla = (x) => Math.max(0, Math.min(1, x));
const tl = (n) => `${new Intl.NumberFormat('tr-TR').format(n)} TL`;
const yuvarla = (n) => Math.round(n / 500) * 500;
const buyukBas = (s) => s.split(' ').map((p) => p.charAt(0).toLocaleUpperCase('tr') + p.slice(1)).join(' ');

// Bölge ortalaması, TL/m²/ay. Kendi kiralık ilanlarımızda benzeri olmayan yerler için kaba tahmin.
// İstanbul: Endeksa (haber: internethaber.com, 2026-09-11), 100 m² standart konut.
// Ankara: Evdeğer 2-8 Kasım 2026 (Çankaya, Sincan). Konak ve Kars: Emlakjet ilan ortalaması, 2026.
// Listede olmayan ilçe için tahmin verilmez; uydurulmaz.
export const BOLGE_KIRASI = {
  istanbul: {
    'esenyurt': 228, 'sultangazi': 237, 'arnavutköy': 240, 'silivri': 247, 'esenler': 251, 'sultanbeyli': 262,
    'büyükçekmece': 282, 'beylikdüzü': 289, 'çatalca': 294, 'gaziosmanpaşa': 294, 'sancaktepe': 294, 'bağcılar': 297,
    'avcılar': 307, 'tuzla': 322, 'bayrampaşa': 326, 'güngören': 326, 'fatih': 330, 'pendik': 330, 'beykoz': 356,
    'başakşehir': 357, 'çekmeköy': 364, 'küçükçekmece': 367, 'ümraniye': 374, 'şile': 375, 'kağıthane': 391,
    'bahçelievler': 393, 'kartal': 413, 'eyüpsultan': 418, 'üsküdar': 425, 'maltepe': 440, 'şişli': 452,
    'ataşehir': 460, 'beyoğlu': 492, 'adalar': 547, 'zeytinburnu': 585, 'sarıyer': 590, 'bakırköy': 591,
    'beşiktaş': 592, 'kadıköy': 651,
  },
  izmir: { 'konak': 350 },
  ankara: { 'çankaya': 420, 'sincan': 222 },
  kars: { 'merkez': 136 },
};
// Kars'ta küçük eşyalı daireler m² ortalamasının çok üstünde: 2026'da 1+1 ilanları 12.500 TL çevresinde.
const ODA_KIRASI = { kars: { '1+1': 12500 } };
const TIPIK_M2 = { 0: 40, 1: 55, 2: 90, 3: 120, 4: 150 };

export const ilAnahtari = (il) => kucuk(il).replace(/i̇/g, 'i').normalize('NFC').replace('ı', 'i').replace('ızmir', 'izmir');

const medyan = (d) => { const s = [...d].sort((a, b) => a - b); const o = s.length >> 1; return s.length % 2 ? s[o] : (s[o - 1] + s[o]) / 2; };
const m2Al = (i) => i.m2_brut ?? i.m2_net ?? null;
const odaKodu = (o) => { const c = odaCoz(o); return c ? (c.studyo ? '1+0' : `${c.oda}+${c.salon}`) : null; };

// Bu ev kiraya verilse ayda ne getirir? Önce aynı mahalledeki kiralıklarımız, sonra ilçe, sonra bölge ortalaması.
export function kiraTahmini(ilan, kiraliklar = []) {
  const il = ilAnahtari(ilan.il ?? '');
  const ilce = kucuk(ilan.ilce);
  if (!il || !ilce) return null;
  const oda = odaKodu(ilan.oda);
  const cozum = odaCoz(ilan.oda);
  const m2 = m2Al(ilan) ?? (cozum ? TIPIK_M2[cozum.studyo ? 0 : Math.min(4, Math.floor(cozum.oda))] : null);
  const sonuc = (aylik, kaynak, guven, adet = 0) => ({ aylik: yuvarla(aylik), kaynak, guven, adet });

  if (il === 'istanbul') {
    const ilcedekiler = kiraliklar.filter((k) => k.tur !== 'satilik' && k.kira_tl && kucuk(k.ilce) === ilce);
    const mah = mahalleAnahtari(ilan.mahalle);
    const mahalledekiler = mah ? ilcedekiler.filter((k) => mahalleAnahtari(k.mahalle) === mah) : [];
    // Eşyalı evlerin kirası yüksek olur; yeterince ilan varsa onlar sayılmaz.
    const benzer = (liste) => {
      const ayni = oda ? liste.filter((k) => odaKodu(k.oda) === oda) : [];
      const esyasiz = ayni.filter((k) => esyaliBul(k) !== true);
      return esyasiz.length >= 3 ? esyasiz : ayni;
    };
    const b1 = benzer(mahalledekiler);
    if (b1.length >= 3) return sonuc(medyan(b1.map((k) => k.kira_tl)), `${ilan.mahalle} mahallesindeki ${b1.length} kiralık ${oda} ilanın ortası`, 'iyi', b1.length);
    const olculu = mahalledekiler.filter((k) => m2Al(k) > 20);
    if (m2 && olculu.length >= 5) return sonuc(medyan(olculu.map((k) => k.kira_tl / m2Al(k))) * m2, `${ilan.mahalle} mahallesindeki ${olculu.length} kiralık ilanın m² fiyatı`, 'orta', olculu.length);
    const b2 = benzer(ilcedekiler);
    if (b2.length >= 5) return sonuc(medyan(b2.map((k) => k.kira_tl)), `${ilan.ilce} ilçesindeki ${b2.length} kiralık ${oda} ilanın ortası`, 'orta', b2.length);
  }
  if (oda && ODA_KIRASI[il]?.[oda]) return sonuc(ODA_KIRASI[il][oda], `${ilan.il} genelinde ${oda} ilan fiyatları`, 'kaba');
  const birim = BOLGE_KIRASI[il]?.[ilce];
  if (birim && m2) return sonuc(birim * m2, `${buyukBas(ilce)} ortalaması (${birim} TL/m²)${m2Al(ilan) ? '' : `, büyüklük tahmini ${m2} m²`}`, 'kaba');
  return null;
}

const KREDI_YOK = /kredi(?:ye|si|li)?\s*(?:uygun\s*(?:değil|olma)|olmaz|olmuyor|çıkm[ıa]|kullanıl[ae]?ma|verilm)|krediye\s*uygunsuz|(?:sadece|yalnızca)\s*nakit|nakit\s*sat[ıi]l/;
const KREDI_VAR = /kredi(?:ye|si)?\s*(?:uygun|müsait|çıkar|çıkıyor|kullanılabilir)|kredili|%\s*\d{2}\s*kredi/;
const TAPU_SORUNU = /hisseli\s*tapu|tapu[a-zçğıöşü]*\s*hisseli|arsa\s*tapulu|devre\s*mülk|devremülk|iskan(?:sız|\s*yok)|tapu\s*(?:yok|tahsis)|intifa/;
const DEPREM_SORUNU = /(?:az|orta|ağır)\s*hasarlı|deprem\s*(?:riski|hasar)|depreme\s*dayanıksız|güçlendirme\s*(?:gerek|kararı|yapılacak)|çürük\s*rapor/;

export function krediyeUygunMu(ilan) {
  if (ilan.krediye_uygun === true || ilan.krediye_uygun === false) return ilan.krediye_uygun;
  const t = kucuk(`${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`);
  if (KREDI_YOK.test(t)) return false;
  return KREDI_VAR.test(t) ? true : null;
}

// İstenen bölgeler (K-045): İzmir'de Karataş–Karantina arası sahil; Kars'ta üniversite yanı apartlar.
const IZMIR_METNI = /karataş|karantina|nihat\s*bey|r[ıi]fat\s*paşa|tarihi\s*asansör/;
const IZMIR_MAHALLELERI = /^(karataş|karantina|kılıç\s*reis|turgut\s*reis|barbaros|mithat\s*paşa|küçükyalı)/;
const KARS_METNI = /apart|üniversite|kafkas|kampüs|kaü/;
const KARS_MAHALLELERI = /^şehitler/; // Kafkas Üniversitesi merkez kampüsünün mahallesi
export function istenenBolgeMi(ilan) {
  const il = ilAnahtari(ilan.il ?? '');
  const [metin, mahalleler] = il === 'izmir' ? [IZMIR_METNI, IZMIR_MAHALLELERI] : il === 'kars' ? [KARS_METNI, KARS_MAHALLELERI] : [];
  if (!metin) return true;
  const mah = kucuk(ilan.mahalle);
  if (mahalleler.test(mah) || metin.test(kucuk(`${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`))) return true;
  return mah || (il === 'izmir' && ilan.ilce && kucuk(ilan.ilce) !== 'konak') ? false : null; // null: konum yazmıyor
}

// Dönüş: uygun_mu, puan, gerekceler, eksik_bilgiler + kira_tahmini, getiri (yıllık %), amorti (yıl), kredi
export function satilikPuanla(ilan, kiraliklar = [], K = SATILIK, yil = new Date().getFullYear()) {
  const t = kucuk(`${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`);
  const il = ilAnahtari(ilan.il ?? '');
  const fiyat = ilan.fiyat_tl ?? null;
  const kredi = krediyeUygunMu(ilan);
  const yas = yasCoz(ilan.bina_yasi);
  const m2 = m2Al(ilan);
  const eleme = [], eksik = [];

  const sinir = Math.min(K.enFazlaFiyat, K.ilFiyatSiniri[il] ?? Infinity);
  if (fiyat == null) eksik.push('fiyat');
  else if (fiyat > sinir) eleme.push(`Fiyat ${tl(fiyat)}, üst sınır ${tl(sinir)}`);
  if (kredi === false) eleme.push('Krediye uygun değil');
  else if (kredi == null) eksik.push('krediye uygun mu');
  const bolge = istenenBolgeMi(ilan);
  if (bolge === false) eleme.push(il === 'izmir' ? 'İstediğiniz bölgede değil (Karataş–Karantina arası)' : 'Üniversite yanında ya da apart değil');
  else if (bolge == null) eksik.push('mahalle');
  const tapu = t.match(TAPU_SORUNU);
  if (tapu) eleme.push(`Tapu: ilanda "${tapu[0]}" yazıyor`);
  const deprem = t.match(DEPREM_SORUNU);
  if (deprem) eleme.push(`Deprem riski: ilanda "${deprem[0]}" yazıyor`);
  const riskli = t.match(RISKLI_IFADESI);
  const donusum = t.match(DONUSUM_IFADESI);
  const yeniBina = YENI_BINA_IFADESI.test(t) || (yas != null && yas.ust <= 5);
  if (riskli) eleme.push(`Kentsel dönüşüm: ilanda "${riskli[0]}" yazıyor`);
  else if (donusum && !yeniBina) eleme.push(`Kentsel dönüşüm: ilanda "${donusum[0]}" yazıyor`);

  if (!ilan.il) eksik.push('şehir');
  if (!ilan.ilce) eksik.push('konum');
  if (!ilan.oda) eksik.push('oda sayısı');
  if (m2 == null) eksik.push('m²');
  if (!yas) eksik.push('bina yaşı');

  const tahmin = kiraTahmini(ilan, kiraliklar);
  const getiri = tahmin && fiyat ? Math.round((1200 * tahmin.aylik / fiyat) * 10) / 10 : null;
  const amorti = tahmin && fiyat ? Math.round(fiyat / (12 * tahmin.aylik)) : null;
  const ek = { kira_tahmini: tahmin, getiri, amorti, kredi };
  if (eleme.length) return { uygun_mu: false, puan: null, gerekceler: [`Elendi: ${eleme.join('; ')}`], eksik_bilgiler: eksik, ...ek };

  const p = [];
  const ekle = (w, v) => p.push([w, v]);
  const g = [];
  // Büyük şehirde m² fiyatı çok düşükse yazan tutar çoğu zaman peşinattır; yüksek getiri sayılmaz.
  const supheli = il !== 'kars' && ((fiyat && m2 && fiyat / m2 < K.supheliM2Fiyati) || /peşinat/.test(t));
  if (supheli) { g.push('Fiyat çok düşük: peşinat olabilir, satış fiyatı sorulmalı'); eksik.push('gerçek satış fiyatı'); }
  ekle(5, supheli ? 0 : getiri == null ? 0.4 : sinirla((getiri - K.zayifGetiri) / (K.iyiGetiri - K.zayifGetiri)));
  if (getiri != null && !supheli) g.push(`Kira getirisi yılda ~%${String(getiri).replace('.', ',')}; kendini ~${amorti} yılda öder`);
  ekle(3, kredi ? 1 : 0.4);
  if (kredi) g.push('Krediye uygun (ilana göre)');
  ekle(2, yas ? (yas.ust === Infinity ? 0 : sinirla(1 - yas.ust / 35)) : 0.4);
  if (yas && yas.alt > yil - 2000) g.push(`Bina ${ilan.bina_yasi} yaşında (2000 öncesi): deprem raporu istenmeli`);
  ekle(1, fiyat == null ? 0.4 : sinirla(1 - fiyat / sinir + 0.3));

  const karatas = il === 'izmir' && bolge;
  const universite = il === 'kars' && (/üniversite|kafkas|kampüs|kaü/.test(t) || KARS_MAHALLELERI.test(kucuk(ilan.mahalle)));
  const ulasim = /metro|marmaray|tramvay/.test(t);
  if (karatas) { ekle(3, 1); g.push('İzmir Karataş–Karantina çevresi: istediğiniz yer'); }
  else if (il === 'izmir') ekle(2, 0.3);
  if (universite) { ekle(3, 1); g.push('Kafkas Üniversitesi çevresi (Şehitler Mah.): istediğiniz yer'); }
  else if (il === 'kars') { ekle(2, 0.3); eksik.push('üniversiteye uzaklık'); }
  if (ulasim) { ekle(1, 1); g.push('Metro/raylı ulaşıma yakın (ilana göre)'); }
  if (/kiracılı|kirada|kira\s*getirili/.test(t)) g.push('İçinde kiracı var: oturmak için tahliye süreci sorulmalı');
  if (kimdenBul(ilan) === 'emlak') g.push('Emlakçıdan: satışta komisyon ödenir');
  if (eksik.length) g.push(`Sorulmalı: ${eksik.join(', ')}`);

  const w = p.reduce((a, [x]) => a + x, 0);
  const puan = Math.round((100 * p.reduce((a, [x, v]) => a + x * v, 0)) / w);
  return { uygun_mu: true, puan, gerekceler: g.slice(0, 6), eksik_bilgiler: eksik, ...ek };
}

// Metinden şehir ve ilçe: "İstanbul / Bağcılar / 15 Temmuz Mah." ya da geçen ilçe adı.
export function konumOku(metin, bilinenIl = null) {
  const m = String(metin ?? '');
  const yol = m.match(/(İstanbul|İzmir|Ankara|Kars)\s*(?:\([^)\n]*\))?\s*[/>\n]\s*([^/>\n]{2,30}?)\s*[/>\n]\s*([^/>\n]{2,50}?)\s*(?:Mah\.|Mahallesi|Mh\.)/);
  if (yol) return { il: yol[1], ilce: yol[2].trim(), mahalle: yol[3].trim() };
  const k = ` ${kucuk(m)} `;
  const il = bilinenIl ?? ILLER.find((x) => new RegExp(`[^\\p{L}]${kucuk(x)}[^\\p{L}]`, 'u').test(k)) ?? null;
  const tablo = il ? BOLGE_KIRASI[ilAnahtari(il)] ?? {} : BOLGE_KIRASI.istanbul;
  // "fatih", "merkez" gibi günlük sözcükler şehir bilinmeden sayılmaz.
  const ilce = Object.keys(tablo).find((x) => (il ? x !== 'merkez' : !['fatih', 'adalar'].includes(x))
    && new RegExp(`[^\\p{L}]${x}(?:['’]?[dt][ae])?[^\\p{L}]`, 'u').test(k)) ?? null;
  if (il === 'İzmir' && /karataş/.test(k)) return { il, ilce: 'Konak', mahalle: 'Karataş' };
  if (il === 'Kars') return { il, ilce: 'Merkez', mahalle: null };
  return { il: il ?? (ilce ? 'İstanbul' : null), ilce: ilce ? buyukBas(ilce) : null, mahalle: null };
}

const sayi = (s) => { const n = Number(String(s ?? '').replace(/[^\d]/g, '')); return n || null; };

// İlan sayfasından kopyalanan metin → satılık alanları.
export function satilikMetinCoz(metin, ilan = {}) {
  const ham = String(metin ?? '').replace(/\r/g, '');
  const { alanlar, notlar } = aciklamaCoz(ham, ilan);
  delete alanlar.depozito_tl;
  const satir = (ad) => ham.match(new RegExp(`(?:^|\\n)\\s*${ad}\\s*[:\\t]?\\s*(?:\\n\\s*)?([^\\n\\t]+)`, 'i'))?.[1]?.trim() ?? null;
  const fiyat = ham.match(/(\d{1,3}(?:\.\d{3}){1,3})\s*(?:TL|₺)/);
  if (fiyat && sayi(fiyat[1]) >= 100000) alanlar.fiyat_tl = sayi(fiyat[1]);
  const brut = sayi(satir('m²\\s*\\(Brüt\\)')), net = sayi(satir('m²\\s*\\(Net\\)'));
  if (brut) alanlar.m2_brut = brut;
  if (net) alanlar.m2_net = net;
  const oda = (satir('Oda Sayısı') ?? '').match(/\d+(?:[.,]5)?\s*\+\s*\d/)?.[0] ?? ham.match(/\b\d{1,2}\s*\+\s*\d\b/)?.[0];
  if (oda) alanlar.oda = oda.replace(/\s/g, '');
  const kredi = kucuk(satir('Krediye Uygun(?:luk)?'));
  if (/^evet|^uygun(?! değil)/.test(kredi)) alanlar.krediye_uygun = true;
  else if (/^hayır|değil/.test(kredi)) alanlar.krediye_uygun = false;
  const yer = konumOku(ham, ilan.il ?? null);
  for (const a of ['il', 'ilce', 'mahalle']) if (yer[a]) alanlar[a] = yer[a];
  return { alanlar, notlar };
}

// Yapıştırılan ilan linki → kaynak ve ilan no (yalnızca bildiğimiz üç site).
export function linkCoz(link) {
  let u;
  try { u = new URL(String(link ?? '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const alan = u.hostname.replace(/^www\.|^m\./, '');
  const kaynak = { 'sahibinden.com': 'sahibinden', 'hepsiemlak.com': 'hepsiemlak', 'emlakjet.com': 'emlakjet' }[alan];
  if (!kaynak) return null;
  const no = kaynak === 'hepsiemlak' ? u.pathname.match(/(\d{4,}-\d+)/)?.[1] : u.pathname.match(/(\d{6,})(?!.*\d{6,})/)?.[1];
  return no ? { kaynak, no, id: `${kaynak}-${no}`, url: `https://${u.hostname}${u.pathname}` } : null;
}
