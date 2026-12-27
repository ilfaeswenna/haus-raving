// İş ilanları (K-043): is-arama projesindeki eşleştirme kurallarının uygulamaya taşınmış hâli.
// Belirleyici olan görev adı ve tanımıdır; deneyim yılı ve cihaz listeleri elemez.
// Bu dosya herkese açık yayınlanır: işveren adı ya da özgeçmiş bilgisi YAZILMAZ.

// Türkçe metni karşılaştırma için sadeleştirir: küçük harf, aksansız, yalnızca harf ve rakam.
export function sade(metin) {
  return String(metin ?? '').toLocaleLowerCase('tr')
    .replace(/ı/g, 'i').replace(/â/g, 'a').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export const TAZE_GUN = 14; // bu kadar gündür yayında olduğu görülmeyen ilan listeden düşer

const ALANLAR = [
  { kod: 'validasyon', ad: 'Metot validasyonu / teknoloji transferi', guc: 95,
    desen: /\b(analitik|metot|metod|method|analytical)\b.*\b(validasyon\w*|validation|transfer\w*)|\b(teknoloji|technology|tech)\s+transfer\w*|\bamv\b/ },
  { kod: 'arge', ad: 'Analitik geliştirme / Ar-Ge', guc: 88,
    desen: /\banaliti[kc]\w*|\banalytical\b|\bar ge\b|\barge\b|\bnitrosamin\w*|\br d\b|\b(metot|metod|method)\s+(gelistirme|development)/ },
  { kod: 'arge', ad: 'Formülasyon / CMC / MS&T', guc: 86,
    desen: /\bcmc\b|\bmsat\b|\bms t\b|\bmanufacturing science\b|\bformulasyon\w*|\bformulation\b/ },
  { kod: 'kalite', ad: 'Kalite kontrol', guc: 85, desen: /\bkalite kontrol\b|\bquality control\b|\bqc\b|\binproses kontrol\b|\bgoods control\b|\bquality operations\b/ },
  { kod: 'ruhsat', ad: 'Ruhsatlandırma', guc: 80, desen: /\bruhsat\w*|\bregulatory\b/ },
  { kod: 'kimyager', ad: 'Laboratuvar / kimyager', guc: 78, desen: /\blaboratu[va]\w*|\blaboratory\b|\bkimyager\w*|\bchemist\b|\banalist\w*|\banalyst\b|\benstrumantal\b|\bkimyasal analiz\w*|\bscientist\b|\bsynthesis\b|\blab technician\b|\blaborant\w*/ },
  { kod: 'kalite', ad: 'Validasyon / kalite güvence', guc: 75, desen: /\bvalidasyon\w*|\bvalidation\b|\bkalite guvence\b|\bquality assurance\b|\bstabilite\b|\bstability\b/ },
];
const DIJITAL = /\blims\b|\bdijital\w*|\bdigital\w*|\byapay zeka\b|\bartificial intelligence\b|\bmachine learning\b|\bai\b|\bveri (analist\w*|bilim\w*)|\bdata (analyst|scientist)\b|\botomasyon\w*|\bautomation\b/;
const SEKTOR = /\bilac\w*|\w*(pharma|farma)\w*|\bkimya\w*|\bchemi\w*|\blaboratu\w*|\blaborator\w*|\bgmp\b|\bkozmetik\b|\bgida\w*/;
const ILAC = /\bilac\w*|\w*(pharma|farma)\w*|\b(viatris|novartis|sandoz|neutec|sanovel|gensenta|pfizer|bayer|sanofi|astrazeneca|roche|gsk|deva|nobel|santa|inke)\b/;
// Elle tutulan "bilinen büyük firma" listesi; resmî İSO 500 listesi değildir.
const BUYUK = /\b(sanovel|neutec|world medicine|bilim ilac|nobel ilac|ilko|polifarma|kocak farma|deva|biofarma|berko|santa farma|gensenta|viatris|novartis|sandoz|pfizer|bayer|sanofi|astrazeneca|roche|gsk|sgs|kalekim|sisecam|tupras|petkim|arcelik|unilever|henkel|basf|eczacibasi|evyap|hayat kimya|organik kimya|betek|akcansa|aselsan|farmasi|eurofins|novartis)\b/;
const ALAN_DISI = /\bsatis\b|\bsales\b|\bsatin alma\b|\bmuhasebe\w*|\bmumessil\w*|\bpazarlama\b|\bmarketing\b|\binsan kaynaklari\b|\bogretmen\w*|\beczaci\b|\bmikrobiyoloji\w*|\bmolekuler\b|\bbiyolog\b/;
const BASKA_SEKTOR = /\btekstil\b|\binsaat\b|\bmetal\b|\botomotiv\b|\bmobilya\b|\bplastik\b/;

const firmaAnahtari = (firma) => sade(firma).split(' ').slice(0, 2).join(' ');
// Mevcut işveren adı kodda durmaz; veritabanında işaretli ilanlardan öğrenilir.
export const isverenFirmasiMi = (firma, ilanlar) => Boolean(firma)
  && ilanlar.some((i) => i.mevcut_isveren && firmaAnahtari(i.firma) === firmaAnahtari(firma));

export function isEslestir(ilan) {
  const baslik = sade(ilan.baslik), metin = sade(ilan.aciklama), firma = sade(ilan.firma), sehir = sade(ilan.sehir);
  const hepsi = `${baslik} ${metin} ${firma}`;
  const dijital = DIJITAL.test(baslik) || DIJITAL.test(metin);
  const buyuk = BUYUK.test(firma);
  const nedenler = [], sorulacak = [];
  const ele = (neden) => ({ uygun: false, puan: null, alan: null, alanKodu: null, dijital, buyuk, nedenler: [neden], sorulacak: [] });

  if (!sehir) sorulacak.push('Konum yazmıyor');
  else if (!/\bistanbul\b/.test(sehir)) {
    if (/uzaktan|remote/.test(sade(ilan.calisma))) sorulacak.push('Uzaktan: şirket İstanbul merkezli mi?');
    else return ele(`Konum İstanbul değil (${ilan.sehir})`);
  }
  const ilac = ILAC.test(firma) || /\bilac\w*|\w*(pharma|farma)\w*/.test(hepsi);
  const sektor = ilac || SEKTOR.test(hepsi);
  if (ALAN_DISI.test(baslik)) return ele('Görev kimyager işi değil');
  if (BASKA_SEKTOR.test(hepsi) && !sektor) return ele('Sektör kimya ya da ilaç değil');
  if (/\bsorumlu mudurluk belgesi\b/.test(metin)) return ele('Sorumlu müdürlük belgesi istiyor');
  if (/\bdoktora (derecesi )?(sart|zorunlu)/.test(metin)) return ele('Doktora şartı var');

  let alan = ALANLAR.find((a) => a.desen.test(baslik));
  let puan = alan?.guc;
  if (alan) nedenler.push(`Görev adı: ${alan.ad}`);
  else if (DIJITAL.test(baslik) && sektor) {
    alan = { kod: 'dijital', ad: 'Laboratuvar dijitalleşmesi / yapay zekâ' };
    puan = 80;
    nedenler.push(`Görev adı: ${alan.ad}`);
  } else {
    alan = ALANLAR.find((a) => a.desen.test(metin));
    if (!alan) return ele('Görev adı aradığımız alanlardan değil');
    puan = alan.guc - 25;
    nedenler.push(`Görev tanımında geçiyor: ${alan.ad}`);
  }
  if (alan !== ALANLAR[0] && ALANLAR[0].desen.test(metin)) { puan += 5; nedenler.push('Görevlerde metot validasyonu ya da transferi var'); }
  if (ilac) { puan += 3; nedenler.push('İlaç sektörü'); }
  else if (sektor) puan -= 15;
  else { puan -= 15; sorulacak.push('Sektör belli değil, kontrol et'); }
  if (dijital) { puan += 5; nedenler.push('Yapay zekâ / dijitalleşme tarafı var'); }
  if (buyuk) { puan += 2; nedenler.push('Bilinen büyük firma'); }
  return { uygun: true, puan: Math.min(100, puan), alan: alan.ad, alanKodu: alan.kod, dijital, buyuk, nedenler, sorulacak };
}

// İlan linkinden kaynak ve kimlik.
export function isLinkiCoz(ham) {
  let u;
  try { u = new URL(String(ham ?? '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const ev = u.hostname.replace(/^(www|tr|m)\./, '');
  if (ev === 'kariyer.net') {
    const no = u.pathname.match(/^\/is-ilani\/.*?(\d{5,})\/?$/)?.[1];
    return no ? { id: `kariyernet-${no}`, kaynak: 'kariyernet', url: `https://www.kariyer.net${u.pathname}` } : null;
  }
  if (ev === 'linkedin.com') {
    const no = u.pathname.match(/\/jobs\/view\/(?:.*-)?(\d{6,})/)?.[1] ?? u.searchParams.get('currentJobId')?.match(/^\d{6,}$/)?.[0];
    return no ? { id: `linkedin-${no}`, kaynak: 'linkedin', url: `https://www.linkedin.com/jobs/view/${no}/` } : null;
  }
  return { id: `firma-${ev}${u.pathname}`.replace(/[^a-z0-9]+/gi, '-').slice(0, 150), kaynak: 'firma', url: u.origin + u.pathname + u.search };
}

// Yayında olduğu son TAZE_GUN içinde görülmüş mü?
export const tazeMi = (ilan, bugun = new Date()) => (bugun - new Date(ilan.son_kontrol)) / 864e5 <= TAZE_GUN;

const li = (kw) => `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(kw)}&geoId=102424322&f_TPR=r604800`;
const kn = (kw) => `https://www.kariyer.net/is-ilanlari?kw=${encodeURIComponent(kw)}`;
export const HAZIR_ARAMALAR = [
  { ad: 'Kalite kontrol', kariyer: kn('ilaç kalite kontrol'), linkedin: li('("quality control" OR "kalite kontrol") AND (ilaç OR pharmaceutical OR kimya OR HPLC)') },
  { ad: 'Ar-Ge, analitik', kariyer: kn('analitik ar-ge ilaç'), linkedin: li('("analytical development" OR "analitik geliştirme" OR "Ar-Ge" OR "R&D") AND (kimyager OR chemist OR HPLC OR ilaç)') },
  { ad: 'Metot validasyonu', kariyer: kn('metot validasyon'), linkedin: li('"method validation" OR "metot validasyonu" OR "analitik validasyon" OR "technology transfer" OR "teknoloji transferi"') },
  { ad: 'Kimyager', kariyer: 'https://www.kariyer.net/is-ilanlari/kimyager', linkedin: li('kimyager OR chemist') },
  { ad: 'Yapay zekâ + kimya', kariyer: kn('yapay zeka kimya'), linkedin: li('(LIMS OR "dijital dönüşüm" OR "yapay zeka" OR "artificial intelligence" OR "data scientist") AND (ilaç OR pharmaceutical OR laboratuvar OR kimya)') },
];
