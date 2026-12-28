// Güncellik (K-048): yayında olduğu uzun süredir görülmeyen ilan listelerden kendiliğinden düşer.
// Veritabanından silinmez; yeniden görülürse (son_gorulme yenilenince) geri gelir.
export const EN_FAZLA_GUN = { kiralik: 10, satilik: 30 };

// Yayında olduğunun son görüldüğü günden bu yana geçen gün. Bilinmiyorsa null.
export function gorulmeyenGun(ilan, bugun = new Date()) {
  const son = ilan.son_gorulme ?? ilan.bulundugu_tarih;
  if (!son) return null;
  return Math.floor((bugun - new Date(`${String(son).slice(0, 10)}T00:00:00+03:00`)) / 86_400_000);
}
export function eskidiMi(ilan, bugun = new Date()) {
  const gun = gorulmeyenGun(ilan, bugun);
  return gun != null && gun > (EN_FAZLA_GUN[ilan.tur] ?? EN_FAZLA_GUN.kiralik);
}
// Beğendiğiniz ya da işlem yaptığınız ilan düşmez, "yayında mı?" uyarısı alır.
export function gosterilsinMi(ilan, bugun = new Date()) {
  return !eskidiMi(ilan, bugun) || Boolean(ilan.begeni_ben || ilan.begeni_deniz) || (ilan.durum ?? 'yeni') !== 'yeni';
}
