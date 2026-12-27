// Supabase ile konuşan küçük istemci: e-postayla giriş linki ve veri istekleri.
// Kütüphane kullanılmadı (K-017): yalnızca tarayıcının fetch'i.
import { SUPABASE_URL, SUPABASE_KEY } from './ayarlar.js';

const OTURUM_ANAHTARI = 'kiralik-ev-oturum';
let oturum = null;
try { oturum = JSON.parse(localStorage.getItem(OTURUM_ANAHTARI)); } catch { /* yok say */ }

const simdi = () => Math.floor(Date.now() / 1000);

function oturumuKaydet(veri) {
  oturum = veri;
  if (veri) localStorage.setItem(OTURUM_ANAHTARI, JSON.stringify(veri));
  else localStorage.removeItem(OTURUM_ANAHTARI);
}

function epostaCoz(token) {
  try {
    const govde = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(govde)))).email ?? null;
  } catch {
    return null;
  }
}

// E-postadaki linke tıklanınca Supabase adres çubuğuna #access_token=... ekler.
// Uygulama açılırken bunu okuyup oturumu kaydeder ve adresi temizler.
// Dönüş: null (link yok), { tamam: true } ya da { hata: '...' }.
export function linktenOturumAl() {
  const hash = location.hash.slice(1);
  if (!/(^|&)(access_token|error)=/.test(hash)) return null;
  const p = new URLSearchParams(hash);
  history.replaceState(null, '', `${location.pathname}#/`);
  if (p.get('error')) return { hata: p.get('error_description') || p.get('error') };
  const erisim = p.get('access_token');
  oturumuKaydet({
    access_token: erisim,
    refresh_token: p.get('refresh_token'),
    expires_at: Number(p.get('expires_at')) || simdi() + Number(p.get('expires_in') || 3600),
    email: epostaCoz(erisim),
  });
  return { tamam: true };
}

// Yerel deneme modu: yalnızca bu bilgisayarda (localhost) ve adres "?deneme" ile açılınca.
// Ekranı gerçek veriye dokunmadan, eski yerel ilanlarla görmek içindir; canlı sitede çalışmaz.
const DENEME = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('deneme');

export const girisliMi = () => DENEME || Boolean(oturum?.refresh_token);
export const kullaniciEposta = () => (DENEME ? 'deneme modu' : oturum?.email ?? null);

let denemeVerisi = null, denemeIsleri = null;
async function denemeDb(yol, { method = 'GET', govde } = {}) {
  // Deneme: 'yeni gelmiş' ilanları getiren tek bir kontrol kaydı
  if (yol.startsWith('kontroller') && method === 'GET') {
    return [{ zaman: new Date(Date.now() + 1000).toISOString(), eposta_sayisi: 2, yeni_ilan: 4, uygun_yeni_ilan: 4, ozet_gonderildi: true }];
  }
  if (yol.startsWith('is_ilanlari')) {
    const bugun = new Date().toISOString().slice(0, 10);
    const ornek = (id, baslik, firma, ek = {}) => ({ id, baslik, firma, kaynak: 'kariyernet', url: 'https://www.kariyer.net/', sehir: 'İstanbul(Avr.)', tarih: bugun, son_kontrol: bugun, durum: 'yeni', mevcut_isveren: false, ...ek });
    denemeIsleri ??= [
      ornek('d1', 'Analitik Metod Validasyon Uzmanı', 'Örnek İlaç'), ornek('d2', 'Kalite Kontrol Uzmanı', 'Deneme Farma'),
      ornek('d3', 'Yapay Zeka Uzmanı', 'Örnek Kimya'), ornek('d4', 'Grafik Tasarım Uzmanı', 'Örnek Kimya'),
      ornek('d5', 'Kalite Kontrol Uzmanı', 'Örnek İşveren İlaç', { mevcut_isveren: true }), ornek('d6', 'Kimyager', 'Eski Kozmetik', { son_kontrol: '2026-01-01' }),
    ];
    const isId = decodeURIComponent((yol.match(/id=eq\.([^&]+)/) ?? [])[1] ?? '');
    if (method === 'POST') denemeIsleri = [...denemeIsleri, govde];
    if (method === 'PATCH') denemeIsleri = denemeIsleri.map((i) => (i.id === isId ? { ...i, ...govde } : i));
    return denemeIsleri.filter((i) => i.durum !== 'kalkti');
  }
  if (!yol.startsWith('ilanlar')) return method === 'GET' ? [] : [govde];
  if (!denemeVerisi) {
    const veri = await (await fetch('/yerel-veri/ilanlar.json')).json();
    const simdi = Date.now();
    // İlk birkaç uygun ilanı "yeni gelmiş" gibi göster.
    let n = 0;
    denemeVerisi = veri.map((i) => ({ ...i, eklenme: i.uygun_mu && n++ < 4 ? new Date(simdi).toISOString() : '2026-12-01T00:00:00Z' }));
  }
  const id = decodeURIComponent((yol.match(/id=eq\.([^&]+)/) ?? [])[1] ?? '');
  if (method === 'PATCH') {
    denemeVerisi = denemeVerisi.map((i) => (i.id === id ? { ...i, ...govde } : i));
    return denemeVerisi.filter((i) => i.id === id);
  }
  if (id) return denemeVerisi.filter((i) => i.id === id);
  if (method === 'POST') { denemeVerisi = [...denemeVerisi, { begeni_ben: null, begeni_deniz: null, eklenme: new Date().toISOString(), ...govde }]; return [govde]; }
  const offset = Number((yol.match(/offset=(\d+)/) ?? [])[1] ?? 0);
  return denemeVerisi.slice(offset, offset + 1000);
}

async function authIstek(yol, govde) {
  const yanit = await fetch(`${SUPABASE_URL}/auth/v1/${yol}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(govde),
  });
  const veri = await yanit.json().catch(() => ({}));
  if (!yanit.ok) throw new Error(veri.msg || veri.error_description || veri.message || `Hata ${yanit.status}`);
  return veri;
}

// Yalnızca davet edilmiş (kayıtlı) e-postalara link gider; yeni hesap açılmaz.
export async function girisLinkiGonder(eposta) {
  const donus = encodeURIComponent(`${location.origin}${location.pathname}`);
  await authIstek(`otp?redirect_to=${donus}`, { email: eposta, create_user: false });
}

// E-postadaki kodla giriş. iPhone'da ana ekrandan açılan uygulama Safari'yle
// oturumu paylaşmadığı için link orada işe yaramaz; kod her yerde çalışır.
export async function kodlaGiris(eposta, kod) {
  const v = await authIstek('verify', { type: 'email', email: eposta, token: kod });
  oturumuKaydet({
    access_token: v.access_token,
    refresh_token: v.refresh_token,
    expires_at: v.expires_at ?? simdi() + v.expires_in,
    email: v.user?.email ?? epostaCoz(v.access_token),
  });
}

async function gecerliToken() {
  if (!oturum) throw new GirisGerekli();
  if (oturum.expires_at - 60 > simdi()) return oturum.access_token;
  try {
    const v = await authIstek('token?grant_type=refresh_token', { refresh_token: oturum.refresh_token });
    oturumuKaydet({
      access_token: v.access_token,
      refresh_token: v.refresh_token,
      expires_at: v.expires_at ?? simdi() + v.expires_in,
      email: v.user?.email ?? epostaCoz(v.access_token),
    });
    return oturum.access_token;
  } catch {
    oturumuKaydet(null);
    throw new GirisGerekli();
  }
}

export function cikisYap() {
  const token = oturum?.access_token;
  oturumuKaydet(null);
  if (token) {
    fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    }).catch(() => {});
  }
}

export class GirisGerekli extends Error {
  constructor() { super('Giriş gerekli'); }
}

// Veritabanı isteği. yol örn. "ilanlar?select=*". Dönüş: JSON (ya da null).
export async function db(yol, { method = 'GET', govde, prefer } = {}) {
  if (DENEME) return denemeDb(yol, { method, govde });
  const token = await gecerliToken();
  const basliklar = { apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` };
  if (govde !== undefined) basliklar['Content-Type'] = 'application/json';
  if (prefer) basliklar.Prefer = prefer;
  const yanit = await fetch(`${SUPABASE_URL}/rest/v1/${yol}`, {
    method, headers: basliklar, body: govde === undefined ? undefined : JSON.stringify(govde),
  });
  if (yanit.status === 401) { oturumuKaydet(null); throw new GirisGerekli(); }
  const metin = await yanit.text();
  const veri = metin ? JSON.parse(metin) : null;
  if (!yanit.ok) throw new Error(veri?.message || `Veritabanı hatası ${yanit.status}`);
  return veri;
}
