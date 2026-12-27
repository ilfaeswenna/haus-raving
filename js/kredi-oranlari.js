// HangiKredi'de 27.12.2026'da görülen oranlar (K-042). Kendiliğinden güncellenmez.
// Konut: 2.000.000 TL, taşıt: 400.000 TL, ihtiyaç: 100.000 TL için okundu. [ad, masraf, {vade: aylık faiz}]
// Masraf: konutta sabit TL (ekspertiz, sigorta vb.) + kredinin %0,5'i; diğerlerinde kredinin yüzdesi.
export const ORAN_TARIHI = '27 Aralık 2026';
const v = (vadeler, oranlar) => Object.fromEntries(vadeler.map((x, i) => [x, oranlar[i]]).filter(([, o]) => o != null));
const K = [12, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144, 156, 168, 180];
const hep = (o, n = 10) => Array(n).fill(o);
const T = [12, 18, 24, 30, 36];
const I = [12, 24, 36];
export const BANKALAR = {
  konut: [
    ['Ziraat Katılım', 3600, v(K, hep(2.89))],
    ['VakıfBank', 29500, v(K, [null, null, null, null, null, 2.95, 2.95, 2.95, 2.95])],
    ['Kuveyt Türk', 28145, v(K, [3.92, 3.72, 3.57, 3.32, 2.98, 2.98, 2.98, 2.98, 2.98, 2.98])],
    ['Halkbank', 31802, v(K, hep(2.99))],
    ['Dünya Katılım', 23544, v(K, hep(2.99, 7))],
    ['Türkiye Finans', 19500, v(K, [3.33, 3.27, 3.25, 3.19, 3.04, 3.04, 2.99, 2.99, 2.99, 2.99])],
    ['Vakıf Katılım', 17000, v(K, [3.38, 3.24, 3.16, 3.13, 3.12, 3.11, 3.11, 3.10, 3.09, 3.03])],
    ['Garanti BBVA', 37800, v(K, [3.35, 3.35, 3.24, 3.24, 3.09, 3.09, 3.09, 3.09, 3.09, 3.09, 3.09, 3.95, 3.95, 3.95, 3.95])],
    ['Akbank', 36750, v(K, [3.45, 3.35, 3.35, 3.35, 3.30, 3.30, 3.25, 3.20, 3.15, 3.10])],
    ['ING', 17684, v(K, hep(3.19))],
    ['Ziraat Bankası', 20100, v(K, hep(3.19))],
    ['TEB', 29084, v(K, [3.55, 3.45, 3.40, 3.35, 3.30, 3.30, 3.30, 3.25, 3.25, 3.25])],
    ['Alternatif Bank', 17660, v(K, hep(3.29))],
    ['DenizBank', 20100, v(K, hep(3.35))],
    ['Şekerbank', 14600, v(K, [4.50, 4.25, 4.08, 3.92, 3.67, 3.58, 3.58, 3.58, 3.58, 3.58])],
    ['Anadolubank', 19570, v(K, hep(3.90))],
  ],
  tasit: [
    ['Türkiye Finans', 0.5, v(T, [3.44, 3.38, 3.35, 3.33, 3.33])],
    ['Dünya Katılım', 0.575, v(T, hep(3.34, 5))],
    ['Vakıf Katılım', 0.5, v(T, [3.59, 3.49, 3.49, 3.34, 3.34])],
    ['Kuveyt Türk', 0.575, v(T, [3.93, 3.78, 3.38, 3.38, 3.38])],
    ['Garanti BBVA', 0.5, v(T, [3.45, 3.40, 3.40, 3.40, 3.40])],
    ['Akbank', 0.575, v(T, [3.45, 3.40, 3.40, 3.40, 3.40])],
    ['Ziraat Katılım', 0.5, v(T, [3.49, 3.49, 3.49, 3.39, 3.39])],
    ['Alternatif Bank', 0.5, v(T, [3.59, 3.59, 3.49, 3.49, 3.49])],
    ['TEB', 0.5, v(T, hep(3.59, 5))],
    ['İş Bankası', 0.5, v(T, [3.84, 3.84, 3.64, 3.64, 3.54])],
    ['ICBC Bank', 0.5, v(T, hep(3.99, 5))],
    ['Şekerbank', 0.5, v(T, [4.07, 3.99, 3.99, 3.99, 3.99])],
    ['Ziraat Bankası', 0.5, v(T, hep(4.79, 5))],
    ['Anadolubank', 0.5, v(T, hep(4.82, 5))],
  ],
  ihtiyac: [
    ['ColendiBank', 0.5, v(I, [2.89, 2.89, 2.89])],
    ['QNB (yeni müşteri)', 0.575, v(I, [2.69, 2.99, 3.04])],
    ['Anadolubank', 0.575, v(I, [3.09, 3.09, 3.09])],
    ['Alternatif Bank', 0.5, v(I, [3.29, 2.99, 3.39])],
    ['getirfinans', 0.5, v(I, [3.29, 3.29, 3.29])],
    ['TEB', 0.575, v(I, [3.55, 3.35, 3.35])],
    ['Ziraat Dinamik', 0.575, v(I, [3.19, 3.59, 3.49])],
    ['DenizBank', 0.575, v(I, [3.76, 3.58, 2.99])],
    ['Akbank (sigortalı)', 0.575, v(I, [3.59, 3.49, 3.49])],
    ['ING (yeni müşteri)', 0.5, v(I, [3.69, 3.59, 2.99])],
    ['Enpara', 0, v(I, [3.74, 3.70, 3.59])],
    ['ON Dijital', 0.575, v(I, [3.79, 3.79, 3.79])],
    ['ICBC Bank', 0.575, v(I, [3.99, 3.99, 3.99])],
    ['N Kolay', 0.575, v(I, [4.29, 4.29, 4.29])],
    ['Halkbank', 0.575, v(I, [4.39, 4.39, 4.39])],
    ['Odeabank (yeni müşteri)', 0.575, v(I, [4.99, 4.99, 4.99])],
    ['Ziraat Bankası', 0.5, v(I, [4.99, 4.99, 4.99])],
    ['HSBC', 0.575, v(I, [5.49, 5.49, 5.49])],
  ],
};
export const VADELER = { konut: K, tasit: T, ihtiyac: I };
