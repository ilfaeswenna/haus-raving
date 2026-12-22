// Kullanıcının sahibinden'den kopyalayıp yapıştırdığı ilan metnini okur.
// Hem sayfadaki bilgi tablosunu ("Bina Yaşı  31-35 arası", "Aidat (TL)  1.500" ...)
// hem de serbest açıklamayı ("35 yıllık bina", "kombili", "dönüşüm kapıda" ...) tanır.
// Dönüş: { alanlar: ilan alanları (yalnızca bulunanlar), notlar: kullanıcıya gösterilecek maddeler }
import { RISKLI_IFADESI, DONUSUM_IFADESI, BAKIMSIZ_IFADESI } from './kriterler.js';

const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr');
const sayi = (s) => {
  const t = String(s ?? '').replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : null;
};

// "Etiket  değer" satırı (sekme, iki nokta ya da satır sonuyla ayrılmış)
function etiketDegeri(metin, etiket) {
  const r = new RegExp(`(?:^|\\n)\\s*${etiket}\\s*[:\\t]?\\s*(?:\\n\\s*)?([^\\n\\t]+)`, 'i');
  const m = metin.match(r);
  return m ? m[1].trim() : null;
}

export function aciklamaCoz(hamMetin, ilan = {}) {
  const metin = String(hamMetin ?? '').replace(/\r/g, '');
  const k = kucuk(metin);
  const alanlar = {};
  const notlar = [];
  const yil = new Date().getFullYear();

  // --- Bina yaşı ---
  const yasEtiket = etiketDegeri(metin, 'Bina Yaşı');
  let yas = yasEtiket && /\d/.test(yasEtiket) ? yasEtiket.replace(/\s+/g, ' ') : null;
  if (!yas) {
    const m = k.match(/(\d{1,2})\s*(?:yıllık|yaşında(?:ki)?|yaşlı)\s*(?:bina|apartman|yapı)?/)
      ?? k.match(/bina\s*yaşı\s*[:\-]?\s*(\d{1,2})/);
    if (m) yas = m[1];
  }
  if (!yas) {
    const m = k.match(/(?:yapım\s*yılı|inşa\s*(?:yılı|tarihi)|(?<!\d)(?:19|20)\d{2}\s*yapımı?)\D{0,5}((?:19|20)\d{2})?/);
    const yapim = m && (m[1] ?? (k.match(/((?:19|20)\d{2})\s*yapımı?/) ?? [])[1]);
    if (yapim) yas = String(yil - Number(yapim));
  }
  if (yas) { alanlar.bina_yasi = yas; notlar.push(`Bina yaşı: ${yas}`); }

  // --- Para ---
  const aidat = sayi(etiketDegeri(metin, 'Aidat \\(TL\\)') ?? (k.match(/aidat\D{0,12}([\d.]{3,7})/) ?? [])[1]);
  if (aidat != null && aidat < 30000) { alanlar.aidat_tl = aidat; notlar.push(`Aidat: ${aidat.toLocaleString('tr-TR')} TL`); }
  let depozito = sayi(etiketDegeri(metin, 'Depozito \\(TL\\)'));
  if (depozito == null) {
    const kiraKati = k.match(/(\d)\s*(?:kira|ay)\s*depozito|depozito\D{0,8}(\d)\s*(?:kira|ay)/);
    const kira = ilan.kira_tl;
    if (kiraKati && kira) depozito = Number(kiraKati[1] ?? kiraKati[2]) * kira;
    else depozito = sayi((k.match(/depozito\D{0,12}([\d.]{4,8})/) ?? [])[1]);
  }
  if (depozito != null) { alanlar.depozito_tl = depozito; notlar.push(`Depozito: ${depozito.toLocaleString('tr-TR')} TL`); }

  // --- Kat ---
  const katEtiket = etiketDegeri(metin, 'Bulunduğu Kat');
  const kat = katEtiket ?? (k.match(/(\d{1,2})\s*\.\s*kat/) ?? [])[1]
    ?? ((k.match(/(yüksek giriş|giriş kat|bahçe kat|zemin kat|kot \d|bodrum|çatı kat|en üst kat)/) ?? [])[1] ?? null);
  if (kat) { alanlar.kat = katEtiket ?? (/^\d+$/.test(kat) ? kat : kat.replace(/^./, (c) => c.toLocaleUpperCase('tr'))); notlar.push(`Kat: ${alanlar.kat}`); }
  const katSayisi = sayi(etiketDegeri(metin, 'Kat Sayısı') ?? (k.match(/(\d{1,2})\s*katlı/) ?? [])[1]);
  if (katSayisi != null) alanlar.kat_sayisi = katSayisi;

  // --- Isıtma, eşya, asansör, site, balkon, otopark ---
  const isitma = etiketDegeri(metin, 'Isıtma');
  if (isitma) alanlar.isitma = isitma;
  else if (/yerden ısıtma/.test(k)) alanlar.isitma = 'Yerden Isıtma';
  else if (/kombi|doğalgaz|dogalgaz/.test(k)) alanlar.isitma = 'Kombi (Doğalgaz)';
  else if (/merkezi (ısıtma|sistem)/.test(k)) alanlar.isitma = 'Merkezi';
  else if (/soba/.test(k)) alanlar.isitma = 'Soba';
  if (alanlar.isitma) notlar.push(`Isıtma: ${alanlar.isitma}`);

  const evetHayir = (etiket, evet, hayir) => {
    const e = kucuk(etiketDegeri(metin, etiket));
    if (e) return /evet|var/.test(e) ? true : /hayır|yok/.test(e) ? false : null;
    if (hayir.test(k)) return false;
    if (evet.test(k)) return true;
    return null;
  };
  const esyali = evetHayir('Eşyalı', /eşyalı|mobilyalı/, /eşyasız|boş daire|eşya yok/);
  if (esyali != null) alanlar.esyali = esyali;
  const asansor = evetHayir('Asansör', /asansörlü|asansör var/, /asansörsüz|asansör yok/);
  if (asansor != null) { alanlar.asansor = asansor; notlar.push(asansor ? 'Asansör var' : 'Asansör yok'); }
  const site = evetHayir('Site İçerisinde', /site içi|site içinde|sitesinde/, /site değil/);
  if (site != null) alanlar.site_ici = site;
  const balkon = evetHayir('Balkon', /balkon/, /balkon yok|balkonsuz/);
  if (balkon != null) alanlar.balkon = balkon;
  const otopark = evetHayir('Otopark', /otopark/, /otopark yok/);
  if (otopark != null) alanlar.otopark = otopark;

  // --- Kimden ---
  const kimden = kucuk(etiketDegeri(metin, 'Kimden'));
  if (/sahibinden/.test(kimden)) alanlar.kimden = 'sahibi';
  else if (/emlak|ofis|inşaat|banka/.test(kimden)) alanlar.kimden = 'emlak';
  else if (/sahibinden kiralık|ev sahibinden/.test(k)) alanlar.kimden = 'sahibi';
  else if (/komisyon|emlak ofisi|gayrimenkul|danışman/.test(k)) alanlar.kimden = 'emlak';
  if (alanlar.kimden) notlar.push(alanlar.kimden === 'sahibi' ? 'Ev sahibinden' : 'Emlakçıdan (komisyon olabilir)');

  // --- Uyarı cümleleri: dönüşüm, risk, bakım ---
  const cumleler = metin.split(/(?<=[.!?\n])\s+/).map((c) => c.trim()).filter(Boolean);
  const uyarilar = cumleler.filter((c) => {
    const kc = kucuk(c);
    return RISKLI_IFADESI.test(kc) || DONUSUM_IFADESI.test(kc) || BAKIMSIZ_IFADESI.test(kc)
      || /dönüşüm|deprem|güçlendir|yıkım|hasar|nem|rutubet|küf|komisyon|aramayın/.test(kc);
  });
  for (const u of uyarilar.slice(0, 5)) notlar.push(`⚠ "${u.length > 160 ? `${u.slice(0, 157)}…` : u}"`);

  return { alanlar, notlar };
}
