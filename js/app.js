import {
  ilanlariGetir, ilanGetir, durumGuncelle, konumKaydet, bakildiIsaretle, ilanBilgileriKaydet, begeniKaydet,
  ozetleriGetir, kontrolleriGetir, ayarlariGetir, ayarlariKaydet, puanlariYaz, notlariGetir, notEkle, yenile, ilanEkle,
  isIlanlariGetir, isIlaniEkle, isIlaniGuncelle,
} from './store.js';
import {
  linktenOturumAl, girisliMi, kullaniciEposta, girisLinkiGonder, kodlaGiris, cikisYap, GirisGerekli,
} from './supabase.js';
import { MAHALLE_KONUMLARI, M9_KONUMLARI, VIZYON_PARK, siteBul, siteAdiCikar, siteAra } from './konumlar.js';
import { ulasimHesapla, ulasimKisa, ulasimDetay } from './ulasim.js';
import { aciklamaCoz } from './aciklama.js';
import { gosterilsinMi, eskidiMi, gorulmeyenGun } from './guncellik.js';
import { mahalleAnahtari, yenidenPuanla, kimdenBul, esyaliBul, istenmeyenIlce } from './puanla.js';
import { SATILIK, ILLER, satilikPuanla, satilikMetinCoz, linkCoz } from './satilik.js';
import { KREDI_TURLERI, ORAN_TARIHI, bankalar, yillikKrediler, krediHesapla, hangiKrediLinki, tutarOku, oranOku } from './kredi.js';
import { isEslestir, isLinkiCoz, isverenFirmasiMi, tazeMi, HAZIR_ARAMALAR } from './is.js';
import { yerImi } from './yerimi.js';
import { KRITERLER, kriterleriBirlestir, ayarlanabilirKisim, DONUSUM_MAHALLELERI } from './kriterler.js';

const DURUMLAR = [
  { kod: 'yeni', ad: 'Yeni' },
  { kod: 'aranacak', ad: 'Aranacak' },
  { kod: 'gezilecek', ad: 'Gezilecek' },
  { kod: 'gezildi', ad: 'Gezildi' },
  { kod: 'elendi', ad: 'Elendi' },
];
const DURUM_ADI = Object.fromEntries(DURUMLAR.map((d) => [d.kod, d.ad]));
const KIMDEN_ADI = { sahibi: 'Ev sahibinden', emlak: 'Emlakçıdan' };
const KAYNAK_ADI = { sahibinden: 'sahibinden', hepsiemlak: 'Hepsiemlak', emlakjet: 'Emlakjet', elle: 'Elle eklendi' };

const ekran = document.getElementById('ekran');

// Ekranda kalan seçimler (sayfa yenilenince sıfırlanır)
const ayar = {
  filtre: null,               // SEKMELER'den biri; boşsa yeni ilan varsa 'yeniGelen', yoksa 'bakilmamis'
  goster: 30,                 // listede kaç kart gösterilecek
  mahalle: null,              // haritada seçili mahalle
  ilan: null,                 // haritada seçili ilan
  haritaGorunumu: null,       // haritanın son merkezi ve yakınlığı (geri dönünce aynı yer)
};
const SAYFA = 30;

// Kiralık ekranların gördüğü ilanlar: satılıklar ve istemediğimiz mahalleler hiçbir yerde çıkmaz (K-039).
async function kiraliklariGetir({ hepsi = false } = {}) {
  const kiraliklar = (await ilanlariGetir()).filter((i) => i.tur !== 'satilik');
  if (hepsi) return kiraliklar;
  const istenmeyen = new Set(aktifKriterler.istenmeyenMahalleler ?? []);
  return kiraliklar.filter((i) => gosterilsinMi(i) && !istenmeyen.has(mahalleKodu(i)) && !istenmeyenIlce(i, aktifKriterler));
}
// Satılıkların puanı ve kira tahmini her açılışta güncel kiralıklarla hesaplanır, saklanmaz.
async function satiliklariGetir() {
  const hepsi = await ilanlariGetir();
  const kiraliklar = hepsi.filter((i) => i.tur !== 'satilik');
  return hepsi.filter((i) => i.tur === 'satilik' && gosterilsinMi(i)).map((i) => ({ ...i, ...satilikPuanla(i, kiraliklar) }));
}

// ---------- yardımcılar ----------

// Kullanıcıdan ya da ilandan gelen her metin bu fonksiyondan geçer (güvenlik).
function esc(deger) {
  return String(deger ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const tl = (n) => `${new Intl.NumberFormat('tr-TR').format(n)} TL`;

function toplamAylik(ilan) {
  if (ilan.kira_tl == null) return null;
  return ilan.kira_tl + (ilan.aidat_tl ?? 0);
}

function guvenliLink(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

function tarih(iso) {
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

function zaman(iso) {
  return new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function puanRozeti(ilan) {
  if (!ilan.uygun_mu) return '<span class="puan yok" title="Kurallara takıldı">elendi</span>';
  if (ilan.puan == null) return '<span class="puan orta"><b>?</b>puan</span>';
  const sinif = ilan.puan >= 70 ? '' : 'orta';
  return `<span class="puan ${sinif}"><b>${esc(ilan.puan)}</b>puan</span>`;
}

// "Yeni gelenler": her telefon, kullanıcının "gördüm" dediği anı hatırlar.
const SON_BAKIS_ANAHTARI = 'kiralik-ev-son-bakis';
function sonBakis() {
  let deger = localStorage.getItem(SON_BAKIS_ANAHTARI);
  if (!deger) { deger = new Date().toISOString(); localStorage.setItem(SON_BAKIS_ANAHTARI, deger); }
  return deger;
}
const yeniMi = (ilan) => Boolean(ilan.uygun_mu && ilan.eklenme && ilan.eklenme > sonBakis());

function etiketler(ilan) {
  const sol = [];
  if (yeniMi(ilan)) sol.push('<span class="etiket yeni">yeni</span>');
  if (ilan.durum !== 'yeni') sol.push(`<span class="etiket durum">${esc(DURUM_ADI[ilan.durum] ?? ilan.durum)}</span>`);
  const esyali = esyaliBul(ilan);
  if (esyali != null && ilan.tur !== 'satilik') sol.push(`<span class="etiket esya">${esyali ? 'eşyalı' : 'eşyasız'}</span>`);
  if (ilan.tur === 'satilik' && ilan.kredi) sol.push('<span class="etiket kredi">krediye uygun</span>');
  const begeni = [['Fatih', ilan.begeni_ben], ['Deniz', ilan.begeni_deniz]].filter(([, d]) => d).map(([k, d]) => `${k}: ${begeniAdi(d)}`);
  if (begeni.length) sol.push(`<span class="etiket begeni">❤ ${esc(begeni.join(' · '))}</span>`);
  const toplam = toplamAylik(ilan);
  if (ilan.uygun_mu && toplam != null && toplam > aktifKriterler.butce.normal) sol.push('<span class="etiket uyari">bütçenin üstünde</span>');
  if (ilan.uygun_mu && ilan.eksik_bilgiler?.length) sol.push(`<span class="etiket uyari">${ilan.eksik_bilgiler.length} bilgi sorulmalı</span>`);
  if (eskidiMi(ilan)) sol.push('<span class="etiket uyari">yayında mı? kontrol edin</span>');
  const gun = ilan.ilan_tarihi ?? ilan.bulundugu_tarih;
  const sag = [KIMDEN_ADI[kimdenBul(ilan)] ?? 'kimden ?', gun ? kisaTarih(gun) : null].filter(Boolean).map(esc).join(' · ');
  return `<div class="kart-alt"><div class="etiketler">${sol.join('')}</div><span class="kaynak">${sag}</span></div>`;
}

function kisaTarih(iso) {
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function fiyatSatiri(ilan) {
  if (ilan.tur === 'satilik') return `<div class="fiyat">${ilan.fiyat_tl != null ? tl(ilan.fiyat_tl) : 'Fiyat yok'}</div>`;
  if (ilan.kira_tl == null) return '<div class="fiyat">Fiyat yok</div>';
  const aidat = ilan.aidat_tl != null ? ` <small>+ ${tl(ilan.aidat_tl)} aidat</small>` : ' <small>+ aidat ?</small>';
  return `<div class="fiyat">${tl(ilan.kira_tl)}${aidat}</div>`;
}

function kutucuklar(ilan) {
  const m2 = ilan.m2_net ? `${ilan.m2_net} m² net` : ilan.m2_brut ? `${ilan.m2_brut} m²` : null;
  const kat = ilan.kat ? (/^\d+$/.test(ilan.kat) ? `${ilan.kat}. kat` : ilan.kat) : null;
  const m9 = (ilan.gerekceler ?? []).some((g) => /^M9 .* durağı mahallede/.test(g)) ? 'M9 durağı yakın' : null;
  const parcalar = [ilan.oda, m2, kat, ilan.bina_yasi != null && ilan.bina_yasi !== '' ? `bina ${ilan.bina_yasi} yaş` : null, m9];
  return `<div class="kutucuklar">${parcalar.filter(Boolean).map((p) => `<span>${esc(p)}</span>`).join('')}</div>`;
}

const konumMetni = (ilan) => [ilan.mahalle, ilan.ilce, ilan.tur === 'satilik' ? ilan.il : null].filter(Boolean).join(' · ');

// İlanın bilinen yeri: işaretlenmiş konum, yoksa mahallenin ortası.
// Haritada kendi noktası olan ilanlar: elle işaretlenen konum ya da başlıktaki site adı (K-029).
function ilanNoktasi(ilan) {
  if (ilan.enlem != null && ilan.boylam != null) return { konum: [ilan.enlem, ilan.boylam], tur: 'tam' };
  const site = siteBul(ilan);
  return site ? { konum: site.konum, tur: 'site', ad: site.ad } : null;
}

function ilanKonumu(ilan) {
  const nokta = ilanNoktasi(ilan);
  if (nokta) return { konum: nokta.konum, tam: nokta.tur === 'tam', site: nokta.ad };
  const konum = kayitliMahalleKonumu(konumKodu(ilan));
  return konum ? { konum, tam: false } : null;
}
// Google Maps'te ilanın yeri (iğne). Tarifi kullanıcı oradan kendisi alır (K-035).
function haritadaGoster(ilan) {
  const yer = ilanKonumu(ilan);
  const ad = yer?.tam ? null : siteAdiCikar(ilan);
  const sorgu = yer?.tam ? yer.konum.join(',')
    : [ad, ilan.mahalle, ilan.ilce, ilan.il ?? (ilan.tur === 'satilik' ? null : 'İstanbul')].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sorgu)}`;
}
const ulasimOnbellek = new Map();
function ulasim(ilan) {
  if (ilan.tur === 'satilik') return null;
  const yer = ilanKonumu(ilan);
  if (!yer) return null;
  const anahtar = yer.konum.join(',');
  if (!ulasimOnbellek.has(anahtar)) ulasimOnbellek.set(anahtar, ulasimHesapla(yer.konum));
  return { ...ulasimOnbellek.get(anahtar), tam: yer.tam };
}

// Satılıkta: kiraya verilirse ne getirir?
function kiraSatiri(ilan) {
  if (ilan.tur !== 'satilik') return '';
  if (!ilan.kira_tahmini) return '<p class="kira-getirisi bos">Potansiyel kira: konum ya da büyüklük bilinmiyor</p>';
  return `<p class="kira-getirisi">Potansiyel kira <b>~${tl(ilan.kira_tahmini.aylik)}/ay</b>${ilan.getiri != null ? ` · yılda %${String(ilan.getiri).replace('.', ',')}` : ''}${ilan.kira_tahmini.guven === 'kaba' ? ' · kaba tahmin' : ''}</p>`;
}

function kart(ilan) {
  const neden = ilan.uygun_mu
    ? (ilan.gerekceler ?? []).find((g) => !/^M9 .* durağı mahallede/.test(g) && !g.startsWith('Sorulmalı'))
    : (ilan.gerekceler?.[0] ?? '').replace(/^Elendi:\s*/, 'Neden elendi: ');
  return `
    <a class="kart ${ilan.uygun_mu ? '' : 'uygunsuz'}" href="#/ilan/${encodeURIComponent(ilan.id)}">
      <div class="kart-bas">
        <div class="kart-fiyat">${fiyatSatiri(ilan)}<div class="konum">${esc(konumMetni(ilan))}</div></div>
        ${puanRozeti(ilan)}
      </div>
      ${kutucuklar(ilan)}
      <p class="kart-baslik">${esc(ilan.baslik)}</p>
      ${kiraSatiri(ilan)}${krediSatiri(ilan)}
      ${neden ? `<p class="neden">${esc(neden)}</p>` : ''}
      ${ilan.uygun_mu && ulasim(ilan) ? `<p class="ulasim">${esc(ulasimKisa(ulasim(ilan)))}</p>` : ''}
      ${etiketler(ilan)}
    </a>`;
}

// ---------- ekranlar ----------

const LISTEMIZ = ['aranacak', 'gezilecek', 'gezildi'];
// Beğeni dereceleri (K-029), kişi başına ayrı.
// Veritabanında 'Ben' diye kayıtlı kişi Fatih'tir; ekranda adıyla görünür.
const kisiAdi = (k) => (k === 'Ben' ? 'Fatih' : k);
const BEGENILER = [[4, 'Favori', '❤'], [3, 'Çok iyi', '★★★'], [2, 'İyi', '★★'], [1, 'Orta', '★']];
const begeniToplami = (i) => (i.begeni_ben ?? 0) + (i.begeni_deniz ?? 0);
const begeniAdi = (d) => BEGENILER.find(([v]) => v === d)?.[1];
// İlanı kim veriyor (K-029): en önemli ayrım. 'sahibi' | 'emlak' | 'hepsi'
const KIMDEN_SECENEKLERI = [
  { kod: 'sahibi', ad: 'Ev sahibinden' },
  { kod: 'emlak', ad: 'Emlakçıdan', not: 'komisyonlu' },
  { kod: 'hepsi', ad: 'Hepsi' },
];
let kimdenSecimi = localStorage.getItem('kiralik-ev-kimden') || 'sahibi';
const kimdenUyar = (kod) => (i) => kod === 'hepsi' || kimdenBul(i) === kod;
// Eşyalı / eşyasız ayrımı (K-038)
const ESYA_SECENEKLERI = [
  { kod: 'hepsi', ad: 'Hepsi', sec: () => true },
  { kod: 'esyali', ad: 'Eşyalı', sec: (i) => esyaliBul(i) === true },
  { kod: 'esyasiz', ad: 'Eşyasız', sec: (i) => esyaliBul(i) === false },
  { kod: 'belirsiz', ad: 'Yazmıyor', sec: (i) => esyaliBul(i) === null },
];
let esyaSecimi = localStorage.getItem('kiralik-ev-esya') || 'hepsi';
const esyaUyar = (i) => (ESYA_SECENEKLERI.find((e) => e.kod === esyaSecimi) ?? ESYA_SECENEKLERI[0]).sec(i);
const SEKMELER = [
  { kod: 'yeniGelen', ad: 'Yeni gelenler', sec: (i) => yeniMi(i) && i.durum === 'yeni' },
  { kod: 'bakilmamis', ad: 'Bakılmamış', sec: (i) => i.uygun_mu && i.durum === 'yeni' && !i.bakilma },
  { kod: 'incelenen', ad: 'İncelenen', sec: (i) => i.uygun_mu && i.durum === 'yeni' && Boolean(i.bakilma) },
  { kod: 'begenilen', ad: 'Beğendiklerimiz', sec: (i) => i.durum !== 'elendi' && begeniToplami(i) > 0 },
  { kod: 'aranacak', ad: 'Aranacak', sec: (i) => i.durum === 'aranacak' },
  { kod: 'gezilecek', ad: 'Gezilecek', sec: (i) => i.durum === 'gezilecek' },
  { kod: 'gezildi', ad: 'Gezildi', sec: (i) => i.durum === 'gezildi' },
  { kod: 'elendi', ad: 'Elediklerimiz', sec: (i) => i.durum === 'elendi' },
  { kod: 'takilan', ad: 'Kurallara takılan', sec: (i) => !i.uygun_mu && i.durum === 'yeni' },
  // Eski bağlantılar için: "aktif" = listeye alınmamış bütün uygun ilanlar
  { kod: 'aktif', ad: 'Uygun ilanların hepsi', gizli: true, sec: (i) => i.uygun_mu && i.durum === 'yeni' },
];

async function listeEkrani() {
  const butunIlanlar = await kiraliklariGetir();
  const hepsi = butunIlanlar.filter(esyaUyar);
  // Listemiz (aranacak/gezilecek/gezildi) ve elediklerimiz kimden ayrımından etkilenmez.
  const ayrimli = (t) => !LISTEMIZ.includes(t.kod) && !['elendi', 'begenilen'].includes(t.kod);
  const kimdenSayisi = Object.fromEntries(KIMDEN_SECENEKLERI.map((k) => [k.kod,
    hepsi.filter((i) => i.uygun_mu && i.durum === 'yeni').filter(kimdenUyar(k.kod)).length]));
  const tumu = hepsi.filter((i) => !ayrimli(SEKMELER.find((t) => t.kod === ayar.filtre) ?? {}) || kimdenUyar(kimdenSecimi)(i));
  const sayilar = Object.fromEntries(SEKMELER.map((t) => [t.kod,
    hepsi.filter((i) => !ayrimli(t) || kimdenUyar(kimdenSecimi)(i)).filter(t.sec).length]));
  if (!ayar.filtre) ayar.filtre = sayilar.yeniGelen ? 'yeniGelen' : 'bakilmamis';
  if (ayar.filtre === 'yeniGelen' && !sayilar.yeniGelen) ayar.filtre = 'bakilmamis';
  const sekme = SEKMELER.find((t) => t.kod === ayar.filtre) ?? SEKMELER[1];

  const secili = tumu.filter(sekme.sec).sort(sekme.kod === 'takilan'
    ? (a, b) => (b.eklenme ?? '').localeCompare(a.eklenme ?? '')
    : sekme.kod === 'begenilen' ? (a, b) => (begeniToplami(b) - begeniToplami(a)) || ((b.puan ?? -1) - (a.puan ?? -1))
    : (a, b) => (b.uygun_mu - a.uygun_mu) || ((b.puan ?? -1) - (a.puan ?? -1)));
  const kalan = Math.max(0, secili.length - ayar.goster);
  const esyaSayisi = (e) => butunIlanlar.filter((i) => !ayrimli(sekme) || kimdenUyar(kimdenSecimi)(i)).filter(sekme.sec).filter(e.sec).length;
  const esyaCubugu = `
    <div class="esya-secimi" role="group" aria-label="Eşyalı mı">
      ${ESYA_SECENEKLERI.map((e) => `<button type="button" data-esya="${e.kod}" class="${e.kod === esyaSecimi ? 'secili' : ''}">${esc(e.ad)} <span>${esyaSayisi(e)}</span></button>`).join('')}
    </div>`;

  const cipler = SEKMELER.filter((t) => (!t.gizli || t.kod === sekme.kod) && (t.kod !== 'yeniGelen' || sayilar.yeniGelen)).map((t) => `
    <button class="cip ${t.kod === sekme.kod ? 'secili' : ''} ${t.kod === 'yeniGelen' ? 'cip-yeni' : ''}" data-filtre="${t.kod}">
      ${esc(t.ad)}<span class="sayi">${sayilar[t.kod]}</span>
    </button>`).join('');

  const serit = sayilar.yeniGelen ? `
    <div class="serit">
      <button class="serit-ana" data-filtre="yeniGelen" type="button"><b>${sayilar.yeniGelen} yeni ilan</b> son bakışınızdan beri</button>
      <button class="serit-tamam" id="gordum" type="button">Gördüm</button>
    </div>` : '';

  const aciklama = sekme.kod === 'takilan'
    ? 'Otomatik elenenler; nedeni kartta.'
    : sekme.kod === 'yeniGelen' ? 'Son bakışınızdan beri gelenler.'
      : sekme.kod === 'bakilmamis' ? 'Henüz hiç açılmamış ilanlar, puana göre.'
        : sekme.kod === 'incelenen' ? 'Açıp baktığınız ama listeye almadığınız ilanlar.'
          : sekme.kod === 'begenilen' ? 'İkinizin beğenisine göre sıralı (en çok beğenilen üstte).'
            : 'Puana göre sıralı.';

  const kimdenCubugu = ayrimli(sekme) ? `
    <div class="kimden-secimi" role="group" aria-label="İlanı kim veriyor">
      ${KIMDEN_SECENEKLERI.map((k) => `<button type="button" data-kimden="${k.kod}" class="${k.kod === kimdenSecimi ? 'secili' : ''}">
        ${esc(k.ad)} <span>${kimdenSayisi[k.kod]}</span>${k.not ? `<small>${esc(k.not)}</small>` : ''}</button>`).join('')}
    </div>` : '';

  ekran.innerHTML = `
    ${serit}
    ${kimdenCubugu}
    ${esyaCubugu}
    <div class="filtreler" role="group" aria-label="İlanları süz">${cipler}</div>
    <div class="ozet-satiri">
      <p class="ozet"><b>${secili.length} ilan</b> · ${esc(aciklama)}</p>
      <button id="yenile" class="yenile" type="button" aria-label="Listeyi yenile">↻ Yenile</button>
    </div>
    <div class="liste">${secili.slice(0, ayar.goster).map(kart).join('') || '<p class="bos">Bu bölümde ilan yok.</p>'}</div>
    ${kalan ? `<button class="buton ikincil daha" id="daha" type="button">Daha fazla göster (${kalan} ilan daha)</button>` : ''}`;

  ekran.querySelectorAll('[data-esya]').forEach((b) => b.addEventListener('click', () => {
    esyaSecimi = b.dataset.esya;
    localStorage.setItem('kiralik-ev-esya', esyaSecimi);
    ayar.goster = SAYFA;
    listeEkrani();
  }));
  ekran.querySelectorAll('[data-kimden]').forEach((b) => b.addEventListener('click', () => {
    kimdenSecimi = b.dataset.kimden;
    localStorage.setItem('kiralik-ev-kimden', kimdenSecimi);
    ayar.goster = SAYFA;
    listeEkrani();
  }));
  ekran.querySelectorAll('[data-filtre]').forEach((b) => b.addEventListener('click', () => {
    ayar.filtre = b.dataset.filtre;
    ayar.goster = SAYFA;
    listeEkrani();
  }));
  ekran.querySelector('#gordum')?.addEventListener('click', () => {
    localStorage.setItem(SON_BAKIS_ANAHTARI, new Date().toISOString());
    ayar.filtre = 'bakilmamis';
    ayar.goster = SAYFA;
    listeEkrani();
  });
  ekran.querySelector('#daha')?.addEventListener('click', () => {
    ayar.goster += SAYFA;
    listeEkrani();
  });
  ekran.querySelector('#yenile').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    e.currentTarget.textContent = 'Yenileniyor…';
    yenile();
    await listeEkrani();
  });
}

function bilgi(ad, deger) {
  const bos = deger == null || deger === '';
  return `<div><dt>${esc(ad)}</dt><dd class="${bos ? 'yok' : ''}">${bos ? 'bilinmiyor' : esc(deger)}</dd></div>`;
}

async function detayEkrani(id) {
  let ilan = await ilanGetir(id);
  const satilik = ilan?.tur === 'satilik';
  if (satilik) {
    ilan = (await satiliklariGetir()).find((i) => i.id === id) ?? { ...ilan, ...satilikPuanla(ilan) };
    bolumuGoster('satilik');
  }
  if (!ilan) {
    ekran.innerHTML = '<a class="geri" href="#/ilanlar">‹ İlanlar</a><p class="bos">İlan bulunamadı.</p>';
    return;
  }
  bakildiIsaretle(id).catch(() => {});

  const notlar = await notlariGetir(id);
  const link = guvenliLink(ilan.url);
  const toplam = toplamAylik(ilan);
  const kim = localStorage.getItem('kiralik-ev-kim') || 'Ben';

  ekran.innerHTML = `
    <a class="geri" href="${satilik ? '#/satilik' : '#/ilanlar'}" data-geri>‹ Geri</a>

    <section class="panel detay-bas">
      <div class="kart-bas">
        <div class="kart-fiyat">${fiyatSatiri(ilan)}<div class="konum">${esc(konumMetni(ilan))}</div></div>
        ${puanRozeti(ilan)}
      </div>
      ${kutucuklar(ilan)}
      <h2>${esc(ilan.baslik)}</h2>
      ${etiketler(ilan)}
    </section>

    <section class="panel">
      <h3>${ilan.uygun_mu ? 'Neden bu puan?' : 'Neden elendi?'}</h3>
      <ul class="gerekce">${(ilan.gerekceler ?? []).map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      ${ilan.eksik_bilgiler?.length && !(ilan.gerekceler ?? []).some((g) => g.startsWith('Sorulmalı')) ? `<p class="ozellik">Sorulması gerekenler: ${ilan.eksik_bilgiler.map(esc).join(', ')}</p>` : ''}
    </section>

    ${satilik ? `<section class="panel">
      <h3>Kiraya verirsek</h3>
      ${ilan.kira_tahmini ? `<p class="ulasim-toplam">~${tl(ilan.kira_tahmini.aylik)} / ay</p>
      <ul class="gerekce">
        <li>Dayanak: ${esc(ilan.kira_tahmini.kaynak)}</li>
        ${ilan.getiri != null ? `<li>Yıllık getiri ~%${String(ilan.getiri).replace('.', ',')} · kendini ~${ilan.amorti} yılda öder</li>` : ''}
      </ul>
      <p class="ozellik">${{ iyi: 'Aynı mahalledeki benzer ilanlardan; oldukça güvenilir.', orta: 'Yakın ilanlardan; fikir verir.', kaba: 'Bölge ortalamasından kaba tahmin. Karar vermeden önce yakındaki kiralıklara bakın.' }[ilan.kira_tahmini.guven]} İlan fiyatlarına dayanır; aidat, vergi, boş ay ve kredi faizi düşülmedi.</p>`
      : '<p class="ozellik">Hesaplamak için ilçe ve büyüklük (ya da oda sayısı) gerekiyor; bu bölge için kira verimiz de olmayabilir. İlan sayfasını aşağıya yapıştırırsanız yeniden denerim.</p>'}
    </section>${krediPaneli()}` : ''}

    <section class="panel">
      <h3>Ne kadar beğendik?</h3>
      ${['Ben', 'Deniz'].map((kisi) => {
        const deger = kisi === 'Deniz' ? ilan.begeni_deniz : ilan.begeni_ben;
        return `<div class="begeni-satir"><span>${kisiAdi(kisi)}</span><div class="begeniler">
          ${BEGENILER.map(([v, ad]) => `<button type="button" data-begeni="${v}" data-kisi="${kisi}" class="${deger === v ? 'secili' : ''}">${esc(ad)}</button>`).join('')}
        </div></div>`;
      }).join('')}
    </section>

    <section class="panel">
      <h3>İlanın açıklaması</h3>
      ${ilan.aciklama ? `<p class="ozellik">Açıklamadan çıkanlar:</p>
      <ul class="gerekce aciklama-notlari">${aciklamaCoz(ilan.aciklama, ilan).notlar.map((n) => `<li class="${n.startsWith('⚠') ? 'uyari' : ''}">${esc(n)}</li>`).join('') || '<li>Önemli bir bilgi bulunamadı.</li>'}</ul>` : `<p class="ozellik">Sahibinden'deki ilanın açıklamasını ve bilgi tablosunu (bina yaşı, aidat…) kopyalayıp buraya yapıştırın. Bilgileri ve uyarıları okuyup ilanı yeniden puanlarım.</p>`}
      <details class="aciklama-kutu" ${ilan.aciklama ? '' : 'open'}>
        <summary>${ilan.aciklama ? 'Açıklamayı değiştir' : 'Açıklamayı yapıştır'}</summary>
        <textarea data-aciklama rows="6" placeholder="Açıklamayı buraya yapıştırın…">${esc(ilan.aciklama ?? '')}</textarea>
        <button class="buton" type="button" data-aciklama-oku>Oku ve yeniden puanla</button>
        <p class="ozellik" data-aciklama-mesaj></p>
      </details>
    </section>

    <section class="panel">
      <h3>Durum</h3>
      <div class="durumlar">
        ${DURUMLAR.map((d) => `<button type="button" data-durum="${d.kod}" class="${ilan.durum === d.kod ? 'secili' : ''}">${esc(d.ad)}</button>`).join('')}
      </div>
      ${ilan.durum === 'elendi' ? '' : '<button type="button" class="buton ikincil kotu" data-kotu>Banyo/mutfak kötü — ele</button>'}
      <button type="button" class="buton ikincil kotu" data-kalkti>İlan yayından kalkmış — kaldır</button>
    </section>

    ${ulasim(ilan) ? `<section class="panel">
      <h3>Deniz'in işine ulaşım <small>(Vizyon Park)</small></h3>
      <p class="ulasim-toplam">~${Math.round(ulasim(ilan).toplam)} dakika</p>
      <ol class="ulasim-adimlar">${ulasimDetay(ulasim(ilan)).map((a) => `<li>${esc(a)}</li>`).join('')}</ol>
      <p class="ozellik">Tahmini: ${ulasim(ilan).tam ? 'işaretlediğiniz konumdan' : ulasim(ilan).site ? `${esc(ulasim(ilan).site)} sitesinden` : 'mahallenin ortasından'}, yalnızca yürüme ve M9 metro ile. Otobüs hesaba katılmadı.</p>
    </section>` : ''}

    <section class="panel">
      <h3>Konum</h3>
      <p class="ozellik">${KONUM_VAR(ilan) ? 'Haritada gerçek yeri işaretli.' : siteBul(ilan) ? `Başlıktaki site adından haritada <b>${esc(siteBul(ilan).ad)}</b> sitesinin yerinde gösteriliyor.` : 'Gerçek yeri bilinmiyor; haritada mahallenin içinde yaklaşık gösteriliyor.'}</p>
      <a class="buton" href="${esc(haritadaGoster(ilan))}" target="_blank" rel="noopener noreferrer">📍 Google Maps'te konumu gör</a>
      <button type="button" class="buton ikincil" data-konum-ac>${KONUM_VAR(ilan) ? 'Konumu değiştir' : 'Haritada yerini işaretle'}</button>
      <div class="konum-alani" data-konum-alani hidden>
        <p class="ozellik">En kolayı: İlanı sitede açın, 📍 konum düğmesine dokunun (kurulumu Ayarlar'da). Ya da bu haritada yerine dokunun, Google Maps linkini veya koordinatı yapıştırın.</p>
        <div id="mini-harita"></div>
        <input data-konum-link type="text" inputmode="url" placeholder="Google Maps linki ya da 41.0135, 28.8251" aria-label="Google Maps linki ya da koordinat">
        <p class="ozellik" data-konum-mesaj></p>
        <div class="satir">
          <button class="buton" type="button" data-konum-kaydet disabled>Konumu kaydet</button>
          ${KONUM_VAR(ilan) ? '<button class="buton ikincil" type="button" data-konum-sil>Kaldır</button>' : ''}
        </div>
      </div>
    </section>

    <section class="panel hatirlatma">
      <h3>${satilik ? 'Satın almadan önce' : 'Kiralamadan önce'}</h3>
      <ul class="gerekce">
        ${satilik ? '<li>Bankaya sorun: bu ev için ne kadar kredi çıkar? Ekspertiz değeri ve enerji sınıfı sonucu değiştirir.</li><li>Tapuda kat mülkiyeti, iskân, ipotek ve haciz olup olmadığına bakın.</li>' : ''}
        <li>Fotoğraflarda banyo ve mutfağa bakın; kötüyse yukarıdaki düğmeyle eleyin.</li>
        <li>Binayı e-Devlet'te <strong>Riskli Yapı Sorgulama</strong> ile kontrol edin (adresle sorgulanır).</li>
      </ul>
    </section>

    <section class="panel">
      <h3>Bilgiler</h3>
      <dl class="bilgiler">
        ${satilik ? bilgi('Fiyat', ilan.fiyat_tl != null ? tl(ilan.fiyat_tl) : null) + bilgi('Krediye uygun', ilan.kredi == null ? null : ilan.kredi ? 'Evet' : 'Hayır') : bilgi('Kira', ilan.kira_tl != null ? tl(ilan.kira_tl) : null)}
        ${bilgi('Aidat', ilan.aidat_tl != null ? tl(ilan.aidat_tl) : null)}
        ${satilik ? '' : bilgi('Toplam aylık', toplam != null && ilan.aidat_tl != null ? tl(toplam) : null)}
        ${satilik ? '' : bilgi('Depozito', ilan.depozito_tl != null ? tl(ilan.depozito_tl) : null)}
        ${bilgi('Oda', ilan.oda)}
        ${bilgi('m² (net / brüt)', [ilan.m2_net, ilan.m2_brut].some(Boolean) ? `${ilan.m2_net ?? '–'} / ${ilan.m2_brut ?? '–'}` : null)}
        ${bilgi('Kat', ilan.kat)}
        ${bilgi('Bina yaşı', ilan.bina_yasi)}
        ${bilgi('Isıtma', ilan.isitma)}
        ${bilgi('Eşyalı', esyaliBul(ilan) == null ? null : esyaliBul(ilan) ? 'Evet' : 'Hayır')}
        ${bilgi('Kimden', KIMDEN_ADI[kimdenBul(ilan)] ?? null)}
        ${bilgi('Asansör', ilan.asansor == null ? null : ilan.asansor ? 'Var' : 'Yok')}
        ${bilgi('Site içi', ilan.site_ici == null ? null : ilan.site_ici ? 'Evet' : 'Hayır')}
        ${bilgi('Kaynak', KAYNAK_ADI[ilan.kaynak] ?? ilan.kaynak)}
        ${bilgi('İlan tarihi', ilan.ilan_tarihi ? tarih(ilan.ilan_tarihi) : null)}
        ${bilgi('Bulunduğu gün', tarih(ilan.bulundugu_tarih))}
        ${bilgi('Yayında son görülme', gorulmeyenGun(ilan) == null ? null : gorulmeyenGun(ilan) <= 0 ? 'bugün' : `${gorulmeyenGun(ilan)} gün önce`)}
      </dl>
    </section>

    ${link ? `<a class="buton ikincil" href="${esc(safariLinki(link))}" target="_blank" rel="noopener noreferrer">${IPHONE ? "İlanı Safari'de aç" : 'İlanı sitede aç'}</a>` : ''}

    <section class="panel" style="margin-top:12px">
      <h3>Notlar</h3>
      <ul class="notlar">
        ${notlar.map((n) => `<li><div class="kim">${esc(kisiAdi(n.yazan))} · ${esc(zaman(n.zaman))}</div>${esc(n.metin)}</li>`).join('') || '<li class="ozellik">Henüz not yok.</li>'}
      </ul>
      <form class="not-formu">
        <textarea name="metin" placeholder="Not yaz… (ör. ev sahibi akşam 7'den sonra aranmalı)" required></textarea>
        <div class="satir">
          <select name="yazan" aria-label="Notu yazan">
            <option value="Ben" ${kim === 'Ben' ? 'selected' : ''}>Fatih</option>
            <option ${kim === 'Deniz' ? 'selected' : ''}>Deniz</option>
          </select>
          <button class="buton" type="submit">Notu ekle</button>
        </div>
      </form>
    </section>`;

  ekran.querySelectorAll('[data-begeni]').forEach((b) => b.addEventListener('click', async () => {
    const v = Number(b.dataset.begeni);
    const simdiki = b.dataset.kisi === 'Deniz' ? ilan.begeni_deniz : ilan.begeni_ben;
    await begeniKaydet(id, b.dataset.kisi, simdiki === v ? null : v); // aynısına basınca kaldırılır
    detayEkrani(id);
  }));
  ekran.querySelector('[data-aciklama-oku]').addEventListener('click', async (e) => {
    const metin = ekran.querySelector('[data-aciklama]').value.trim();
    const mesaj = ekran.querySelector('[data-aciklama-mesaj]');
    if (metin.length < 20) { mesaj.textContent = 'Önce açıklamayı yapıştırın.'; return; }
    e.currentTarget.disabled = true;
    mesaj.textContent = 'Okunuyor…';
    const { alanlar } = satilik ? satilikMetinCoz(metin, ilan) : aciklamaCoz(metin, ilan);
    const birlesik = { ...ilan, ...alanlar, aciklama: metin };
    const yeni = satilik ? satilikPuanla(birlesik) : yenidenPuanla(birlesik, new Date().getFullYear(), aktifKriterler) ?? birlesik;
    try {
      await ilanBilgileriKaydet(id, {
        ...alanlar, aciklama: metin,
        uygun_mu: yeni.uygun_mu, puan: yeni.puan, gerekceler: yeni.gerekceler, eksik_bilgiler: yeni.eksik_bilgiler,
      });
      detayEkrani(id);
    } catch (hata) {
      mesaj.textContent = `Kaydedilemedi: ${hata.message}`;
      e.currentTarget.disabled = false;
    }
  });
  if (satilik) krediKur(ekran.querySelector('[data-kredi]'), { fiyat: ilan.fiyat_tl, kira: ilan.kira_tahmini?.aylik });
  ekran.querySelector('[data-konum-ac]').addEventListener('click', (e) => {
    e.currentTarget.hidden = true;
    konumIsaretle(ilan);
  });
  ekran.querySelector('[data-geri]').addEventListener('click', (e) => {
    // Haritadan ya da listeden gelindiyse oraya dön.
    if (sessionStorage.getItem('kiralik-ev-icerden')) { e.preventDefault(); history.back(); }
  });
  ekran.querySelector('[data-kalkti]')?.addEventListener('click', async (e) => {
    if (!confirm('İlan sitede artık yok mu? Uygulamadaki bütün listelerden kalkacak.')) return;
    e.target.disabled = true;
    try {
      await durumGuncelle(ilan.id, 'kalkti');
      yenile();
      location.hash = satilik ? '#/satilik' : '#/ilanlar';
      kisaMesaj('İlan kaldırıldı');
    } catch { e.target.disabled = false; kisaMesaj('Kaldırılamadı; tekrar deneyin.'); }
  });
  ekran.querySelector('[data-kotu]')?.addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    await notEkle(id, localStorage.getItem('kiralik-ev-kim') || 'Ben', 'Banyo/mutfak kötü (fotoğraflara göre) — elendi.');
    await durumGuncelle(id, 'elendi');
    detayEkrani(id);
  });
  ekran.querySelectorAll('[data-durum]').forEach((b) => b.addEventListener('click', async () => {
    await durumGuncelle(id, b.dataset.durum);
    detayEkrani(id);
  }));

  ekran.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const metin = String(form.get('metin')).trim();
    if (!metin) return;
    localStorage.setItem('kiralik-ev-kim', form.get('yazan'));
    await notEkle(id, form.get('yazan'), metin);
    detayEkrani(id);
  });
}

const KONUM_VAR = (ilan) => ilan.enlem != null && ilan.boylam != null;

// Google Maps linkinden ya da "41.01, 28.82" yazısından koordinat çıkarır.
function koordinatCoz(metin) {
  const t = decodeURIComponent(String(metin ?? '').trim());
  const kaliplar = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|ll|query|destination|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /^(-?\d{1,2}\.\d+)\s*[,\s]\s*(-?\d{1,3}\.\d+)$/];
  for (const k of kaliplar) {
    const m = t.match(k);
    if (m) return [Number(m[1]), Number(m[2])];
  }
  return null;
}
const istanbuldaMi = ([en, boy]) => en > 40.7 && en < 41.6 && boy > 27.9 && boy < 29.95;
const turkiyedeMi = ([en, boy]) => en > 35.7 && en < 42.2 && boy > 25.6 && boy < 44.9;
const olasiYer = (ilan, k) => (ilan.tur === 'satilik' ? turkiyedeMi(k) : istanbuldaMi(k));

async function konumIsaretle(ilan) {
  const alan = ekran.querySelector('[data-konum-alani]');
  alan.hidden = false;
  const mesaj = alan.querySelector('[data-konum-mesaj]');
  const kaydet = alan.querySelector('[data-konum-kaydet]');
  const L = await leafletYukle();
  const baslangic = KONUM_VAR(ilan) ? [ilan.enlem, ilan.boylam]
    : kayitliMahalleKonumu(konumKodu(ilan)) ?? (await mahalleKonumu(konumKodu(ilan), ilan)) ?? VIZYON_PARK;
  const mini = L.map('mini-harita', { zoomSnap: 0.5 }).setView(baslangic, KONUM_VAR(ilan) ? 17 : 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mini);
  setTimeout(() => mini.invalidateSize(), 200);
  let secilen = null;
  let igne = null;
  function sec(konum, kaynak) {
    secilen = konum;
    igne ??= L.marker(konum, { icon: L.divIcon({ className: '', iconSize: null, html: '<span class="gercek-isaret iyi"><b><i></i></b></span>' }) }).addTo(mini);
    igne.setLatLng(konum);
    kaydet.disabled = false;
    mesaj.textContent = `${kaynak}: ${konum[0].toFixed(5)}, ${konum[1].toFixed(5)}`;
  }
  if (KONUM_VAR(ilan)) { sec([ilan.enlem, ilan.boylam], 'Kayıtlı konum'); kaydet.disabled = true; }
  else {
    const ad = siteAdiCikar(ilan);
    if (ad) {
      mesaj.textContent = `"${ad}" haritada aranıyor…`;
      const k = await siteAra(ad, ilan);
      if (k && olasiYer(ilan, k) && !secilen) {
        sec(k, `"${ad}" bulundu (doğruysa kaydedin, değilse doğru yere dokunun)`);
        mini.setView(k, 17);
      } else if (!secilen) {
        mesaj.textContent = `"${ad}" haritada bulunamadı. İlanı sitede açıp 📍 konum düğmesine dokunun ya da haritada yerine dokunun.`;
      }
    } else {
      mesaj.textContent = "İlanda site adı yok. İlanı sitede açıp 📍 konum düğmesine dokunun ya da haritada yerine dokunun.";
    }
  }
  mini.on('click', (e) => sec([e.latlng.lat, e.latlng.lng], 'Seçilen yer'));
  alan.querySelector('[data-konum-link]').addEventListener('input', (e) => {
    const deger = e.target.value.trim();
    if (!deger) return;
    const k = koordinatCoz(deger);
    if (k && olasiYer(ilan, k)) { sec(k, 'Linkten alınan yer'); mini.setView(k, 17); return; }
    mesaj.textContent = /goo\.gl|maps\.app/.test(deger)
      ? 'Kısa link okunamıyor. Linki tarayıcıda açın, adres çubuğundaki uzun linki yapıştırın ya da haritaya dokunun.'
      : 'Bu yazıdan konum çıkaramadım. Haritaya dokunarak da seçebilirsiniz.';
  });
  kaydet.addEventListener('click', async () => {
    kaydet.disabled = true;
    mesaj.textContent = 'Kaydediliyor…';
    await konumKaydet(ilan.id, secilen[0], secilen[1]);
    detayEkrani(ilan.id);
  });
  alan.querySelector('[data-konum-sil]')?.addEventListener('click', async () => {
    await konumKaydet(ilan.id, null, null);
    detayEkrani(ilan.id);
  });
}

// ---------- ana sayfa ----------

function miniKart(ilan) {
  return `
    <a class="mini-kart" href="#/ilan/${encodeURIComponent(ilan.id)}">
      ${puanRozeti(ilan)}
      <div class="mini-govde">
        <b>${ilan.kira_tl != null ? tl(ilan.kira_tl) : 'Fiyat yok'}</b>
        <span>${esc([ilan.oda, ilan.mahalle].filter(Boolean).join(' · ') || (ilan.baslik ?? '').slice(0, 40))}${ilan.uygun_mu === false ? ' · elendi' : ''}</span>
      </div>
      <span class="ok">›</span>
    </a>`;
}

async function anaEkran() {
  const tumu = await kiraliklariGetir();
  const sayi = (kod) => tumu.filter(SEKMELER.find((t) => t.kod === kod).sec).length;
  const yeniSayisi = sayi('yeniGelen');
  const sonEklenme = tumu.reduce((en, i) => (i.eklenme && i.eklenme > en ? i.eklenme : en), '');
  const sonKontrol = await sonKontrolZamani();
  const oneriler = (kod) => tumu.filter((i) => i.uygun_mu && i.durum === 'yeni' && kimdenBul(i) === kod);
  const enIyi = (kod) => oneriler(kod).filter((i) => !i.bakilma).sort((a, b) => (b.puan ?? -1) - (a.puan ?? -1)).slice(0, 3);
  const bakilmamis = (kod) => oneriler(kod).filter((i) => !i.bakilma).length;

  ekran.innerHTML = `
    ${yeniSayisi ? `
      <a class="yeni-kart" href="#/ilanlar/yeniGelen">
        <b>${yeniSayisi}</b>
        <span><strong>yeni ilan</strong> son bakışınızdan beri</span>
        <span class="ok">›</span>
      </a>` : `
      <div class="yeni-kart sakin"><span>Son bakışınızdan beri yeni ilan yok. Program saatte bir kontrol ediyor.</span></div>`}

    <h2 class="bolum-basligi">Listemiz</h2>
    <div class="kutular dortlu">
      ${['begenilen', 'aranacak', 'gezilecek', 'gezildi'].map((k) => `
        <a class="kutu" href="#/ilanlar/${k}"><b>${sayi(k)}</b><span>${esc(SEKMELER.find((t) => t.kod === k).ad)}</span></a>`).join('')}
    </div>

    ${[['sahibi', 'Ev sahibinden önerilenler', 'Komisyon yok'], ['emlak', 'Emlakçıdan önerilenler', 'Komisyonlu']].map(([kod, baslik, alt]) => `
      <a class="oneri-kutu ${kod}" href="#/ilanlar/bakilmamis/${kod}">
        <span class="oneri-bas"><b>${esc(baslik)}</b><small>${esc(alt)}</small></span>
        <span class="oneri-sayi"><b>${oneriler(kod).length}</b> uygun · ${bakilmamis(kod)} bakılmamış</span>
        <span class="ok">›</span>
      </a>
      <div class="mini-liste">${enIyi(kod).map(miniKart).join('') || '<p class="bos">Bakılmamış uygun ilan yok.</p>'}</div>`).join('')}

    <a class="ana-alt" href="#/ilanlar/takilan">${sayi('takilan')} ilan kurallara takıldı ›</a>
    <p class="dipnot">${esc(sonKontrol ? `Son kontrol ${gorece(sonKontrol)}` : sonEklenme ? `Son ilan ${gorece(sonEklenme)} eklendi` : 'Henüz ilan yok')}</p>`;
}

function gorece(iso) {
  const dk = Math.round((Date.now() - new Date(iso)) / 60000);
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dakika önce`;
  if (dk < 24 * 60) return `${Math.round(dk / 60)} saat önce`;
  return zaman(iso);
}

// ---------- bildirimler ----------

async function sonKontrolZamani() {
  try {
    const [son] = await kontrolleriGetir();
    return son?.zaman ?? null;
  } catch { return null; }
}

const gunAnahtari = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date(d));
function gunAdi(anahtar) {
  const bugun = gunAnahtari(new Date());
  const dun = gunAnahtari(Date.now() - 864e5);
  if (anahtar === bugun) return 'Bugün';
  if (anahtar === dun) return 'Dün';
  return new Date(`${anahtar}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
}

// E-posta bildirimlerinden gelen ilanlar bu günden itibaren gün gün toplanır (K-034).
const GELENLER_BASLANGIC = '2026-12-20';
const tarihEtiketi = (anahtar) => {
  const ad = gunAdi(anahtar);
  const tarih = new Date(`${anahtar}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  return ad === 'Bugün' || ad === 'Dün' ? `${ad} · ${tarih}` : ad;
};

async function bildirimlerEkrani() {
  const [ozetler, kontroller, tumIlanlar] = await Promise.all([ozetleriGetir(), kontrolleriGetir(), kiraliklariGetir()]);

  // 1) Gün gün gelen ilanlar
  const gelenGunler = new Map();
  for (const i of tumIlanlar) {
    if (!i.eklenme) continue;
    const gun = gunAnahtari(i.eklenme);
    if (gun < GELENLER_BASLANGIC) continue;
    if (!gelenGunler.has(gun)) gelenGunler.set(gun, []);
    gelenGunler.get(gun).push(i);
  }
  const gelenSirali = [...gelenGunler.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const gunBolumu = ([gun, liste]) => {
    const uygun = liste.filter((i) => i.uygun_mu).sort((x, y) => (y.puan ?? -1) - (x.puan ?? -1));
    const takilan = liste.filter((i) => !i.uygun_mu);
    return `
      <section class="gun gelen-gun">
        <h2 class="gun-basligi">${esc(tarihEtiketi(gun))}<small>${liste.length} ilan · ${uygun.length} uygun</small></h2>
        <div class="liste">${uygun.map(kart).join('') || '<p class="bos">Bu gün kriterlere uyan ilan gelmedi.</p>'}</div>
        ${takilan.length ? `
          <details class="takilanlar">
            <summary>Kurallara takılan ${takilan.length} ilan</summary>
            <div class="liste">${takilan.map(kart).join('')}</div>
          </details>` : ''}
      </section>`;
  };

  // 2) Kontrol geçmişi (özetler ve 3 saatlik kontroller)
  const gunler = new Map();
  const ekleGun = (k) => { if (!gunler.has(k)) gunler.set(k, { ozet: null, kontroller: [] }); return gunler.get(k); };
  for (const o of ozetler) ekleGun(o.tarih).ozet = o;
  for (const k of kontroller) ekleGun(gunAnahtari(k.zaman)).kontroller.push(k);
  const sirali = [...gunler.entries()].sort((a, b) => b[0].localeCompare(a[0]));

  const kontrolSatiri = (k) => {
    const saat = new Date(k.zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    const metin = k.yeni_ilan
      ? `<b>${k.yeni_ilan} yeni ilan</b> eklendi${k.yeni_ilan !== k.uygun_yeni_ilan ? ` (${k.uygun_yeni_ilan} uygun)` : ''}`
      : 'Yeni ilan yok';
    return `<li class="kontrol ${k.yeni_ilan ? 'dolu' : ''}"><time>${saat}</time><span>${metin}${k.ozet_gonderildi ? ' · özet e-postası gönderildi' : ''}</span></li>`;
  };

  ekran.innerHTML = `
    <p class="sayfa-aciklama">E-posta bildirimlerinden gelen ilanlar gün gün burada. Hepsi İlanlar sekmesinde de var.</p>
    ${gelenSirali.map(gunBolumu).join('') || '<p class="bos">Henüz bildirimden ilan gelmedi.</p>'}
    <details class="gecmis">
      <summary>Kontrol geçmişi</summary>
      <p class="sayfa-aciklama">Program emlak bildirimlerini saatte bir kontrol eder ve yeni ilanları buraya ekler. Özet e-postası kapalı.</p>
      ${sirali.map(([gun, g]) => `
        <section class="gun">
          <h3 class="bolum-basligi">${esc(gunAdi(gun))}</h3>
          ${g.ozet ? `
            <details class="ozet-kart">
              <summary>
                <span class="ozet-simge">✉</span>
                <span><b>Sabah özeti</b><small>${g.ozet.yeni_ilan_sayisi} ilan · ${g.ozet.uygun_ilan_sayisi} uygun</small></span>
                <span class="ok">›</span>
              </summary>
              <pre>${esc(g.ozet.ozet_metni ?? '')}</pre>
            </details>` : ''}
          ${g.kontroller.length ? `<ul class="kontroller">${g.kontroller.map(kontrolSatiri).join('')}</ul>` : ''}
        </section>`).join('') || '<p class="bos">Henüz kayıt yok.</p>'}
    </details>`;
}

// ---------- ayarlar ----------

let aktifKriterler = KRITERLER;
let ayarKaydi = null; // { guncelleyen, guncellenme } ya da null
let kriterlerYuklendi = false;
async function kriterleriYukle() {
  kriterlerYuklendi = true;
  try {
    ayarKaydi = await ayarlariGetir();
    aktifKriterler = kriterleriBirlestir(ayarKaydi?.kriterler);
  } catch { /* varsayılanlarla devam */ }
}

const ONEM_ADLARI = {
  m9: "M9'a yakınlık (Deniz'in işi)", isyeri: "Esenyurt'taki işe yakınlık", butce: 'Ucuzluk',
  buyukluk: 'Genişlik (m², oda)', binaYasi: 'Yeni bina', kombi: 'Doğalgaz kombi', yerdenIsitma: 'Yerden ısıtma',
  siteIci: 'Site içi', balkon: 'Balkon', araKat: 'Ara kat (en üst değil)', otopark: 'Otopark', asansor: 'Asansör',
  yesil: 'Yeşil alana yakın', market: 'Markete yakın', atakentNokta: "Atakent'te sevdiğiniz bölge", banyoMutfak: 'Banyo/mutfak yapılı',
};
const ONEM_SEVIYELERI = [[0, 'Yok'], [1, 'Az'], [2, 'Önemli'], [3, 'Çok']];
const ELEME_ADLARI = {
  anadolu: ['Anadolu yakasını ele', 'Avrupa yakasında arıyorsunuz.'],
  donusum: ['Kentsel dönüşüm alanlarını ele', 'Riskli alan / rezerv yapı alanı ilan edilmiş mahalleler ve ilanında dönüşüm yazanlar. Dönüşümle yeni yapılmış binalar elenmez.'],
  bakimsiz: ['Bakımsız banyo/mutfak yazanları ele', 'İlanda "tadilat gerekir", "bakımsız", "alaturka" gibi ifadeler geçerse.'],
  studyo: ['Stüdyo (1+0) daireleri ele', ''],
};

const buyukHarf = (s) => String(s ?? '').split(' ').map((w) => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1)).join(' ');

function ayarFormu(K) {
  const sayiAlani = (ad, deger, baslik, aciklama, adim = 1) => `
    <label class="ayar-satir"><span>${esc(baslik)}${aciklama ? `<small>${esc(aciklama)}</small>` : ''}</span>
      <input type="number" name="${ad}" value="${esc(deger)}" step="${adim}" inputmode="numeric" required></label>`;
  return `
    <section class="ayar-bolum">
      <h2>Bütçe <small>aylık kira + aidat</small></h2>
      ${sayiAlani('butce.normal', K.butce.normal, 'Normal üst sınır', 'Bunun altındakiler normal puanlanır.', 1000)}
      ${sayiAlani('butce.esnek', K.butce.esnek, 'Kesin üst sınır', 'Bunun üstü elenir.', 1000)}
      ${sayiAlani('butce.esnekIcinEnAzPuan', K.butce.esnekIcinEnAzPuan, 'İki sınır arası için en az puan', 'Arada kalan ev ancak bu puanın üstündeyse gösterilir.')}
    </section>
    <section class="ayar-bolum">
      <h2>Ev</h2>
      ${sayiAlani('enAzM2', K.enAzM2, 'En az m²', 'Net varsa net, yoksa brüt.')}
      ${sayiAlani('enEskiYapimYili', K.enEskiYapimYili, 'En eski yapım yılı', 'Daha eski binalar elenir (Atakent hariç).')}
      ${sayiAlani('asansorGerekenKat', K.asansorGerekenKat, 'Kaçıncı kattan itibaren asansör şart', '')}
    </section>
    <section class="ayar-bolum">
      <h2>Eleme kuralları</h2>
      ${Object.entries(ELEME_ADLARI).map(([k, [baslik, aciklama]]) => `
        <label class="ayar-satir anahtar-satir"><span>${esc(baslik)}${aciklama ? `<small>${esc(aciklama)}</small>` : ''}</span>
          <input type="checkbox" class="anahtar" name="elemeler.${k}" ${K.elemeler[k] ? 'checked' : ''}></label>`).join('')}
      <details class="liste-ac"><summary>Kentsel dönüşüm mahalle listesi (${Object.keys(DONUSUM_MAHALLELERI).length})</summary>
        <ul>${Object.entries(DONUSUM_MAHALLELERI).map(([k, v]) => `<li><b>${esc(k.split('|')[1])}</b> (${esc(k.split('|')[0])}): ${esc(v)}</li>`).join('')}</ul>
      </details>
    </section>
    <section class="ayar-bolum">
      <h2>İstemediğimiz mahalleler <small>hiç önerilmez</small></h2>
      ${[...new Set([...(K.istenmeyenMahalleler ?? []), ...KRITERLER.istenmeyenMahalleler, ...Object.keys(MAHALLE_KONUMLARI)])].map((k) => `
        <label class="ayar-satir anahtar-satir"><span>${esc(buyukHarf(k.split('|')[1]))}<small>${esc(buyukHarf(k.split('|')[0]))}</small></span>
          <input type="checkbox" class="anahtar" name="istenmeyen" value="${esc(k)}" ${(K.istenmeyenMahalleler ?? []).includes(k) ? 'checked' : ''}></label>`).join('')}
      <p class="ozellik">Sitelerdeki kayıtlı aramalar ilçe bazında; bu mahallelerin ilanları e-postayla gelmeye devam eder, uygulama onları eler.</p>
    </section>
    <section class="ayar-bolum">
      <h2>Neye ne kadar önem veriyoruz <small>puanı etkiler</small></h2>
      ${Object.entries(ONEM_ADLARI).map(([k, ad]) => `
        <div class="ayar-satir onem-satir"><span>${esc(ad)}</span>
          <div class="segment" role="radiogroup" aria-label="${esc(ad)}">
            ${ONEM_SEVIYELERI.map(([v, yazi]) => `<label><input type="radio" name="agirliklar.${k}" value="${v}" ${K.agirliklar[k] === v ? 'checked' : ''}><span>${yazi}</span></label>`).join('')}
          </div></div>`).join('')}
    </section>`;
}

function formdanKriterler(form) {
  const v = Object.fromEntries(new FormData(form));
  const ham = { butce: {}, elemeler: {}, agirliklar: {} };
  for (const [ad, deger] of Object.entries(v)) {
    const [a, b] = ad.split('.');
    if (a === 'elemeler' || a === 'istenmeyen') continue;
    if (b) ham[a][b] = Number(deger); else ham[a] = Number(deger);
  }
  for (const k of Object.keys(ELEME_ADLARI)) ham.elemeler[k] = form.querySelector(`[name="elemeler.${k}"]`).checked;
  ham.istenmeyenMahalleler = [...form.querySelectorAll('[name="istenmeyen"]:checked')].map((x) => x.value);
  return kriterleriBirlestir(ham);
}

function genisliyorMu(eski, yeni) {
  return yeni.butce.esnek > eski.butce.esnek || yeni.butce.normal > eski.butce.normal || yeni.enAzM2 < eski.enAzM2
    || yeni.enEskiYapimYili < eski.enEskiYapimYili || (eski.elemeler.anadolu && !yeni.elemeler.anadolu)
    || (eski.elemeler.studyo && !yeni.elemeler.studyo)
    || (eski.istenmeyenMahalleler ?? []).some((m) => !(yeni.istenmeyenMahalleler ?? []).includes(m));
}

async function ayarlarEkrani(formK = null) {
  await kriterleriYukle();
  const K = formK ?? aktifKriterler;
  const kim = localStorage.getItem('kiralik-ev-kim') || 'Ben';
  ekran.innerHTML = `
    <p class="sayfa-aciklama">Ev kriterleriniz. Değiştirince bugüne kadarki bütün ilanlar yeniden puanlanır; yeni gelenler de bu ayarlarla değerlendirilir. Ayarlar ikiniz için ortaktır.</p>
    <p class="son-degisiklik">${ayarKaydi ? `Son değişiklik: <b>${esc(kisiAdi(ayarKaydi.guncelleyen) ?? '?')}</b>, ${esc(zaman(ayarKaydi.guncellenme))}` : 'Şu an ilk belirlediğimiz kriterler kullanılıyor.'}</p>
    <form id="ayar-formu" novalidate>${ayarFormu(K)}</form>
    <div class="ayar-alt" id="ayar-alt">
      <button class="buton" type="button" id="onizle">Değişikliklerin etkisini gör</button>
    </div>
    <button class="buton ikincil varsayilan" type="button" id="varsayilan">İlk kriterlere dön</button>
    <section class="ayar-bolum">
      <h2>Konum düğmesi</h2>
      <p class="ozellik">sahibinden, Hepsiemlak ya da Emlakjet'te bir ilan sayfası açıkken bu yer imine dokunun (kiralık ve satılık): evin haritadaki tam yeri bu uygulamaya kaydedilir. Sayfayı siz açarsınız; düğme yalnızca ekrandaki haritanın noktasını alır.</p>
      <p class="ozellik"><b>Bilgisayarda:</b> Aşağıdaki pembe düğmeyi tutup Chrome'un yer imleri çubuğuna sürükleyin.</p>
      <p><a class="buton" href="${esc(YER_IMI)}" onclick="event.preventDefault(); alert('Bu düğmeyi yer imleri çubuğuna sürükleyin. sahibinden, Hepsiemlak ve Emlakjet ilan sayfalarında çalışır.')">📍 Haus-Raving'e konum gönder</a></p>
      <p class="ozellik"><b>iPhone'da kurulum (bir kez):</b> 1) Bu sayfayı yer imlerine ekleyin (Paylaş → Yer İmi Ekle). 2) Aşağıdaki düğmeyle kodu kopyalayın. 3) Yer İmleri'nde eklediğiniz yer imini Düzenle'ye basın; adını "Konum gönder" yapın, adres kısmını silip kodu yapıştırın. <i>Kod 27 Aralık'ta güncellendi (artık üç sitede çalışıyor); eski yer imini bu şekilde yeniden düzenleyin.</i></p>
      <p class="ozellik"><b>iPhone'da kullanım:</b> İlanı buradaki "İlanı Safari'de aç" düğmesiyle açın → Safari'nin alt çubuğundaki <b>kitap simgesine</b> (Yer İmleri) dokunun → <b>Konum gönder</b>. Adres çubuğuna yazıp öneriden açmayın; iPhone orada kodu çalıştırmaz ("Cannot Run Script").</p>
      <button class="buton ikincil" type="button" id="yer-imi-kopyala">Kodu kopyala</button>
      <p class="ozellik" id="yer-imi-mesaj"></p>
    </section>
    <section class="ayar-bolum hesap">
      <h2>Hesap</h2>
      <p class="ozellik">${esc(kullaniciEposta() ?? '')} ile girildi</p>
      <button class="buton ikincil" type="button" id="cikis">Çıkış yap</button>
    </section>`;

  const form = ekran.querySelector('#ayar-formu');
  const alt = ekran.querySelector('#ayar-alt');
  ekran.querySelector('#cikis').addEventListener('click', () => { cikisYap(); yenile(); location.hash = '#/'; yonlendir(); });
  ekran.querySelector('#yer-imi-kopyala').addEventListener('click', async () => {
    const mesaj = ekran.querySelector('#yer-imi-mesaj');
    try { await navigator.clipboard.writeText(YER_IMI); mesaj.textContent = 'Kopyalandı. Şimdi yer iminin adresine yapıştırın.'; }
    catch { mesaj.textContent = 'Kopyalanamadı; bu düğmeyi bir kez daha deneyin.'; }
  });
  ekran.querySelector('#varsayilan').addEventListener('click', () => { ayarlarEkrani(structuredClone(KRITERLER)); window.scrollTo(0, 0); });
  form.addEventListener('input', () => {
    alt.innerHTML = '<button class="buton" type="button" id="onizle">Değişikliklerin etkisini gör</button>';
    alt.querySelector('#onizle').addEventListener('click', onizle);
  });
  ekran.querySelector('#onizle').addEventListener('click', onizle);

  async function onizle() {
    const yeniK = formdanKriterler(form);
    if (yeniK.butce.esnek < yeniK.butce.normal) {
      alt.innerHTML = '<p class="uyari-kutu">Kesin üst sınır, normal üst sınırdan küçük olamaz.</p><button class="buton" type="button" id="onizle">Yeniden dene</button>';
      alt.querySelector('#onizle').addEventListener('click', onizle);
      return;
    }
    const tumu = await kiraliklariGetir({ hepsi: true }); // gizli mahalleler de puanlanır; ayar açılırsa geri gelsinler
    const yil = new Date().getFullYear();
    const degisenler = tumu.map((i) => yenidenPuanla(i, yil, yeniK)).filter(Boolean);
    const eski = new Map(tumu.map((i) => [i.id, i]));
    const elenecek = degisenler.filter((y) => eski.get(y.id).uygun_mu && !y.uygun_mu).length;
    const gelecek = degisenler.filter((y) => !eski.get(y.id).uygun_mu && y.uygun_mu).length;
    const puani = degisenler.filter((y) => eski.get(y.id).uygun_mu && y.uygun_mu).length;
    const ayni = JSON.stringify(ayarlanabilirKisim(yeniK)) === JSON.stringify(ayarlanabilirKisim(aktifKriterler));
    alt.innerHTML = `
      <div class="onizleme">
        ${ayni ? '<p>Ayarlar şu anki halinden farklı değil.</p>' : `
        <p><b>Bu ayarlarla:</b></p>
        <ul>
          <li><b>${elenecek}</b> ilan elenecek</li>
          <li><b>${gelecek}</b> ilan listeye geri gelecek</li>
          <li><b>${puani}</b> ilanın puanı değişecek</li>
        </ul>
        ${genisliyorMu(aktifKriterler, yeniK) ? '<p class="uyari-kutu">Kriterleri genişletiyorsunuz. Sitelerdeki kayıtlı aramalar dar kalırsa bu yeni ilanlar e-postayla hiç gelmez; kayıtlı aramayı da güncellemeyi unutmayın.</p>' : ''}
        <label class="ayar-satir"><span>Değiştiren</span>
          <select id="degistiren"><option value="Ben" ${kim === 'Ben' ? 'selected' : ''}>Fatih</option><option ${kim === 'Deniz' ? 'selected' : ''}>Deniz</option></select></label>
        <button class="buton" type="button" id="kaydet">Kaydet ve uygula</button>`}
        <button class="bagla vazgec" type="button" id="vazgec">Vazgeç</button>
        <p class="ozellik" id="kayit-durumu"></p>
      </div>`;
    alt.querySelector('#vazgec').addEventListener('click', () => { ayarlarEkrani(); window.scrollTo(0, 0); });
    alt.querySelector('#kaydet')?.addEventListener('click', async (e) => {
      e.currentTarget.disabled = true;
      const durum = alt.querySelector('#kayit-durumu');
      const kimSecti = alt.querySelector('#degistiren').value;
      localStorage.setItem('kiralik-ev-kim', kimSecti);
      durum.textContent = 'Ayarlar kaydediliyor…';
      await ayarlariKaydet(ayarlanabilirKisim(yeniK), kimSecti);
      await puanlariYaz(degisenler, (n, t) => { durum.textContent = `İlanlar yeniden puanlanıyor… ${n} / ${t}`; });
      yenile();
      await ayarlarEkrani();
      window.scrollTo(0, 0);
      ekran.querySelector('.son-degisiklik').insertAdjacentHTML('afterend', `<p class="basari-kutu">Kaydedildi. ${degisenler.length} ilan yeniden puanlandı.</p>`);
    });
  }
}

// ---------- harita ----------

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet';
let leafletYukleniyor = null;
function leafletYukle() {
  leafletYukleniyor ??= new Promise((tamam, hata) => {
    const css = Object.assign(document.createElement('link'), {
      rel: 'stylesheet', href: `${LEAFLET}.css`, crossOrigin: '',
      integrity: 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=',
    });
    const js = Object.assign(document.createElement('script'), {
      src: `${LEAFLET}.js`, crossOrigin: '',
      integrity: 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=',
      onload: () => tamam(window.L), onerror: () => { leafletYukleniyor = null; hata(new Error('Harita yüklenemedi; internet bağlantısını kontrol edin.')); },
    });
    document.head.append(css, js);
  });
  return leafletYukleniyor;
}

const mahalleKodu = (ilan) => `${String(ilan.ilce ?? '').toLocaleLowerCase('tr').trim()}|${mahalleAnahtari(ilan.mahalle)}`;

// Konum anahtarı: aynı adlı mahalleler karışmasın diye İstanbul dışında şehir de girer.
const konumKodu = (ilan) => (ilan.il && ilan.il !== 'İstanbul' ? `${ilan.il}|` : '') + mahalleKodu({ ilce: ilan.ilce, mahalle: ilan.mahalle ?? '' });
const kayitliMahalleKonumu = (kod) => MAHALLE_KONUMLARI[kod] ?? JSON.parse(localStorage.getItem(`kiralik-ev-konum:${kod}`) ?? 'null');

// Listede olmayan mahalleyi OpenStreetMap'e bir kez sorar, cevabı telefonda saklar.
async function mahalleKonumu(kod, ornek) {
  if (MAHALLE_KONUMLARI[kod]) return MAHALLE_KONUMLARI[kod];
  const anahtar = `kiralik-ev-konum:${kod}`;
  const kayitli = localStorage.getItem(anahtar);
  if (kayitli) return JSON.parse(kayitli);
  try {
    const q = [ornek.mahalle, ornek.ilce, ornek.il ?? (ornek.tur === 'satilik' ? null : 'İstanbul')].filter(Boolean).join(', ');
    const yanit = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q, format: 'jsonv2', limit: '1', countrycodes: 'tr' })}`);
    const [bulunan] = await yanit.json();
    const konum = bulunan ? [Number(bulunan.lat), Number(bulunan.lon)] : null;
    if (konum) localStorage.setItem(anahtar, JSON.stringify(konum));
    return konum;
  } catch {
    return null;
  }
}

// Alttan açılan panel: tutamaktan yukarı/aşağı çekilir; bırakınca en yakın boya oturur.
function tutamakKur(panel, durumYap) {
  const tutamak = panel.querySelector('#tutamak');
  let basY = null; let basH = 0;
  tutamak.addEventListener('pointerdown', (e) => {
    basY = e.clientY; basH = panel.getBoundingClientRect().height;
    tutamak.setPointerCapture(e.pointerId);
    panel.classList.add('surukleniyor');
  });
  tutamak.addEventListener('pointermove', (e) => {
    if (basY == null) return;
    panel.style.height = `${Math.max(48, basH + basY - e.clientY)}px`;
  });
  const birak = (e) => {
    if (basY == null) return;
    const fark = basY - e.clientY;
    panel.classList.remove('surukleniyor');
    basY = null;
    const sira = ['kucuk', 'yarim', 'tam'];
    let i = sira.indexOf(panel.dataset.durum);
    if (i < 0) i = 1;
    if (Math.abs(fark) < 8) i = i === 0 ? 1 : i; // dokunma: küçükse aç
    else if (fark > 0) i = Math.min(2, i + (fark > 220 ? 2 : 1));
    else i = Math.max(0, i - (fark < -220 ? 2 : 1));
    durumYap(sira[i]);
  };
  tutamak.addEventListener('pointerup', birak);
  tutamak.addEventListener('pointercancel', birak);
}

async function haritaEkrani(satilik = false) {
  const gorunum = satilik ? satilikHarita : ayar;
  const tumu = satilik ? satilikSuz(await satiliklariGetir()) : await kiraliklariGetir();
  let yersiz = 0;
  const gruplar = new Map();
  for (const i of tumu) {
    // Mahallesi yazmayan ilan: kendi noktası varsa yine görünür; satılıkta ilçenin ortasında toplanır.
    const yeriVar = Boolean(i.mahalle || (satilik && i.ilce));
    if (!yeriVar && !ilanNoktasi(i)) { if (i.uygun_mu && i.durum !== 'elendi') yersiz++; continue; }
    const kod = yeriVar ? konumKodu(i) : '';
    if (!gruplar.has(kod)) gruplar.set(kod, { kod, ornek: i, ad: i.mahalle ?? i.ilce ?? 'Mahallesi yazmayan', ilce: i.mahalle ? [i.ilce, satilik ? i.il : null].filter(Boolean).join(', ') : i.il ?? '', aktif: [], takilan: [], elenen: [] });
    const g = gruplar.get(kod);
    if (i.durum === 'elendi') g.elenen.push(i);
    else if (i.uygun_mu) g.aktif.push(i);
    else g.takilan.push(i);
  }
  for (const g of gruplar.values()) g.aktif.sort((a, b) => (b.puan ?? -1) - (a.puan ?? -1));

  ekran.innerHTML = `
    <div class="harita-sayfa">
      <div id="harita"></div>
      <div class="harita-ust">
        ${satilik ? '<a class="ipucu listeye" href="#/satilik">☰ Liste</a>' : ''}
        <span class="ipucu" id="lejant-notu"></span>
        <button class="yuvarlak-dugme" type="button" id="lejant-ac" aria-label="Renklerin anlamı">?</button>
      </div>
      <div class="harita-lejant" id="lejant" hidden>
        <span><i class="nokta iyi"></i>Puan 70 ve üstü</span>
        <span><i class="nokta orta"></i>Puan 70'in altı</span>
        <span><i class="nokta elendi"></i>Mahalledeki ilanların hepsi elendi</span>
        <span><i class="igne-ornek"></i>İlandaki gerçek yeri alınmış ev</span>
        ${satilik ? '' : '<span><i class="cizgi-m9"></i>M9 metro hattı</span>'}
        ${yersiz ? `<p><b>${yersiz} uygun ilanın</b> yeri bilinmiyor (e-postada mahalle yazmıyor); haritada yok, listede var.</p>` : ''}
        <p>Yaklaşınca mahalleler ilan ilan noktalara ayrılır. Noktalar mahallenin içine dizilir; gerçek adres değildir.</p>
      </div>
      <section class="alt-panel" id="alt-panel" data-durum="kapali" aria-live="polite">
        <div class="tutamak" id="tutamak"><span></span></div>
        <div class="alt-panel-ic" id="mahalle-paneli"></div>
      </section>
    </div>`;
  ekran.querySelector('#lejant-ac').addEventListener('click', () => { const l = ekran.querySelector('#lejant'); l.hidden = !l.hidden; });
  const altPanel = ekran.querySelector('#alt-panel');
  const panelDurumu = (d) => { altPanel.dataset.durum = d; altPanel.style.height = ''; };
  tutamakKur(altPanel, panelDurumu);

  const L = await leafletYukle();
  if (!document.getElementById('harita')) return; // kullanıcı bu arada başka ekrana geçti
  const harita = L.map('harita', { zoomControl: false, zoomSnap: 0.25 });
  L.control.zoom({ position: 'topright' }).addTo(harita);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, className: 'harita-zemin',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(harita);

  // M9 hattı ve durakları (yalnızca kiralıkta)
  const hat = M9_KONUMLARI.map(([, en, boy]) => [en, boy]);
  if (!satilik) {
  L.polyline(hat, { color: '#6b5d00', weight: 7, opacity: 0.35 }).addTo(harita);
  L.polyline(hat, { color: '#f0d000', weight: 4 }).addTo(harita);
  for (const [ad, en, boy] of M9_KONUMLARI) {
    L.circleMarker([en, boy], { radius: 4, color: '#6b5d00', weight: 2, fillColor: '#fff', fillOpacity: 1 })
      .bindTooltip(`M9 · ${ad}`, { direction: 'top' }).addTo(harita);
  }
  L.marker(VIZYON_PARK, {
    icon: L.divIcon({ className: '', html: '<div class="is-isareti">Deniz\'in işi</div>', iconSize: null }),
    keyboard: false,
  }).addTo(harita);

  }

  const sinirlar = L.latLngBounds(satilik ? [] : hat);
  const mahalleKatmani = L.layerGroup().addTo(harita);
  const noktaKatmani = L.layerGroup().addTo(harita);
  const gercekKatmani = L.layerGroup().addTo(harita);
  const siteKatmani = L.layerGroup(); // site adından konumlananlar: yalnızca yakınlaşınca
  const isaretler = new Map();
  function grupEkle(g) {
    if (!g.konum) return;
    sinirlar.extend(g.konum);
    const enIyi = g.aktif[0]?.puan;
    g.sinif = !g.aktif.length ? 'elendi' : enIyi >= 70 ? 'iyi' : 'orta';
    const yazi = g.aktif.length ? g.aktif.length : '×';
    const isaret = L.marker(g.konum, {
      icon: L.divIcon({
        className: '', iconSize: null,
        html: `<button class="mahalle-isareti ${g.sinif}" type="button"><b>${esc(yazi)}</b><span>${esc(g.ad)}</span></button>`,
      }),
      riseOnHover: true, zIndexOffset: g.aktif.length ? 1000 + g.aktif.length : 0,
    });
    isaret.on('click', () => mahalleSec(g.kod));
    isaretler.set(g.kod, isaret);
  }
  for (const g of gruplar.values()) { g.konum = g.kod ? kayitliMahalleKonumu(g.kod) : null; grupEkle(g); }

  // Gerçek konumu işaretlenmiş ilanlar her zaman kendi yerinde görünür.
  const puanSinifi = (i) => (i.puan >= 70 ? 'iyi' : 'orta');
  const siteSayaci = new Map();
  for (const g of gruplar.values()) {
    for (const i of g.aktif.filter((x) => ilanNoktasi(x))) {
      const nokta = ilanNoktasi(i);
      let yer = nokta.konum;
      if (nokta.tur === 'site') {
        // Aynı sitedeki ilanlar üst üste binmesin: sitenin çevresine küçük bir ayçiçeği (~15 m aralık).
        const n = siteSayaci.get(nokta.ad) ?? 0;
        siteSayaci.set(nokta.ad, n + 1);
        const r = 0.00013 * Math.sqrt(n);
        yer = [yer[0] + r * Math.sin(n * 2.39996), yer[1] + (r * Math.cos(n * 2.39996)) / 0.75];
      }
      L.marker(yer, {
        icon: L.divIcon({ className: '', iconSize: null, html: `<button class="gercek-isaret ${puanSinifi(i)} ${nokta.tur}" type="button"><b><i>${esc(i.puan ?? '?')}</i></b></button>` }),
        zIndexOffset: 3000,
      }).on('click', () => ilanSec(i, true)).addTo(nokta.tur === 'site' ? siteKatmani : gercekKatmani);
      if (nokta.tur === 'tam') sinirlar.extend(yer);
    }
  }

  // Yaklaşınca: mahalle yuvarlağı, ilan başına bir noktaya ayrılır. Noktalar mahallenin
  // ortasında ayçiçeği düzeninde dizilir — gerçek adres değildir.
  const YAKIN = 15;
  const lejantNotu = document.getElementById('lejant-notu');
  function ciz() {
    const yakin = harita.getZoom() >= YAKIN;
    if (yakin) siteKatmani.addTo(harita); else siteKatmani.remove();
    mahalleKatmani.clearLayers();
    noktaKatmani.clearLayers();
    lejantNotu.textContent = yakin ? 'Noktalar yaklaşık konum' : 'Yaklaşınca ilanlar tek tek görünür';
    for (const g of gruplar.values()) {
      if (!g.konum) continue;
      const konumsuz = g.aktif.filter((x) => !ilanNoktasi(x));
      if (!yakin || !konumsuz.length) {
        if (!yakin || !g.aktif.length) mahalleKatmani.addLayer(isaretler.get(g.kod));
        continue;
      }
      const z = harita.getZoom();
      const merkez = harita.project(g.konum, z);
      konumsuz.forEach((i, n) => {
        const r = 14 * Math.sqrt(n + 0.6);
        const aci = n * 2.39996;
        const yer = harita.unproject(merkez.add([r * Math.cos(aci), r * Math.sin(aci)]), z);
        L.marker(yer, {
          icon: L.divIcon({ className: '', iconSize: null, html: `<button class="ilan-noktasi ${puanSinifi(i)}${gorunum.ilan === i.id ? ' secili' : ''}" type="button">${esc(i.puan ?? '?')}</button>` }),
          zIndexOffset: 2000 - n,
        }).on('click', () => ilanSec(i, false)).addTo(noktaKatmani);
      });
    }
    isaretler.forEach((m, k) => m.getElement()?.querySelector('.mahalle-isareti')?.classList.toggle('secili', k === gorunum.mahalle));
  }
  harita.on('zoomend', ciz);
  harita.on('click', () => { if (altPanel.dataset.durum !== 'kapali') panelDurumu('kucuk'); });

  if (gorunum.haritaGorunumu) harita.setView(gorunum.haritaGorunumu.merkez, gorunum.haritaGorunumu.zoom);
  else if (!sinirlar.isValid()) harita.setView([39.6, 33], 5.5);
  else harita.fitBounds(sinirlar, { maxZoom: 15, paddingTopLeft: satilik ? [45, 100] : [30, 30], paddingBottomRight: satilik ? [70, 50] : [30, 40] });
  let elle = Boolean(gorunum.haritaGorunumu);
  harita.on('dragstart', () => { elle = true; });
  harita.on('moveend', () => { gorunum.haritaGorunumu = { merkez: harita.getCenter(), zoom: harita.getZoom() }; });
  ciz();

  const panel = document.getElementById('mahalle-paneli');

  function ilanSec(ilan, gercek) {
    gorunum.ilan = ilan.id;
    const g = [...gruplar.values()].find((x) => x.aktif.some((i) => i.id === ilan.id));
    panel.innerHTML = `
      <div class="mahalle-baslik">
        <p class="ozet">${gercek ? (ilanNoktasi(ilan)?.tur === 'site' ? `${esc(ilanNoktasi(ilan).ad)} sitesi (başlıktan)` : 'İlanın gerçek yeri') : 'Yaklaşık konum — mahallenin içinde'} ·
          <button class="bagla" type="button" data-mahalle>${esc(g?.ad ?? '')}: tüm ilanlar</button></p>
      </div>
      <div class="liste">${kart(ilan)}</div>`;
    panel.querySelector('[data-mahalle]').addEventListener('click', () => { if (g) mahalleSec(g.kod); });
    panelDurumu('yarim');
    noktaKatmani.eachLayer((m) => m.getElement()?.querySelector('.ilan-noktasi')?.classList.remove('secili'));
    ciz();
  }

  function mahalleSec(kod) {
    gorunum.mahalle = kod;
    gorunum.ilan = null;
    const g = gruplar.get(kod);
    isaretler.forEach((m, k) => m.getElement()?.querySelector('.mahalle-isareti')?.classList.toggle('secili', k === kod));
    if (!g) { panel.innerHTML = ''; panelDurumu('kapali'); return; }
    const gosterilen = g.aktif.slice(0, 20);
    panel.innerHTML = `
      <div class="mahalle-baslik">
        <h2>${esc(g.ad)} <small>${esc(g.ilce)}</small></h2>
        <p class="ozet"><b>${g.aktif.length} uygun ilan</b>${g.takilan.length ? ` · ${g.takilan.length} kurallara takıldı` : ''}${g.elenen.length ? ` · ${g.elenen.length} elediniz` : ''}</p>
        ${!g.aktif.length && g.takilan[0] ? `<p class="neden-kutu">${esc((g.takilan[0].gerekceler?.[0] ?? '').replace(/^Elendi:\s*/, ''))}</p>` : ''}
        ${g.konum && g.aktif.length && harita.getZoom() < YAKIN ? '<button class="buton ikincil yaklas" type="button" data-yaklas>Haritada ilan ilan göster</button>' : ''}
      </div>
      <div class="liste">${gosterilen.map(kart).join('')}</div>
      ${g.aktif.length > gosterilen.length ? `<p class="dipnot">İlk ${gosterilen.length} ilan gösteriliyor (puana göre). Hepsi için İlanlar sekmesine bakın.</p>` : ''}`;
    panel.querySelector('[data-yaklas]')?.addEventListener('click', () => {
      harita.setView(g.konum, 16);
      panelDurumu('kucuk');
    });
    panelDurumu('yarim');
  }
  // İlk kez görülen mahalleler OpenStreetMap'ten arkada, saniyede bir sorulur; cevaplar telefonda saklanır.
  (async () => {
    for (const g of gruplar.values()) {
      if (g.konum || !g.kod) continue;
      g.konum = await mahalleKonumu(g.kod, g.ornek);
      if (!document.body.contains(harita.getContainer())) return;
      if (g.konum) {
        grupEkle(g);
        ciz();
        if (satilik && !elle && !gorunum.mahalle && !gorunum.ilan) harita.fitBounds(sinirlar, { maxZoom: 15, paddingTopLeft: [45, 100], paddingBottomRight: [70, 50] });
      }
      await new Promise((t) => setTimeout(t, 1100));
    }
  })();

  const oncekiIlan = gorunum.ilan && tumu.find((i) => i.id === gorunum.ilan);
  if (oncekiIlan) ilanSec(oncekiIlan, Boolean(ilanNoktasi(oncekiIlan)));
  else mahalleSec(gorunum.mahalle && gruplar.has(gorunum.mahalle) ? gorunum.mahalle : null);
}

function girisEkrani(mesaj = '') {
  ekran.innerHTML = `
    <section class="panel giris">
      <h2>Giriş</h2>
      <p class="ozellik">E-posta adresinizi yazın; size bir giriş e-postası gönderelim. Şifre yok.
        Yalnızca davet edilmiş adresler girebilir.</p>
      <form id="giris-formu">
        <input type="email" name="eposta" autocomplete="email" placeholder="ornek@gmail.com" required>
        <button class="buton" type="submit">Giriş e-postası gönder</button>
      </form>
      <form id="kod-formu" hidden>
        <p class="ozellik">E-postadaki <strong>kodu</strong> buraya yazın. (Bu cihazın tarayıcısındaysanız linke tıklamak da olur.)</p>
        <input name="kod" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" placeholder="Kod" required>
        <button class="buton" type="submit">Giriş yap</button>
      </form>
      <p class="ozellik" id="giris-durumu">${esc(mesaj)}</p>
    </section>`;
  const durum = ekran.querySelector('#giris-durumu');
  const kodFormu = ekran.querySelector('#kod-formu');
  let eposta = '';
  ekran.querySelector('#giris-formu').addEventListener('submit', async (e) => {
    e.preventDefault();
    eposta = String(new FormData(e.target).get('eposta')).trim();
    e.submitter.disabled = true;
    durum.textContent = 'Gönderiliyor…';
    try {
      await girisLinkiGonder(eposta);
      durum.textContent = 'Gönderildi. E-postanızı kontrol edin.';
      kodFormu.hidden = false;
      kodFormu.querySelector('input').focus();
    } catch (hata) {
      durum.textContent = /signup|not allowed|not found/i.test(hata.message)
        ? 'Bu adres davetli değil.'
        : `Gönderilemedi: ${hata.message}`;
    } finally {
      e.submitter.disabled = false;
    }
  });
  kodFormu.addEventListener('submit', async (e) => {
    e.preventDefault();
    const kod = String(new FormData(e.target).get('kod')).replace(/\D/g, '');
    e.submitter.disabled = true;
    durum.textContent = 'Kontrol ediliyor…';
    try {
      await kodlaGiris(eposta, kod);
      location.hash = '#/';
      yonlendir();
    } catch {
      durum.textContent = 'Kod yanlış ya da süresi dolmuş. Yeni e-posta isteyebilirsiniz.';
      e.submitter.disabled = false;
    }
  });
}

// ---------- yönlendirme ----------

// Yer imi düğmesi (K-031): kullanıcı ilan sayfasını kendisi açar, düğmeye dokununca
// sayfadaki harita noktası #/konum/<ilan>/<enlem>/<boylam> olarak buraya gelir.
const YER_IMI = yerImi(`${location.origin}${location.pathname}`);
const BEKLEYEN_KONUM = 'kiralik-ev-bekleyen-konum';

// iPhone'da sahibinden linki uygulamada açılır; orada yer imi çalışmaz. iOS 17+'da
// "x-safari-https://" ön eki linki doğrudan Safari'de açar (K-032).
const IPHONE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function safariLinki(link) {
  return IPHONE && /^https?:\/\//.test(link) ? `x-safari-${link}` : link;
}

function kisaMesaj(metin) {
  const m = document.createElement('div');
  m.className = 'kisa-mesaj';
  m.textContent = metin;
  document.body.append(m);
  setTimeout(() => m.remove(), 4000);
}

async function bekleyenKonumuKaydet() {
  const ham = localStorage.getItem(BEKLEYEN_KONUM);
  if (!ham) return false;
  localStorage.removeItem(BEKLEYEN_KONUM);
  const [id, enlemY, boylamY] = JSON.parse(ham);
  const enlem = Number(enlemY), boylam = Number(boylamY);
  if (!id || !turkiyedeMi([enlem, boylam])) { kisaMesaj('Gelen konum anlaşılamadı.'); return false; }
  const ilan = await konumKaydet(id, enlem, boylam);
  if (!ilan) { kisaMesaj('Bu ilan bizim listemizde yok, konum kaydedilmedi.'); location.hash = '#/'; return true; }
  ulasimOnbellek.clear();
  location.hash = `#/ilan/${encodeURIComponent(id)}`;
  kisaMesaj('📍 Konum kaydedildi');
  return true;
}

// ---------- Satılık (K-039) ----------
const SATILIK_AYAR = 'kiralik-ev-satilik';
const satilikAyar = { il: 'hepsi', kimden: 'hepsi', enFazla: SATILIK.enFazlaFiyat, kredi: false, sira: 'puan', liste: 'uygun',
  ...JSON.parse(localStorage.getItem(SATILIK_AYAR) ?? '{}') };
const SATILIK_LISTELER = [
  { kod: 'uygun', ad: 'Uygun', sec: (i) => i.uygun_mu && i.durum === 'yeni' },
  { kod: 'yeniGelen', ad: 'Yeni gelenler', sec: (i) => yeniMi(i) && i.durum === 'yeni' },
  { kod: 'bakilmamis', ad: 'Bakılmamış', sec: (i) => i.uygun_mu && i.durum === 'yeni' && !i.bakilma },
  { kod: 'begenilen', ad: 'Beğendiklerimiz', sec: (i) => begeniToplami(i) > 0 && i.durum !== 'elendi' },
  { kod: 'aranacak', ad: 'Aranacak', sec: (i) => i.durum === 'aranacak' },
  { kod: 'gezilecek', ad: 'Gezilecek', sec: (i) => i.durum === 'gezilecek' },
  { kod: 'gezildi', ad: 'Gezildi', sec: (i) => i.durum === 'gezildi' },
  { kod: 'takilan', ad: 'Kurallara takılan', sec: (i) => !i.uygun_mu && i.durum === 'yeni' },
  { kod: 'elendi', ad: 'Elediklerimiz', sec: (i) => i.durum === 'elendi' },
];
const SATILIK_SIRA = {
  puan: ['Puan', (a, b) => (b.puan ?? -1) - (a.puan ?? -1)],
  getiri: ['Kira getirisi', (a, b) => (b.getiri ?? -1) - (a.getiri ?? -1)],
  ucuz: ['En ucuz', (a, b) => (a.fiyat_tl ?? 1e12) - (b.fiyat_tl ?? 1e12)],
};

const satilikHarita = { mahalle: null, ilan: null, haritaGorunumu: null };
// Liste ve harita aynı süzgeci kullanır.
function satilikSuz(hepsi, haric) {
  const A = satilikAyar;
  const kosul = {
    il: (i) => A.il === 'hepsi' || i.il === A.il,
    kimden: (i) => A.kimden === 'hepsi' || kimdenBul(i) === A.kimden,
    fiyat: (i) => i.fiyat_tl == null || i.fiyat_tl <= A.enFazla || A.liste === 'takilan',
    kredi: (i) => !A.kredi || i.kredi === true,
  };
  return hepsi.filter((i) => Object.entries(kosul).every(([k, f]) => k === haric || f(i)));
}

async function satilikEkrani() {
  const hepsi = await satiliklariGetir();
  const A = satilikAyar;
  const suz = (haric) => satilikSuz(hepsi, haric);
  const liste = SATILIK_LISTELER.find((l) => l.kod === A.liste) ?? SATILIK_LISTELER[0];
  const secili = suz().filter(liste.sec).sort((SATILIK_SIRA[A.sira] ?? SATILIK_SIRA.puan)[1]);
  const dugme = (alan, kod, ad, sayi) => `<button type="button" data-ayar="${alan}" data-deger="${esc(kod)}" class="${String(A[alan]) === String(kod) ? 'secili' : ''}">${esc(ad)}${sayi != null ? ` <span>${sayi}</span>` : ''}</button>`;
  const say = (alan, f) => suz(alan).filter(liste.sec).filter(f).length;

  ekran.innerHTML = `
    <div class="kimden-secimi" role="group" aria-label="Kim satıyor">
      ${dugme('kimden', 'sahibi', 'Sahibinden', say('kimden', (i) => kimdenBul(i) === 'sahibi'))}
      ${dugme('kimden', 'emlak', 'Emlakçıdan', say('kimden', (i) => kimdenBul(i) === 'emlak'))}
      ${dugme('kimden', 'hepsi', 'Hepsi', say('kimden', () => true))}
    </div>
    <div class="esya-secimi iller" role="group" aria-label="Şehir">
      ${dugme('il', 'hepsi', 'Hepsi')}${ILLER.map((x) => dugme('il', x, x, say('il', (i) => i.il === x))).join('')}
    </div>
    <div class="satilik-suzgec">
      <label>En fazla <select data-sec="enFazla">${[1, 1.5, 2, 2.5, 3, 3.5, 4].map((m) => `<option value="${m * 1e6}" ${A.enFazla === m * 1e6 ? 'selected' : ''}>${String(m).replace('.', ',')} milyon TL</option>`).join('')}</select></label>
      <label>Sırala <select data-sec="sira">${Object.entries(SATILIK_SIRA).map(([k, [ad]]) => `<option value="${k}" ${A.sira === k ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
      <label class="tik"><input type="checkbox" data-sec="kredi" ${A.kredi ? 'checked' : ''}> Yalnız "krediye uygun" yazanlar</label>
    </div>
    <div class="filtreler" role="group" aria-label="Liste">
      ${SATILIK_LISTELER.map((l) => `<button class="cip ${l.kod === liste.kod ? 'secili' : ''}" type="button" data-ayar="liste" data-deger="${l.kod}">${esc(l.ad)}<span class="sayi">${suz().filter(l.sec).length}</span></button>`).join('')}
    </div>
    <div class="ozet-satiri">
      <p class="ozet"><b>${secili.length} ilan</b> · krediye uygun olmayan, dönüşüm ya da deprem riski yazan ilanlar elenir.</p>
      <button id="yenile" class="yenile" type="button">↻ Yenile</button>
    </div>
    <div class="liste">${secili.map(kart).join('') || `<p class="bos">${hepsi.length ? 'Bu seçimle ilan yok.' : 'Henüz satılık ilan yok. Sitelerde satılık arama kaydedilince ilanlar buraya kendiliğinden düşecek; beğendiğiniz ilanı aşağıdan da ekleyebilirsiniz.'}</p>`}</div>
    <details class="panel ilan-ekle" ${hepsi.length ? '' : 'open'}>
      <summary>Satılık ilan ekle</summary>
      <p class="ozellik">İlanı sitede açın, linkini ve sayfadaki yazıyı kopyalayıp yapıştırın. Fiyatı, konumu ve kredi bilgisini okuyup kirasını hesaplarım.</p>
      <input type="url" data-link placeholder="İlanın linki" aria-label="İlanın linki">
      <textarea data-metin rows="5" placeholder="İlan sayfasındaki yazı (fiyat, konum, bilgiler, açıklama)" aria-label="İlan sayfasındaki yazı"></textarea>
      <button class="buton" type="button" data-ekle>Ekle ve değerlendir</button>
      <p class="ozellik" data-mesaj></p>
    </details>`;

  const kaydet = (alan, deger) => {
    A[alan] = deger;
    localStorage.setItem(SATILIK_AYAR, JSON.stringify(A));
    satilikEkrani();
  };
  ekran.querySelectorAll('[data-ayar]').forEach((b) => b.addEventListener('click', () => kaydet(b.dataset.ayar, b.dataset.deger)));
  ekran.querySelectorAll('[data-sec]').forEach((s) => s.addEventListener('change', () => kaydet(s.dataset.sec,
    s.type === 'checkbox' ? s.checked : s.dataset.sec === 'enFazla' ? Number(s.value) : s.value)));
  ekran.querySelector('#yenile').addEventListener('click', () => { yenile(); satilikEkrani(); });
  ekran.querySelector('[data-ekle]').addEventListener('click', async (e) => {
    const mesaj = ekran.querySelector('[data-mesaj]');
    const metin = ekran.querySelector('[data-metin]').value.trim();
    const link = linkCoz(ekran.querySelector('[data-link]').value);
    if (!link) { mesaj.textContent = 'Link anlaşılamadı. sahibinden, Hepsiemlak ya da Emlakjet ilan linki yapıştırın.'; return; }
    if (metin.length < 20) { mesaj.textContent = 'İlan sayfasındaki yazıyı da yapıştırın; fiyat ve konum oradan okunuyor.'; return; }
    const { alanlar } = satilikMetinCoz(metin);
    if (!alanlar.fiyat_tl) { mesaj.textContent = 'Yazıda fiyat bulamadım. Fiyatın olduğu bölümü de kopyalayın.'; return; }
    e.target.disabled = true;
    mesaj.textContent = 'Ekleniyor…';
    try {
      if (await ilanGetir(link.id)) { location.hash = `#/ilan/${encodeURIComponent(link.id)}`; return; }
      const taslak = {
        id: link.id, tur: 'satilik', kaynak: link.kaynak, kaynak_ilan_no: link.no, url: link.url,
        baslik: metin.split('\n').map((x) => x.trim()).find((x) => x.length > 8)?.slice(0, 200) ?? 'Satılık ev',
        durum: 'yeni', bulundugu_tarih: gunAnahtari(new Date()), ...alanlar, aciklama: metin.slice(0, 8000),
      };
      const p = satilikPuanla(taslak);
      await ilanEkle({ ...taslak, uygun_mu: p.uygun_mu, puan: p.puan, gerekceler: p.gerekceler, eksik_bilgiler: p.eksik_bilgiler });
      location.hash = `#/ilan/${encodeURIComponent(link.id)}`;
    } catch (hata) { e.target.disabled = false; mesaj.textContent = `Eklenemedi: ${hata.message}`; }
  });
}

// ---------- Kredi hesaplama (K-041, K-042) ----------
const KREDI_AYAR = 'kiralik-ev-kredi2';
const krediAyari = () => JSON.parse(localStorage.getItem(KREDI_AYAR) ?? '{}');
const pesinatYuzdesi = () => Number(krediAyari().konut?.pesinat ?? 20);
const sayi = (n) => Math.round(n).toLocaleString('tr-TR');
const oranYaz = (o) => o.toFixed(2).replace('.', ',');

// Kartlarda: 1, 3, 5 ve 10 yıllık taksitler
function krediSatiri(ilan) {
  if (ilan.tur !== 'satilik' || !(ilan.fiyat_tl > 0)) return '';
  const y = yillikKrediler(ilan.fiyat_tl, pesinatYuzdesi());
  return `<div class="kredi-serit"><small>Aylık taksit (%${pesinatYuzdesi()} peşinatla)</small>${y.map((k) => `<span>${k.yil} yıl<b>${sayi(k.taksit)}</b></span>`).join('')}</div>`;
}
function yillikTablo(fiyat, pesinat) {
  return `<table class="kredi-tablo"><thead><tr><th>Vade</th><th>En düşük faiz</th><th>Aylık taksit</th><th>Toplam ödeme</th></tr></thead><tbody>
    ${yillikKrediler(fiyat, pesinat).map((k) => `<tr><td>${k.yil} yıl</td><td>%${oranYaz(k.faiz)}<small>${esc(k.banka)}</small></td><td><b>${sayi(k.taksit)}</b></td><td>${sayi(k.toplam)}</td></tr>`).join('')}
  </tbody></table>`;
}

function krediPaneli() {
  return `<section class="panel kredi" data-kredi>
    <h3>Kredi hesapla</h3>
    <div class="kimden-secimi">${Object.entries(KREDI_TURLERI).map(([k, t]) => `<button type="button" data-kredi-tur="${k}">${t.ad}</button>`).join('')}</div>
    <div class="satilik-suzgec">
      <label data-yalniz-konut>Evin fiyatı (TL)<input data-k="fiyat" inputmode="numeric"></label>
      <label data-yalniz-konut>Peşinat <select data-k="pesinat">${[0, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80].map((y) => `<option value="${y}">%${y}</option>`).join('')}</select></label>
      <label data-diger>Kredi tutarı (TL)<input data-k="tutar" inputmode="numeric"></label>
    </div>
    <div data-yillik data-yalniz-konut></div>
    <h4>Banka ve vade seçin</h4>
    <div class="satilik-suzgec">
      <label>Vade <select data-k="vade"></select></label>
      <label>Aylık faiz (%)<input data-k="faiz" inputmode="decimal"></label>
      <label class="genis">Banka <select data-k="banka"></select></label>
    </div>
    <div data-kredi-sonuc aria-live="polite"></div>
    <a class="buton" data-kredi-link target="_blank" rel="noopener noreferrer">HangiKredi'de bankaları karşılaştır</a>
    <p class="ozellik">Oranlar ve masraflar ${ORAN_TARIHI} günü HangiKredi'den alındı; kendiliğinden güncellenmez. Faiz değiştiyse düğmeyle bakıp yeni oranı yazın. Bazı bankalar yüksek tutarda kredi vermeyebilir; ne kadar çıkacağını banka belirler.</p>
  </section>`;
}
function krediKur(kok, { fiyat = null, kira = null } = {}) {
  const kayit = krediAyari();
  let tur = 'konut';
  const al = (k) => kok.querySelector(`[data-k="${k}"]`);
  const tutarBul = () => (tur === 'konut' ? tutarOku(al('fiyat').value) * (1 - Number(al('pesinat').value) / 100) : tutarOku(al('tutar').value));
  function bankalariYaz(secili) {
    const liste = bankalar(tur, Number(al('vade').value));
    al('banka').innerHTML = liste.map((b) => `<option value="${esc(b.ad)}">${esc(b.ad)} · %${oranYaz(b.faiz)}</option>`).join('') + '<option value="elle">Faizi kendim yazdım</option>';
    al('banka').value = liste.some((b) => b.ad === secili) ? secili : liste[0].ad;
    faiziYaz();
  }
  const secilenBanka = () => bankalar(tur, Number(al('vade').value), tutarBul()).find((b) => b.ad === al('banka').value);
  function faiziYaz() { const b = secilenBanka(); if (b) al('faiz').value = oranYaz(b.faiz); }
  function hesapla() {
    const konut = tur === 'konut';
    const evFiyati = tutarOku(al('fiyat').value);
    const tutar = tutarBul();
    const vade = Number(al('vade').value);
    const b = secilenBanka();
    const s = krediHesapla(tur, tutar, oranOku(al('faiz').value), vade, b?.masraf ?? 0);
    const link = kok.querySelector('[data-kredi-link]');
    link.hidden = !s;
    if (s) link.href = hangiKrediLinki(tur, tutar, vade);
    kok.querySelector('[data-yillik]').innerHTML = konut && evFiyati ? yillikTablo(evFiyati, Number(al('pesinat').value)) : '';
    kok.querySelector('[data-kredi-sonuc]').innerHTML = !s ? '<p class="ozellik">Tutarı ve faizi yazın.</p>' : `
      <p class="ulasim-toplam">${s.taksit.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL / ay</p>
      <ul class="gerekce">
        ${konut ? `<li>Peşinat ${sayi(evFiyati - tutar)} TL · kredi ${sayi(tutar)} TL</li>` : ''}
        <li>${vade} ayda toplam ${sayi(s.toplam)} TL (${sayi(s.faizTutari)} TL faiz${konut ? '' : ' ve vergi'}${b ? `, ${sayi(s.masraf)} TL masraf` : '; masraf hariç'})</li>
        ${konut && kira ? `<li>Potansiyel kira ~${sayi(kira)} TL: ${kira >= s.taksit ? 'taksiti karşılıyor' : `taksitin %${Math.round(kira / s.taksit * 100)} kadarını karşılıyor, her ay ${sayi(s.taksit - kira)} TL cepten`}</li>` : ''}
      </ul>`;
  }
  function turSec(yeni) {
    tur = yeni;
    const t = KREDI_TURLERI[tur], k = kayit[tur] ?? {};
    kok.querySelectorAll('[data-kredi-tur]').forEach((x) => x.classList.toggle('secili', x.dataset.krediTur === tur));
    kok.querySelectorAll('[data-yalniz-konut]').forEach((x) => { x.hidden = tur !== 'konut'; });
    kok.querySelectorAll('[data-diger]').forEach((x) => { x.hidden = tur === 'konut'; });
    al('vade').innerHTML = t.vadeler.map((v) => `<option value="${v}">${v} ay${v % 12 === 0 ? ` (${v / 12} yıl)` : ''}</option>`).join('');
    al('vade').value = k.vade ?? t.vade;
    al('pesinat').value = k.pesinat ?? '20';
    if (t.tutar) al('tutar').value = sayi(t.tutar);
    bankalariYaz();
    hesapla();
  }
  al('fiyat').value = sayi(fiyat ?? SATILIK.enFazlaFiyat);
  kok.querySelectorAll('[data-kredi-tur]').forEach((x) => x.addEventListener('click', () => turSec(x.dataset.krediTur)));
  kok.querySelectorAll('[data-k]').forEach((x) => x.addEventListener('input', () => {
    if (x.dataset.k === 'faiz') al('banka').value = 'elle';
    if (x.dataset.k === 'banka') faiziYaz();
    if (x.dataset.k === 'vade' && al('banka').value !== 'elle') bankalariYaz(al('banka').value);
    kayit[tur] = { vade: al('vade').value, pesinat: al('pesinat').value };
    localStorage.setItem(KREDI_AYAR, JSON.stringify(kayit));
    hesapla();
  }));
  for (const k of ['fiyat', 'tutar']) al(k).addEventListener('blur', () => { al(k).value = sayi(tutarOku(al(k).value)); });
  turSec('konut');
}
function krediEkrani() {
  ekran.innerHTML = `<a class="geri" href="#/satilik">‹ Satılık</a>${krediPaneli()}
    <p class="dipnot"><a href="https://www.hangikredi.com/kredi/hesaplama-araclari" target="_blank" rel="noopener noreferrer">HangiKredi'nin bütün hesaplama araçları</a></p>`;
  krediKur(ekran.querySelector('[data-kredi]'));
}

// ---------- İş ilanları (K-043) ----------
const IS_DURUM = { yeni: 'Yeni', ilgileniyor: 'İlgileniyorum', hazirlanacak: 'Başvuru hazırlanacak', basvuruldu: 'Başvuruldu', gorusme: 'Görüşme', elendi: 'Elendi' };
const IS_KAYNAK = { kariyernet: 'Kariyer.net', linkedin: 'LinkedIn', firma: 'Firma sitesi', elle: 'Elle eklendi' };
const IS_ALANLARI = [
  ['hepsi', 'Hepsi', () => true],
  ['kalite', 'Kalite kontrol', (i) => i.alanKodu === 'kalite'],
  ['arge', 'Ar-Ge', (i) => i.alanKodu === 'arge' || i.alanKodu === 'validasyon'],
  ['kimyager', 'Kimyager', (i) => i.alanKodu === 'kimyager'],
  ['ruhsat', 'Ruhsat', (i) => i.alanKodu === 'ruhsat'],
  ['yz', 'Yapay zekâ', (i) => i.dijital],
  ['buyuk', 'Büyük firma', (i) => i.buyuk],
];
const isTakipte = (i) => ['ilgileniyor', 'hazirlanacak', 'basvuruldu', 'gorusme'].includes(i.durum);
const IS_LISTELER = [
  { kod: 'uygun', ad: 'Uygun', sec: (i) => i.uygun && i.durum === 'yeni' && !i.mevcut_isveren },
  { kod: 'ilgi', ad: 'İlgilendiklerim', sec: (i) => i.durum === 'ilgileniyor' || i.durum === 'hazirlanacak' },
  { kod: 'basvuru', ad: 'Başvurulanlar', sec: (i) => i.durum === 'basvuruldu' || i.durum === 'gorusme' },
  { kod: 'diger', ad: 'Diğer ilanlar', sec: (i) => !i.uygun && i.durum === 'yeni' && !i.mevcut_isveren },
  { kod: 'isveren', ad: 'Mevcut işveren', sec: (i) => i.mevcut_isveren && i.durum === 'yeni' },
  { kod: 'elendi', ad: 'Elediklerim', sec: (i) => i.durum === 'elendi' },
];
const isAyar = { liste: 'uygun', alan: 'hepsi' };
const isIlanlariHazirla = async () => (await isIlanlariGetir()).map((i) => ({ ...i, ...isEslestir(i) }));

function isKarti(i) {
  const etiket = [
    i.durum !== 'yeni' ? `<span class="etiket durum">${esc(IS_DURUM[i.durum])}</span>` : '',
    i.mevcut_isveren ? '<span class="etiket kirmizi">Dikkat: mevcut işveren</span>' : '',
    i.dijital ? '<span class="etiket yeni">Yapay zekâ / dijital</span>' : '',
    i.buyuk ? '<span class="etiket durum">Büyük firma</span>' : '',
    ...i.sorulacak.map((s) => `<span class="etiket uyari">${esc(s)}</span>`),
  ].join('');
  return `<a class="kart ${i.uygun ? '' : 'uygunsuz'}" href="#/is/ilan/${encodeURIComponent(i.id)}">
    <div class="kart-bas"><div class="kart-fiyat"><p class="is-firma">${esc(i.firma ?? 'Firma yazmıyor')}</p><p class="is-baslik">${esc(i.baslik)}</p><div class="konum">${esc(i.sehir ?? '')}</div></div>
      ${i.puan != null ? puanRozeti({ uygun_mu: true, puan: i.puan }) : ''}</div>
    <p class="neden">${esc(i.nedenler[0])}</p>
    <div class="kart-alt"><div class="etiketler">${etiket}</div><span class="kaynak">${esc(IS_KAYNAK[i.kaynak] ?? '')}${i.tarih ? ` · ${kisaTarih(i.tarih)}` : ''}</span></div>
  </a>`;
}

async function isEkrani() {
  const hepsi = await isIlanlariHazirla();
  // Yayında olduğu yakında görülmeyen ilan listeden düşer; takip edilenler kalır.
  const guncel = hepsi.filter((i) => isTakipte(i) || tazeMi(i));
  const alan = IS_ALANLARI.find(([k]) => k === isAyar.alan) ?? IS_ALANLARI[0];
  const liste = IS_LISTELER.find((l) => l.kod === isAyar.liste) ?? IS_LISTELER[0];
  const listede = guncel.filter(liste.sec);
  const secili = listede.filter(alan[2]).sort((a, b) => (b.puan ?? -1) - (a.puan ?? -1) || String(b.tarih).localeCompare(String(a.tarih)));
  const sonKontrol = hepsi.map((i) => i.son_kontrol).sort().at(-1);
  ekran.innerHTML = `
    <div class="filtreler" role="group" aria-label="Liste">
      ${IS_LISTELER.map((l) => `<button class="cip ${l === liste ? 'secili' : ''}" type="button" data-is-liste="${l.kod}">${l.ad}<span class="sayi">${guncel.filter(l.sec).length}</span></button>`).join('')}
    </div>
    <div class="filtreler" role="group" aria-label="Alan">
      ${IS_ALANLARI.map(([k, ad, f]) => `<button class="cip ${k === alan[0] ? 'secili' : ''}" type="button" data-is-alan="${k}">${ad}<span class="sayi">${listede.filter(f).length}</span></button>`).join('')}
    </div>
    <div class="ozet-satiri"><p class="ozet"><b>${secili.length} ilan</b>${sonKontrol ? ` · yayında oldukları son ${kisaTarih(sonKontrol)} günü görüldü` : ''}${hepsi.length > guncel.length ? ` · ${hepsi.length - guncel.length} eski ilan gizlendi` : ''}</p>
      <button id="yenile" class="yenile" type="button">↻ Yenile</button></div>
    <div class="liste">${secili.map(isKarti).join('') || '<p class="bos">Bu seçimle ilan yok.</p>'}</div>
    <details class="panel ilan-ekle"><summary>Sitelerde yeni ilanlara bak</summary>
      <p class="ozellik">Aramalar hazır; dokununca site açılır. Beğendiğiniz ilanı aşağıdan ekleyin.</p>
      <div class="hazir-aramalar">${HAZIR_ARAMALAR.map((a) => `<span>${esc(a.ad)}</span><a href="${esc(a.kariyer)}" target="_blank" rel="noopener noreferrer">Kariyer.net</a><a href="${esc(a.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`).join('')}</div>
    </details>
    <details class="panel ilan-ekle"><summary>İş ilanı ekle</summary>
      <form data-is-ekle>
        <input name="link" type="url" required placeholder="İlanın linki" aria-label="İlanın linki">
        <input name="baslik" required maxlength="200" placeholder="Görev adı" aria-label="Görev adı">
        <input name="firma" maxlength="200" placeholder="Firma" aria-label="Firma">
        <input name="sehir" maxlength="100" value="İstanbul" aria-label="Şehir">
        <textarea name="aciklama" rows="5" maxlength="20000" placeholder="İlan metni (varsa daha doğru değerlendirilir)" aria-label="İlan metni"></textarea>
        <button class="buton">Ekle ve değerlendir</button><p class="ozellik" data-mesaj></p>
      </form></details>`;
  ekran.querySelectorAll('[data-is-liste]').forEach((b) => b.addEventListener('click', () => { isAyar.liste = b.dataset.isListe; isAyar.alan = 'hepsi'; isEkrani(); }));
  ekran.querySelectorAll('[data-is-alan]').forEach((b) => b.addEventListener('click', () => { isAyar.alan = b.dataset.isAlan; isEkrani(); }));
  ekran.querySelector('#yenile').addEventListener('click', () => { yenile(); isEkrani(); });
  ekran.querySelector('[data-is-ekle]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = Object.fromEntries([...new FormData(e.target)].map(([k, x]) => [k, x.trim() || null]));
    const mesaj = e.target.querySelector('[data-mesaj]');
    const link = isLinkiCoz(v.link);
    if (!link || !v.baslik) { mesaj.textContent = 'İlanın linkini ve görev adını yazın.'; return; }
    try {
      const bugun = gunAnahtari(new Date());
      await isIlaniEkle({ ...link, baslik: v.baslik, firma: v.firma, sehir: v.sehir, aciklama: v.aciklama, tarih: bugun, son_kontrol: bugun, mevcut_isveren: isverenFirmasiMi(v.firma, hepsi) });
      location.hash = `#/is/ilan/${encodeURIComponent(link.id)}`;
    } catch (hata) { mesaj.textContent = `Eklenemedi: ${hata.message}`; }
  });
}

async function isDetayi(id) {
  const i = (await isIlanlariHazirla()).find((x) => x.id === id);
  if (!i) { ekran.innerHTML = '<a class="geri" href="#/is">‹ İş ilanları</a><p class="bos">İlan bulunamadı ya da yayından kalktı.</p>'; return; }
  const link = guvenliLink(i.url);
  const secenek = Object.entries(IS_DURUM).filter(([k]) => !i.mevcut_isveren || ['yeni', 'elendi'].includes(k));
  ekran.innerHTML = `<a class="geri" href="#/is">‹ İş ilanları</a>
    <section class="panel"><p class="is-firma">${esc(i.firma ?? 'Firma yazmıyor')}</p><h2>${esc(i.baslik)}</h2><p class="konum">${esc([i.sehir, i.calisma].filter(Boolean).join(' · '))}</p>
      ${i.mevcut_isveren ? '<p class="etiket kirmizi">Dikkat: mevcut işveren. Bu ilana başvuru hazırlanmaz.</p>' : ''}
      <p class="ozellik">${esc(IS_KAYNAK[i.kaynak] ?? '')}${i.tarih ? ` · ilan tarihi ${kisaTarih(i.tarih)}` : ''} · yayında görüldü ${kisaTarih(i.son_kontrol)}</p>
      ${link ? `<a class="buton" href="${esc(link)}" target="_blank" rel="noopener noreferrer">İlanı aç${i.mevcut_isveren ? '' : ' ve başvur'}</a>` : ''}</section>
    <section class="panel"><h3>${i.uygun ? `Uygunluk ${i.puan}/100` : 'Neden önerilmedi'}</h3>
      <ul class="gerekce">${[...i.nedenler, ...i.sorulacak].map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>
    <section class="panel"><h3>Durum</h3><div class="filtreler sarili">${secenek.map(([k, ad]) => `<button type="button" class="cip ${i.durum === k ? 'secili' : ''}" data-is-durum="${k}">${ad}</button>`).join('')}</div>
      ${i.durum === 'hazirlanacak' ? '<p class="ozellik">Claude\'a "bu ilana başvuru hazırla" deyince ilana uygun özgeçmiş ve ön yazı hazırlanır. Göndermeden önce her ilan için ayrıca onay istenir.</p>' : ''}</section>
    <section class="panel"><form data-is-metin><h3>İlan metni ve not</h3>
      <textarea name="aciklama" rows="6" maxlength="20000" placeholder="İlan metnini yapıştırırsanız uygunluk yeniden hesaplanır" aria-label="İlan metni">${esc(i.aciklama)}</textarea>
      <textarea name="notu" rows="2" maxlength="2000" placeholder="Not" aria-label="Not">${esc(i.notu)}</textarea>
      <button class="buton ikincil">Kaydet</button></form></section>
    <button type="button" class="buton ikincil kotu" data-is-kalkti>İlan yayından kalkmış — kaldır</button>`;
  const yaz = async (alanlar, mesaj) => {
    try { await isIlaniGuncelle(id, alanlar); kisaMesaj(mesaj); } catch (hata) { kisaMesaj(`Kaydedilemedi: ${hata.message}`); return false; }
    return true;
  };
  ekran.querySelectorAll('[data-is-durum]').forEach((b) => b.addEventListener('click', async () => { if (await yaz({ durum: b.dataset.isDurum }, IS_DURUM[b.dataset.isDurum])) isDetayi(id); }));
  ekran.querySelector('[data-is-metin]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = new FormData(e.target);
    if (await yaz({ aciklama: v.get('aciklama').trim() || null, notu: v.get('notu').trim() || null }, 'Kaydedildi')) isDetayi(id);
  });
  ekran.querySelector('[data-is-kalkti]').addEventListener('click', async () => { if (await yaz({ durum: 'kalkti' }, 'Kaldırıldı')) location.hash = '#/is'; });
}

// Üstteki Kiralık / Satılık / İş çubuğu.
function bolumuGoster(bolum) {
  document.body.dataset.bolum = bolum;
  const alt = location.hash.split('/');
  const satilikSekme = alt[2] === 'liste' ? (alt[3] === 'begenilen' ? 'begenilen' : 'ilanlar') : ['harita', 'kredi'].includes(alt[2]) ? alt[2] : 'ilanlar';
  document.querySelectorAll('[data-satilik-sekme]').forEach((a) => a.classList.toggle('aktif', a.dataset.satilikSekme === satilikSekme));
  olculeriAyarla();
  document.querySelectorAll('[data-bolum-sec]').forEach((a) => a.classList.toggle('secili', a.dataset.bolumSec === bolum));
}

async function yonlendir(mesaj = '') {
  const hash = location.hash || '#/';
  const parca = hash.slice(2).split('/');
  if (parca[0] === 'konum') {
    localStorage.setItem(BEKLEYEN_KONUM, JSON.stringify(parca.slice(1).map(decodeURIComponent)));
    history.replaceState(null, '', '#/');
    return yonlendir(mesaj);
  }
  const sekme = { satilik: 'satilik', is: 'is', ilanlar: 'ilanlar', harita: 'harita', bildirimler: 'bildirimler', ayarlar: 'ayarlar', ilan: 'ilan' }[parca[0]] ?? 'ana';
  document.querySelectorAll('[data-sekme]').forEach((a) => a.classList.toggle('aktif', a.dataset.sekme === sekme));
  const satilikHaritasi = sekme === 'satilik' && parca[1] === 'harita';
  document.body.dataset.sekme = satilikHaritasi ? 'harita' : sekme;
  bolumuGoster(['satilik', 'is'].includes(sekme) ? sekme : 'kiralik');
  document.body.classList.toggle('girissiz', !girisliMi());
  if (!girisliMi()) return girisEkrani(mesaj);

  try {
    if (!kriterlerYuklendi) await kriterleriYukle();
    if (await bekleyenKonumuKaydet()) return;
    if (sekme === 'ilan') await detayEkrani(decodeURIComponent(parca.slice(1).join('/')));
    else if (sekme === 'ilanlar') {
      if (parca[1]) { ayar.filtre = parca[1]; ayar.goster = SAYFA; }
      if (KIMDEN_SECENEKLERI.some((k) => k.kod === parca[2])) { kimdenSecimi = parca[2]; localStorage.setItem('kiralik-ev-kimden', kimdenSecimi); }
      await listeEkrani();
    } else if (satilikHaritasi) await haritaEkrani(true);
    else if (sekme === 'satilik' && parca[1] === 'kredi') krediEkrani();
    else if (sekme === 'satilik') {
      if (parca[1] === 'liste' && SATILIK_LISTELER.some((l) => l.kod === parca[2])) satilikAyar.liste = parca[2];
      await satilikEkrani();
    }
    else if (sekme === 'is' && parca[1] === 'ilan') await isDetayi(decodeURIComponent(parca.slice(2).join('/')));
    else if (sekme === 'is') await isEkrani();
    else if (sekme === 'harita') await haritaEkrani();
    else if (sekme === 'bildirimler') await bildirimlerEkrani();
    else if (sekme === 'ayarlar') await ayarlarEkrani();
    else await anaEkran();
  } catch (hata) {
    if (hata instanceof GirisGerekli) return yonlendir('Oturum süresi doldu, yeniden giriş yapın.');
    ekran.innerHTML = `<section class="panel"><h2>Bir sorun oldu</h2><p class="ozellik">${esc(hata.message)}</p>
      <button class="buton" type="button" onclick="location.reload()">Yeniden dene</button></section>`;
  }
}

window.addEventListener('hashchange', async () => {
  sessionStorage.setItem('kiralik-ev-icerden', '1');
  await yonlendir();
  window.scrollTo(0, 0);
});
// Uygulamaya geri dönülünce (ör. Safari'den konum gönderdikten sonra) veriler tazelenir.
// Yazı yazılırken ekran yenilenmez (yazılan kaybolmasın).
let gizlenme = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { gizlenme = Date.now(); return; }
  if (!gizlenme) return;
  const odak = document.activeElement;
  if (odak && /INPUT|TEXTAREA|SELECT/.test(odak.tagName)) return;
  yenile();
  const y = window.scrollY;
  await yonlendir();
  window.scrollTo(0, y);
});
// Harita tam ekranı için üst şerit ve alt çubuğun yüksekliği.
function olculeriAyarla() {
  const kok = document.documentElement.style;
  kok.setProperty('--ust-h', `${document.querySelector('.ust').offsetHeight + document.querySelector('.bolum-cubugu').offsetHeight}px`);
  kok.setProperty('--alt-h', `${Math.max(...[...document.querySelectorAll('.alt-cubuk')].map((c) => c.offsetHeight))}px`);
}
window.addEventListener('resize', olculeriAyarla);
olculeriAyarla();

const linkSonucu = linktenOturumAl();
yonlendir(linkSonucu?.hata ? `Giriş linki geçersiz ya da süresi dolmuş: ${linkSonucu.hata}` : '');
