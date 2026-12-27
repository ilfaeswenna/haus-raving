// Kredi hesaplama (K-041). Eşit taksitli kredi formülü; konut kredisinde vergi yok,
// ihtiyaç ve taşıtta faize KKDF + BSMV (toplam %30) eklenir. HangiKredi sonuçlarıyla karşılaştırıldı.
export const KREDI_TURLERI = {
  konut: { ad: 'Konut', faiz: 3.09, vade: 120, vergi: 0, yol: 'konut-kredisi', vadeler: [12, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168, 180] },
  ihtiyac: { ad: 'İhtiyaç', faiz: 3.79, vade: 24, vergi: 0.3, yol: 'ihtiyac-kredisi', tutar: 250_000, vadeler: [3, 6, 9, 12, 18, 24, 30, 36] },
  tasit: { ad: 'Taşıt', faiz: 3.4, vade: 24, vergi: 0.3, yol: 'tasit-kredisi', tutar: 400_000, vadeler: [3, 6, 9, 12, 18, 24, 30, 36] },
};
export const ORAN_TARIHI = '27 Aralık 2026';

// tutar TL, faiz aylık yüzde (3.09), vade ay → { taksit, toplam, faizTutari }
export function krediHesapla(tur, tutar, faiz, vade) {
  if (!(tutar > 0) || !(vade > 0) || !(faiz >= 0)) return null;
  const r = (faiz / 100) * (1 + (KREDI_TURLERI[tur]?.vergi ?? 0));
  const taksit = r === 0 ? tutar / vade : (tutar * r) / (1 - (1 + r) ** -vade);
  return { taksit, toplam: taksit * vade, faizTutari: taksit * vade - tutar };
}

export function hangiKrediLinki(tur, tutar, vade) {
  return `https://www.hangikredi.com/kredi/${KREDI_TURLERI[tur].yol}/sorgulama?amount=${Math.round(tutar)}&maturity=${vade}`;
}

// "3.900.000" / "3,09" → sayı
export const tutarOku = (s) => Number(String(s ?? '').replace(/\D/g, '')) || 0;
export const oranOku = (s) => { const n = Number(String(s ?? '').trim().replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
