// Veri katmanı: ilanlar, durumlar ve notlar Supabase'de (ortak).
// Ekran kodu yalnızca bu fonksiyonları kullanır.
import { db } from './supabase.js';

const ILAN_ALANLARI = [
  'id', 'tur', 'kaynak', 'kaynak_ilan_no', 'url', 'baslik', 'ilce', 'mahalle',
  'kira_tl', 'aidat_tl', 'depozito_tl', 'm2_brut', 'm2_net', 'oda', 'kat', 'kat_sayisi',
  'bina_yasi', 'isitma', 'esyali', 'asansor', 'site_ici', 'balkon', 'otopark', 'kimden',
  'aciklama', 'ilan_tarihi', 'puan', 'uygun_mu', 'gerekceler', 'eksik_bilgiler', 'durum',
  'il', 'fiyat_tl', 'krediye_uygun', 'bulundugu_tarih', 'guncellenme', 'enlem', 'boylam', 'bakilma', 'begeni_ben', 'begeni_deniz',
];

let onbellek = null; // sayfa açıkken ilan listesi bellekte tutulur

export async function ilanlariGetir() {
  if (!onbellek) {
    // Sunucu bir seferde en fazla 1000 satır verir; sayfa sayfa çekilir.
    const hepsi = [];
    for (let bas = 0; ; bas += 1000) {
      const parca = await db(`ilanlar?select=*&order=puan.desc.nullslast,id&offset=${bas}&limit=1000`);
      hepsi.push(...parca);
      if (parca.length < 1000) break;
    }
    // Yayından kalkanlar hiçbir ekranda gösterilmez (K-038).
    onbellek = hepsi.filter((i) => i.durum !== 'kalkti');
  }
  return onbellek;
}

// Elle eklenen satılık ilan (K-039). Aynı ilan varsa dokunmaz.
export async function ilanEkle(ilan) {
  await db('ilanlar?on_conflict=id', { method: 'POST', govde: ilan, prefer: 'resolution=ignore-duplicates' });
  onbellek = null;
}

export async function ilanGetir(id) {
  const bellekte = onbellek?.find((i) => i.id === id);
  if (bellekte) return bellekte;
  const [ilan] = await db(`ilanlar?select=*&id=eq.${encodeURIComponent(id)}`);
  return ilan ?? null;
}

export async function durumGuncelle(id, durum) {
  const [ilan] = await db(`ilanlar?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH', govde: { durum, guncellenme: new Date().toISOString() }, prefer: 'return=representation',
  });
  if (onbellek && ilan) onbellek = onbellek.map((i) => (i.id === id ? ilan : i));
  return ilan ?? null;
}

// İlanın konumunu kaydeder (null, null → kaldırır).
export async function konumKaydet(id, enlem, boylam) {
  const [ilan] = await db(`ilanlar?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH', govde: { enlem, boylam, guncellenme: new Date().toISOString() }, prefer: 'return=representation',
  });
  if (onbellek && ilan) onbellek = onbellek.map((i) => (i.id === id ? ilan : i));
  return ilan ?? null;
}

// Yapıştırılan açıklamadan çıkan bilgileri ve yeni puanı yazar.
export async function ilanBilgileriKaydet(id, alanlar) {
  const govde = Object.fromEntries(Object.entries(alanlar).filter(([k]) => ILAN_ALANLARI.includes(k) && k !== 'id'));
  govde.guncellenme = new Date().toISOString();
  const [ilan] = await db(`ilanlar?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', govde, prefer: 'return=representation' });
  if (onbellek && ilan) onbellek = onbellek.map((i) => (i.id === id ? ilan : i));
  return ilan ?? null;
}

// Beğeni derecesi (K-029): kim 'Ben' | 'Deniz', deger 1-4 ya da null (kaldır).
export async function begeniKaydet(id, kim, deger) {
  const alan = kim === 'Deniz' ? 'begeni_deniz' : 'begeni_ben';
  const [ilan] = await db(`ilanlar?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', govde: { [alan]: deger }, prefer: 'return=representation' });
  if (onbellek && ilan) onbellek = onbellek.map((i) => (i.id === id ? ilan : i));
  return ilan ?? null;
}

// İlan ilk kez açıldığında "bakıldı" diye işaretlenir (ikiniz için ortak).
export async function bakildiIsaretle(id) {
  const ilan = onbellek?.find((i) => i.id === id);
  if (ilan?.bakilma) return;
  const zaman = new Date().toISOString();
  if (ilan) ilan.bakilma = zaman;
  await db(`ilanlar?id=eq.${encodeURIComponent(id)}&bakilma=is.null`, { method: 'PATCH', govde: { bakilma: zaman } });
}

export async function notlariGetir(ilanId) {
  return db(`notlar?select=*&ilan_id=eq.${encodeURIComponent(ilanId)}&order=zaman.asc`);
}

export async function notEkle(ilanId, yazan, metin) {
  const [not] = await db('notlar', {
    method: 'POST', govde: { ilan_id: ilanId, yazan, metin }, prefer: 'return=representation',
  });
  return not;
}

// Listeyi veritabanından yeniden çeker (ör. Deniz bir şey değiştirdiyse).
export function yenile() {
  onbellek = null;
  isOnbellek = null;
}

// ---- İş ilanları (K-043) ----
let isOnbellek = null;

export async function isIlanlariGetir() {
  isOnbellek ??= await db('is_ilanlari?select=*&durum=neq.kalkti&order=tarih.desc.nullslast,id&limit=1000');
  return isOnbellek;
}

export async function isIlaniEkle(ilan) {
  await db('is_ilanlari?on_conflict=id', { method: 'POST', govde: { durum: 'yeni', ...ilan }, prefer: 'resolution=ignore-duplicates' });
  isOnbellek = null;
}

export async function isIlaniGuncelle(id, alanlar) {
  await db(`is_ilanlari?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', govde: { ...alanlar, guncellenme: new Date().toISOString() } });
  isOnbellek = null;
}

// ---- Bildirimler: özet e-postaları ve 3 saatlik kontroller ----

export async function ozetleriGetir() {
  return db('gunluk_ozetler?select=*&order=tarih.desc&limit=30');
}

export async function kontrolleriGetir() {
  return db('kontroller?select=*&order=zaman.desc&limit=60');
}

// ---- Ayarlar: ortak ev kriterleri ----

export async function ayarlariGetir() {
  const [satir] = await db('ayarlar?select=*&id=eq.1');
  return satir ?? null; // null → koddaki varsayılanlar
}

export async function ayarlariKaydet(kriterler, guncelleyen) {
  await db('ayarlar?on_conflict=id', {
    method: 'POST', govde: { id: 1, kriterler, guncelleyen, guncellenme: new Date().toISOString() },
    prefer: 'resolution=merge-duplicates',
  });
}

export async function ayarlariSil() {
  await db('ayarlar?id=eq.1', { method: 'DELETE' });
}

// Yeniden puanlanan ilanları toplu yazar (yalnızca puanlama alanları; durum ve notlar aynen kalır).
export async function puanlariYaz(satirlar, ilerleme = () => {}) {
  let biten = 0;
  let sira = 0;
  const isci = async () => {
    while (sira < satirlar.length) {
      const s = satirlar[sira++];
      await db(`ilanlar?id=eq.${encodeURIComponent(s.id)}`, {
        method: 'PATCH',
        govde: { uygun_mu: s.uygun_mu, puan: s.puan, gerekceler: s.gerekceler, eksik_bilgiler: s.eksik_bilgiler, guncellenme: new Date().toISOString() },
      });
      ilerleme(++biten, satirlar.length);
    }
  };
  await Promise.all(Array.from({ length: 8 }, isci)); // aynı anda 8 istek
  onbellek = null;
}
