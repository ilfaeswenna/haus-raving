// Deniz'in işine (Vizyon Park) tahmini ulaşım süresi: yürüme + raylı sistem.
// Ücretsiz bir harita servisi kullanmadan, durak konumlarıyla hesaplanır:
//  - Yürüme: kuş uçuşu mesafe × 1,3 (sokakların dolambacı), dakikada 80 m.
//  - M9: duraklar arası mesafe dakikada 550 m + her durakta 0,5 dk; biniş için ortalama 3 dk bekleme.
//  - Otobüs ve metrobüs hesaba katılmaz (kullanıcı isteği: yalnızca raylı sistem).
// Şimdilik yalnızca M9 hattı modellenmiştir; Vizyon Park'a giden raylı hat M9'dur.
import { M9_KONUMLARI, VIZYON_PARK } from './konumlar.js';

const R = 6371000;
function mesafe([en1, boy1], [en2, boy2]) {
  const r = Math.PI / 180;
  const a = Math.sin(((en2 - en1) * r) / 2) ** 2
    + Math.cos(en1 * r) * Math.cos(en2 * r) * Math.sin(((boy2 - boy1) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
const yurumeDk = (a, b) => (mesafe(a, b) * 1.3) / 80;

const DURAKLAR = M9_KONUMLARI.map(([ad, en, boy]) => ({ ad, konum: [en, boy] }));
const BEKLEME = 3;
const EN_FAZLA_YURUME = 30; // bir durağa bundan uzun yürünmez

// İki durak arası tren süresi (dakika)
function trenDk(i, j) {
  const [a, b] = i < j ? [i, j] : [j, i];
  let dk = 0;
  for (let k = a; k < b; k++) dk += mesafe(DURAKLAR[k].konum, DURAKLAR[k + 1].konum) / 550 + 0.5;
  return dk;
}

// Dönüş: { toplam, parcalar: [{ tur: 'yurume' | 'm9', dk, metin }] } ya da null
export function ulasimHesapla(baslangic, hedef = VIZYON_PARK) {
  if (!baslangic) return null;
  const yuru = yurumeDk(baslangic, hedef);
  let enIyi = { toplam: yuru, parcalar: [{ tur: 'yurume', dk: yuru, metin: 'yürüme' }] };

  DURAKLAR.forEach((binis, i) => {
    const y1 = yurumeDk(baslangic, binis.konum);
    if (y1 > EN_FAZLA_YURUME) return;
    DURAKLAR.forEach((inis, j) => {
      if (i === j) return;
      const y2 = yurumeDk(inis.konum, hedef);
      if (y2 > EN_FAZLA_YURUME) return;
      const tren = trenDk(i, j) + BEKLEME;
      const toplam = y1 + tren + y2;
      if (toplam < enIyi.toplam - 3) { // metro ancak belirgin şekilde kısaysa seçilir
        enIyi = {
          toplam,
          parcalar: [
            { tur: 'yurume', dk: y1, metin: `${binis.ad} durağına yürüme` },
            { tur: 'm9', dk: tren, metin: `M9 ${binis.ad} → ${inis.ad}` },
            { tur: 'yurume', dk: y2, metin: 'işe yürüme' },
          ],
        };
      }
    });
  });
  return enIyi;
}

const dk = (x) => Math.max(1, Math.round(x));

// Kartta kısa yazım: "İşe ~28 dk · 6 yürüme + M9 14 + 8 yürüme"
export function ulasimKisa(u) {
  if (!u) return null;
  if (u.parcalar.length === 1) return `Deniz'in işine ~${dk(u.toplam)} dk yürüme`;
  return `Deniz'in işine ~${dk(u.toplam)} dk · ${u.parcalar.map((p) => (p.tur === 'm9' ? `M9 ${dk(p.dk)}` : `${dk(p.dk)} yürüme`)).join(' + ')}`;
}

export function ulasimDetay(u) {
  if (!u) return [];
  return u.parcalar.map((p) => `${dk(p.dk)} dk · ${p.metin}${p.tur === 'm9' ? ' (3 dk bekleme dahil)' : ''}`);
}
