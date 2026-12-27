// Kredi hesaplama (K-041, K-042). Eşit taksitli kredi formülü; konut kredisinde vergi yok,
// ihtiyaç ve taşıtta faize KKDF + BSMV (toplam %30) eklenir. HangiKredi sonuçlarıyla sınanır (test/kredi.test.js).
import { BANKALAR, VADELER } from './kredi-oranlari.js';
export { ORAN_TARIHI } from './kredi-oranlari.js';
export const KREDI_TURLERI = {
  konut: { ad: 'Konut', vade: 120, vergi: 0, yol: 'konut-kredisi', vadeler: VADELER.konut },
  ihtiyac: { ad: 'İhtiyaç', vade: 24, vergi: 0.3, yol: 'ihtiyac-kredisi', tutar: 100_000, vadeler: VADELER.ihtiyac },
  tasit: { ad: 'Taşıt', vade: 24, vergi: 0.3, yol: 'tasit-kredisi', tutar: 400_000, vadeler: VADELER.tasit },
};

// Bu vadede kredi veren bankalar, en düşük faizden başlayarak: [{ ad, faiz, masraf }]
export function bankalar(tur, vade, tutar = 0) {
  return BANKALAR[tur].filter(([, , o]) => o[vade] != null)
    .map(([ad, m, o]) => ({ ad, faiz: o[vade], masraf: tur === 'konut' ? m + tutar * 0.005 : (tutar * m) / 100 }))
    .sort((a, b) => a.faiz - b.faiz);
}

// tutar TL, faiz aylık yüzde (3.09), vade ay → { taksit, toplam, faizTutari, masraf }
export function krediHesapla(tur, tutar, faiz, vade, masraf = 0) {
  if (!(tutar > 0) || !(vade > 0) || !(faiz >= 0)) return null;
  const r = (faiz / 100) * (1 + (KREDI_TURLERI[tur]?.vergi ?? 0));
  const taksit = Math.round((r === 0 ? tutar / vade : (tutar * r) / (1 - (1 + r) ** -vade)) * 100) / 100;
  return { taksit, toplam: taksit * vade + masraf, faizTutari: taksit * vade - tutar, masraf };
}

// Bir evin 1, 3, 5 ve 10 yıllık konut kredisi; her vadede en düşük faizli bankayla.
export function yillikKrediler(fiyat, pesinatYuzde = 20) {
  if (!(fiyat > 0)) return [];
  const tutar = fiyat * (1 - pesinatYuzde / 100);
  return [1, 3, 5, 10].map((yil) => {
    const [b] = bankalar('konut', yil * 12, tutar);
    return { yil, vade: yil * 12, banka: b.ad, faiz: b.faiz, ...krediHesapla('konut', tutar, b.faiz, yil * 12, b.masraf) };
  });
}

export function hangiKrediLinki(tur, tutar, vade) {
  return `https://www.hangikredi.com/kredi/${KREDI_TURLERI[tur].yol}/sorgulama?amount=${Math.round(tutar)}&maturity=${vade}`;
}

// "3.900.000" / "3,09" → sayı
export const tutarOku = (s) => Number(String(s ?? '').replace(/\D/g, '')) || 0;
export const oranOku = (s) => { const t = String(s ?? '').trim().replace(',', '.'); return t === '' ? NaN : Number(t); };
