// İlan puanlama: docs/kriterler.md → kod. Hem uygulama hem sabah işi bunu kullanır.
//
// Formül (kriterler.md'de de yazılı):
//  1. Olmazsa olmazlardan biri AÇIKÇA tutmuyorsa ilan elenir (puan yok).
//     Bilgi yoksa elenmez, "sorulmalı" listesine girer.
//  2. Her artı kriter 0-1 arası bir değer alır, ağırlığıyla çarpılır.
//     Bilinmeyen kriter hesaba katılmaz (ne artı ne eksi).
//     Puan = 100 × Σ(ağırlık × değer) / Σ(ağırlık)  →  sonra her eksi durum için ceza düşülür.
//  3. Kira + aidat 65-70 bin arasındaysa ilan ancak puanı yeterince yüksekse sunulur.
import {
  KRITERLER, M9_DURAKLARI, DENIZ_DURAGI, MAHALLELER, ILCELER,
  DONUSUM_MAHALLELERI, YENI_SITE_IFADESI, RISKLI_IFADESI, DONUSUM_IFADESI, YENI_BINA_IFADESI, BAKIMSIZ_IFADESI, YAPILI_IFADESI,
} from './kriterler.js';

const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const sinirla = (x) => Math.max(0, Math.min(1, x));
const tl = (n) => `${new Intl.NumberFormat('tr-TR').format(n)} TL`;

export function mahalleAnahtari(mahalle) {
  return kucuk(mahalle).replace(/\s*(mahallesi|mah\.?|mh\.?)$/u, '').trim();
}

// "2+1" → {oda: 2, salon: 1}; "1.5+1" → 1.5; "Stüdyo (1+0)" / "1+0" → stüdyo
export function odaCoz(oda) {
  if (!oda) return null;
  const s = kucuk(oda);
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*\+\s*(\d+)/);
  if (m) {
    const n = Number(m[1].replace(',', '.'));
    const salon = Number(m[2]);
    return { oda: n, salon, studyo: n <= 1 && salon === 0 };
  }
  if (s.includes('stüdyo')) return { oda: 1, salon: 0, studyo: true };
  return null;
}

// "0" → {alt:0, ust:0}; "5-10 arası" → {5,10}; "21 ve üzeri" → {21, Infinity}
export function yasCoz(yas) {
  if (yas == null || yas === '') return null;
  const s = kucuk(yas);
  let m = s.match(/(\d+)\s*-\s*(\d+)/);
  if (m) return { alt: Number(m[1]), ust: Number(m[2]) };
  m = s.match(/(\d+)\s*(ve|\+)\s*(üzeri|üstü)?/);
  if (m && (m[2] === '+' || m[3])) return { alt: Number(m[1]), ust: Infinity };
  m = s.match(/^(\d+)/);
  if (m) return { alt: Number(m[1]), ust: Number(m[1]) };
  return null;
}

// Kat metni → {tur, no}. tur: 'bodrum' | 'bahce' | 'giris' | 'yuksekGiris' | 'cati' | 'normal'
export function katCoz(kat) {
  if (kat == null || kat === '') return null;
  const s = kucuk(kat);
  if (/bodrum|kot/.test(s)) return { tur: 'bodrum', no: null };
  if (/bahçe/.test(s)) return { tur: 'bahce', no: 0 };
  if (/yüksek giriş/.test(s)) return { tur: 'yuksekGiris', no: 0 };
  if (/giriş|zemin/.test(s)) return { tur: 'giris', no: 0 };
  if (/çatı/.test(s)) return { tur: 'cati', no: null };
  const m = s.match(/(\d+)/);
  if (m) return { tur: 'normal', no: Number(m[1]) };
  return null;
}

// Yalnızca yasak katları ve açık yazımları yakalar; "yüksek giriş" yasak değildir.
function katBasliktanBul(yazi) {
  if (/yarı\s*bodrum|bodrum kat/.test(yazi)) return { tur: 'bodrum', no: null, ad: 'bodrum' };
  if (/bahçe\s*kat/.test(yazi)) return { tur: 'bahce', no: 0, ad: 'bahçe katı' };
  if (/(?<!yüksek\s)giriş\s*kat/.test(yazi)) return { tur: 'giris', no: 0, ad: 'giriş katı' };
  return null;
}

function konumBul(ilan) {
  const ilce = kucuk(ilan.ilce);
  const mahalle = mahalleAnahtari(ilan.mahalle);
  const kayit = MAHALLELER[`${ilce}|${mahalle}`];
  const atakent = ilce === KRITERLER.atakent.ilce && mahalle === KRITERLER.atakent.mahalle;

  let m9 = null;
  let m9Metin = null;
  if (kayit?.durak) {
    const i = M9_DURAKLARI.indexOf(kayit.durak);
    const d = Math.abs(i - M9_DURAKLARI.indexOf(DENIZ_DURAGI));
    m9 = sinirla(1 - d / 12);
    m9Metin = d === 0
      ? `M9 ${kayit.durak} durağı mahallede; Deniz'in işine en yakın durak`
      : `M9 ${kayit.durak} durağı mahallede; Deniz'in işine ${d} durak`;
  } else if (kayit) {
    m9 = kayit.m9;
  } else if (ILCELER[ilce]) {
    m9 = ILCELER[ilce].m9;
  }
  const isyeri = kayit?.isyeri ?? ILCELER[ilce]?.isyeri ?? null;
  return { ilce, mahalle, atakent, m9, m9Metin, isyeri };
}

const metin = (ilan) => kucuk(`${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`);

// Kiralıkta istenmeyen ilçe (K-046): ilçe yazmıyorsa başlığa bakılır. Dönüş: ilçe adı ya da null.
export function istenmeyenIlce(ilan, K = KRITERLER) {
  const ilce = kucuk(ilan.ilce).trim();
  return (K.istenmeyenIlceler ?? []).find((i) => (ilce ? ilce === i : kucuk(ilan.baslik).includes(i))) ?? null;
}

export function puanla(ilan, yil = new Date().getFullYear(), K = KRITERLER) {
  const E = K.elemeler ?? {};
  const elemeler = [];
  const sorulacak = [];
  const konum = konumBul(ilan);
  const yazi = metin(ilan);

  // --- 1. Olmazsa olmazlar ---
  if (E.anadolu !== false && K.anadoluIlceleri.includes(konum.ilce)) elemeler.push(`Anadolu yakası (${ilan.ilce})`);

  const kotuIlce = istenmeyenIlce(ilan, K);
  if (kotuIlce) elemeler.push(`İstemediğimiz ilçe (${ilan.ilce || kotuIlce})`);

  // Kentsel dönüşüm (K-024): ilan edilmiş alanın bulunduğu mahalle ya da metinde açık ifade.
  // İstemediğimiz mahalleler (K-029)
  if ((K.istenmeyenMahalleler ?? []).includes(`${konum.ilce}|${konum.mahalle}`)) elemeler.push(`İstemediğimiz mahalle (${ilan.mahalle})`);

  const riskliMetni = yazi.match(RISKLI_IFADESI);
  const donusumMetni = yazi.match(DONUSUM_IFADESI);
  const yasBilgisi = yasCoz(ilan.bina_yasi);
  const yeniBina = YENI_BINA_IFADESI.test(yazi) || (yasBilgisi != null && yasBilgisi.ust <= 5);
  // Kararın bulunduğu mahallede yalnızca yeni / marka olmayan binalar elenir (K-029).
  const donusum = DONUSUM_MAHALLELERI[`${konum.ilce}|${konum.mahalle}`];
  const yeniSite = yazi.match(YENI_SITE_IFADESI);
  const yeniSayilir = Boolean(yeniSite) || yeniBina || (yasBilgisi != null && yasBilgisi.ust <= 10);
  if (donusum && E.donusum !== false && !yeniSayilir) elemeler.push(`Kentsel dönüşüm: ${ilan.mahalle} mahallesinde ${donusum} ilan edilmiş; ilan yeni bir site değil`);
  if (E.donusum === false) { /* kural kapalı */ } else if (riskliMetni) elemeler.push(`Kentsel dönüşüm: ilanda "${riskliMetni[0]}" yazıyor`);
  else if (donusumMetni && !yeniBina) elemeler.push(`Kentsel dönüşüm: ilanda "${donusumMetni[0]}" yazıyor`);

  // Banyo / mutfak kötü (K-024): ilan metninde açıkça yazıyorsa.
  const bakimsiz = yazi.match(BAKIMSIZ_IFADESI);
  if (bakimsiz && E.bakimsiz !== false) elemeler.push(`Banyo/mutfak ya da ev bakımsız: ilanda "${bakimsiz[0]}" yazıyor`);

  const kira = ilan.kira_tl ?? null;
  const aidat = ilan.aidat_tl ?? null;
  const toplam = kira == null ? null : kira + (aidat ?? 0);
  if (kira == null) sorulacak.push('fiyat');
  else if (toplam > K.butce.esnek) {
    elemeler.push(`${aidat != null ? 'Kira + aidat' : 'Kira'} ${tl(toplam)}, üst sınır ${tl(K.butce.esnek)}`);
  }
  if (aidat == null) sorulacak.push('aidat');

  const oda = odaCoz(ilan.oda);
  if (oda?.studyo && E.studyo !== false) elemeler.push('Stüdyo (1+0)');
  if (!oda) sorulacak.push('oda sayısı');

  const net = ilan.m2_net ?? null;
  const m2 = net ?? ilan.m2_brut ?? null;
  if (m2 != null && m2 < K.enAzM2) elemeler.push(`${m2} m² ${net != null ? 'net' : 'brüt'}, en az ${K.enAzM2} m²`);

  const yas = yasCoz(ilan.bina_yasi);
  const enFazlaYas = yil - K.enEskiYapimYili;
  if (!konum.atakent) {
    if (!yas) sorulacak.push('bina yaşı');
    else if (yas.alt > enFazlaYas) elemeler.push(`Bina ${ilan.bina_yasi} yaşında (${K.enEskiYapimYili} öncesi)`);
    else if (yas.ust > enFazlaYas) sorulacak.push('yapım yılı');
  }

  // Kat alanı yoksa başlıkta açıkça yazan yasak katlara bakılır (liste verisi için).
  const katBasliktan = ilan.kat ? null : katBasliktanBul(yazi);
  const kat = katCoz(ilan.kat) ?? katBasliktan;
  const katAdi = ilan.kat ?? `${katBasliktan?.ad} (ilan başlığına göre)`;
  if (!ilan.kat) sorulacak.push('kat');
  if (kat?.tur === 'bodrum') elemeler.push(`Kat: ${katAdi}`);
  else if (kat?.tur === 'giris') elemeler.push(`Kat: ${katAdi}`);
  else if (kat?.tur === 'bahce' && !konum.atakent) elemeler.push(`Kat: ${katAdi}`);

  if (kat?.no != null && kat.no >= K.asansorGerekenKat) {
    if (ilan.asansor === false) elemeler.push(`${kat.no}. kat ve asansör yok`);
    else if (ilan.asansor == null) sorulacak.push('asansör');
  }

  if (ilan.isitma == null || ilan.isitma === '') sorulacak.push('ısıtma');
  else if (/soba/.test(kucuk(ilan.isitma))) elemeler.push(`Isıtma: ${ilan.isitma}`);

  if (!konum.atakent && /atakent/.test(yazi)) sorulacak.push('Atakent mi? kontrol et');
  if (!ILCELER[konum.ilce]) sorulacak.push('konum (mahalle)');
  if (m2 == null) sorulacak.push('m²');

  const eksik = [...new Set(sorulacak)];
  if (elemeler.length) {
    return { uygun_mu: false, puan: null, gerekceler: [`Elendi: ${elemeler.join('; ')}`], eksik_bilgiler: eksik };
  }

  // --- 2. Puan ---
  const W = K.agirliklar;
  const parcalar = []; // {w, v, arti, eksi}
  const ekle = (w, v, arti, eksi) => { if (v != null) parcalar.push({ w, v, arti, eksi }); };

  ekle(W.m9, konum.m9,
    konum.m9Metin ?? "Deniz'in işine ulaşım iyi (mahalleye göre tahmini)",
    konum.m9Metin ?? "M9'a uzak; Deniz'in yolu uzayabilir (tahmini)");

  ekle(W.isyeri, konum.isyeri, 'Esenyurt\'taki işe yakın (tahmini)', 'Esenyurt\'taki işe uzak (tahmini)');
  // Bilinmeyen konum ve büyüklük nötr (0,5) sayılır; yoksa yalnız fiyata bakıp 100 ya da 15 çıkıyordu (K-033).
  if (konum.m9 == null) ekle(W.m9, 0.5, null, 'Konum bildirimde yok; mahalle sorulmalı');
  if (konum.isyeri == null) ekle(W.isyeri, 0.5, null, null);

  if (toplam != null) {
    const v = sinirla((K.butce.normal - toplam) / (K.butce.normal * 0.5));
    const ne = aidat != null ? 'Kira + aidat' : 'Kira';
    const yuzde = Math.round(((K.butce.normal - toplam) / K.butce.normal) * 100);
    ekle(W.butce, v,
      `${ne} ${tl(toplam)}, bütçenin %${yuzde} altında`,
      toplam > K.butce.normal ? `Bütçenin üstünde (${tl(toplam)})` : `${ne} ${tl(toplam)}, bütçeye yakın`);
  }

  if (m2 != null) {
    const vm = sinirla((m2 - K.enAzM2) / 80);
    const vo = oda ? sinirla((oda.oda - 1) / 2) : null;
    const v = vo == null ? vm : (vm + vo) / 2;
    const tarif = `${ilan.oda ? `${ilan.oda}, ` : ''}${m2} m² ${net != null ? 'net' : 'brüt'}`;
    ekle(W.buyukluk, v, `Geniş: ${tarif}`, `Küçük: ${tarif}`);
  } else {
    ekle(W.buyukluk, 0.5, null, null);
  }

  if (yas) {
    const v = yas.ust === Infinity ? 0 : sinirla(1 - yas.ust / enFazlaYas);
    const arti = yas.ust === 0 ? 'Sıfır bina' : `Bina ${ilan.bina_yasi} yaşında`;
    const eksi = konum.atakent && yas.ust > enFazlaYas
      ? `Bina ${ilan.bina_yasi} yaşında; deprem güvenliği sorulmalı`
      : `Bina ${ilan.bina_yasi} yaşında`;
    ekle(W.binaYasi, v, arti, eksi);
  }

  const isitma = kucuk(ilan.isitma);
  if (isitma) {
    ekle(W.kombi, /kombi|doğalgaz|dogalgaz/.test(isitma) ? 1 : 0, 'Doğalgaz kombi', null);
    if (/yerden/.test(isitma) || /yerden ısıtma/.test(yazi)) ekle(W.yerdenIsitma, 1, 'Yerden ısıtma', null);
  } else if (/yerden ısıtma/.test(yazi)) {
    ekle(W.yerdenIsitma, 1, 'Yerden ısıtma', null);
  }

  // Evet/hayır alanları: alan biliniyorsa ona, yoksa yalnızca metinde açıkça geçiyorsa (artı) bakılır.
  const evetHayir = (alan, desen, w, ad) => {
    if (ilan[alan] === true) ekle(w, 1, ad, null);
    else if (ilan[alan] === false) ekle(w, 0, null, `${ad} yok`);
    else if (desen && desen.test(yazi)) ekle(w, 1, `${ad} (ilan metnine göre)`, null);
  };
  evetHayir('site_ici', /site içi|sitesi|\bsitede\b|güvenlikli/, W.siteIci, 'Site içi');
  evetHayir('balkon', /balkon/, W.balkon, 'Balkon');
  evetHayir('otopark', /otopark/, W.otopark, 'Otopark');
  evetHayir('asansor', /asansör/, W.asansor, 'Asansör');
  if (/\bpark\b|parka|yeşil alan|orman/.test(yazi.replace(/arena park|otopark/g, ''))) ekle(W.yesil, 1, 'Yeşil alana yakın (ilan metnine göre)', null);
  if (/market|çarşı|avm/.test(yazi)) ekle(W.market, 1, 'Markete/çarşıya yakın (ilan metnine göre)', null);
  if (YAPILI_IFADESI.test(yazi)) ekle(W.banyoMutfak, 1, 'Banyo/mutfak yapılı (ilan metnine göre)', null);
  if (konum.atakent && K.atakent.tercihNoktalari.some((n) => yazi.includes(n))) {
    ekle(W.atakentNokta, 1, "Atakent'te tercih ettiğiniz bölgede", null);
  }

  const katSayisi = ilan.kat_sayisi ?? null;
  const enUst = kat?.tur === 'cati' || (kat?.no != null && katSayisi != null && kat.no >= katSayisi);
  if (kat?.tur === 'normal' && katSayisi != null) ekle(W.araKat, enUst ? 0 : 1, 'Ara kat', null);

  const toplamW = parcalar.reduce((t, p) => t + p.w, 0);
  let puan = toplamW ? (100 * parcalar.reduce((t, p) => t + p.w * p.v, 0)) / toplamW : 50;

  const cezalar = [];
  if (ilan.depozito_tl != null && kira != null && ilan.depozito_tl > 2 * kira) cezalar.push(`Depozito yüksek (${tl(ilan.depozito_tl)})`);
  if (ilan.kimden === 'emlak') cezalar.push('Emlakçıdan (komisyon olabilir)');
  if (enUst) cezalar.push('En üst kat');
  puan = Math.round(Math.max(0, Math.min(100, puan - cezalar.length * K.cezaPuani)));

  // --- 3. Esnek bütçe bölgesi ---
  if (toplam != null && toplam > K.butce.normal && puan < K.butce.esnekIcinEnAzPuan) {
    return {
      uygun_mu: false,
      puan: null,
      gerekceler: [`Elendi: bütçenin üstünde (${tl(toplam)}) ve puanı ${puan}; ${tl(K.butce.normal)}-${tl(K.butce.esnek)} arası için en az ${K.butce.esnekIcinEnAzPuan} gerekir`],
      eksik_bilgiler: eksik,
    };
  }

  // --- Gerekçeler: en güçlü yanlar önce, en zayıf yan ya da sorulacaklar sonda ---
  const artilar = parcalar.filter((p) => p.v >= 0.6 && p.arti).sort((a, b) => b.w * b.v - a.w * a.v).map((p) => p.arti);
  const eksiler = parcalar.filter((p) => p.v <= 0.4 && p.eksi).sort((a, b) => b.w * (1 - b.v) - a.w * (1 - a.v)).map((p) => p.eksi);
  const gerekceler = artilar.slice(0, 2);
  const zayif = [...cezalar, ...eksiler];
  if (zayif.length) gerekceler.push(zayif[0]);
  if (donusum && yeniSayilir) gerekceler.push('Mahallenin bir kısmında dönüşüm kararı var; yeni site olduğu için elenmedi');
  if (eksik.length) gerekceler.push(`Sorulmalı: ${eksik.join(', ')}`);
  else if (zayif[1]) gerekceler.push(zayif[1]);
  if (gerekceler.length < 2 && artilar[2]) gerekceler.splice(1, 0, artilar[2]);

  return { uygun_mu: true, puan, gerekceler: gerekceler.slice(0, 4), eksik_bilgiler: eksik };
}

// Var olan bir ilanı verilen kriterlerle yeniden puanlar. Durum ve notlara dokunmaz.
// Puanlamanın üretmediği "sorulmalı" maddeleri (e-postadan gelen ekler) korunur.
// Dönüş: değişen alanlarla yeni satır, değişiklik yoksa null.
const PUANLA_URETIR = /^(fiyat|aidat|oda sayısı|bina yaşı|yapım yılı|kat|asansör|ısıtma|Atakent mi\? kontrol et)$/;
export function yenidenPuanla(eski, yil = new Date().getFullYear(), K = KRITERLER) {
  const p = puanla(eski, yil, K);
  const eksik = [...new Set([...(p.eksik_bilgiler ?? []), ...(eski.eksik_bilgiler ?? []).filter((e) => !PUANLA_URETIR.test(e))])];
  const yeni = { ...eski, ...p, eksik_bilgiler: eksik };
  const degisti = ['uygun_mu', 'puan', 'gerekceler', 'eksik_bilgiler'].some((k) => JSON.stringify(yeni[k]) !== JSON.stringify(eski[k]));
  return degisti ? yeni : null;
}

// Eşyalı mı? Alan doluysa o; değilse başlık/açıklamadan (K-038). true | false | null (yazmıyor ya da ikisi de olur)
export function esyaliBul(ilan) {
  if (ilan.esyali === true || ilan.esyali === false) return ilan.esyali;
  const baslik = kucuk(ilan.baslik);
  // "beyaz eşyalı" yalnızca buzdolabı vb. demektir, evi eşyalı yapmaz.
  const t = `${baslik} ${kucuk(ilan.aciklama)}`.replace(/beyaz\s+e[sş]yal[ıi]/g, ' ');
  const bos = /e[sş]yas[ıi]z/.test(t) || /(?<![\p{L}])boş+(?![\p{L}])/u.test(baslik);
  const dolu = /e[sş]yal[ıi]|mobilyal[ıi]|furnished/.test(t.replace(/unfurnished/g, ' '));
  if (bos === dolu) return null;
  return dolu;
}

// İlanı kim veriyor? Alan doluysa o; değilse başlık/açıklamadan tahmin. 'sahibi' | 'emlak' | null
const SAHIBI_IFADESI = /sah[iı]b[iı]nden(?!\.com)|ev sah[iı]b[iı]/;
const EMLAK_IFADESI = /re\/?max|gayrimenkul|emlak|realty|century ?21|coldwell|turyap|danışman|yatırım|invest|propert|keller|\bera\b|estate|komisyon/;
export function kimdenBul(ilan) {
  if (ilan.kimden === 'sahibi' || ilan.kimden === 'emlak') return ilan.kimden;
  const t = kucuk(`${ilan.baslik ?? ''} ${ilan.aciklama ?? ''}`);
  if (SAHIBI_IFADESI.test(t)) return 'sahibi';
  if (EMLAK_IFADESI.test(t)) return 'emlak';
  return null;
}
