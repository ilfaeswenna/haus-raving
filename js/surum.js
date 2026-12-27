// Otomatik güncelleme (K-040): yayındaki sürüm değiştiyse dosyaları tazeleyip sayfayı yeniler.
// surum.json yayınlanırken üretilir (scripts/pages-yayinla.mjs); yerelde yoktur, o zaman hiçbir şey yapmaz.
const ANAHTAR = 'kiralik-ev-surum';
let calisiyor = false;

export async function guncellemeyeBak() {
  if (calisiyor || !navigator.onLine) return;
  const odak = document.activeElement;
  if (odak && /INPUT|TEXTAREA|SELECT/.test(odak.tagName)) return; // yazı yazılırken yenilenmez
  calisiyor = true;
  try {
    const yanit = await fetch(`surum.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!yanit.ok) return;
    const { surum, dosyalar } = await yanit.json();
    if (!surum || localStorage.getItem(ANAHTAR) === surum) return;
    // Telefonun sakladığı eski kopyaların yerine yenileri alınır; biri bile alınamazsa sonra denenir.
    const sonuc = await Promise.all(dosyalar.map((d) => fetch(d, { cache: 'reload' })));
    if (sonuc.some((y) => !y.ok)) return;
    if ([...document.querySelectorAll('textarea')].some((t) => t.value !== t.defaultValue)) return; // kaydedilmemiş yazı var
    localStorage.setItem(ANAHTAR, surum); // önce yazılır ki yenileme döngüye girmesin
    location.reload();
  } catch { /* bağlantı yok: sonraki açılışta */ } finally { calisiyor = false; }
}

guncellemeyeBak();
document.addEventListener('visibilitychange', () => { if (!document.hidden) guncellemeyeBak(); });
setInterval(guncellemeyeBak, 10 * 60 * 1000);
