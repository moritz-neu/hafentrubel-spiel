// Dienst im Hintergrund der Web-Fassung: haelt das Spiel im Zwischenspeicher, damit es ohne Netz laeuft.
// Die Startseite kommt zuerst aus dem Netz (so kommen neue Fassungen an), alles andere zuerst aus dem
// Zwischenspeicher. Die Dateien des Spiels tragen einen Pruefwert im Namen und aendern sich nie.

const SPEICHER = 'hafen-v1';
const GRUND = ['./', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (ereignis) => {
  ereignis.waitUntil(
    caches
      .open(SPEICHER)
      .then((speicher) => speicher.addAll(GRUND))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (ereignis) => {
  ereignis.waitUntil(
    caches
      .keys()
      .then((namen) => Promise.all(namen.filter((name) => name !== SPEICHER).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

function merke(anfrage, antwort) {
  if (antwort && antwort.ok && antwort.type === 'basic') {
    const kopie = antwort.clone();
    caches.open(SPEICHER).then((speicher) => speicher.put(anfrage, kopie));
  }
  return antwort;
}

self.addEventListener('fetch', (ereignis) => {
  const anfrage = ereignis.request;
  if (anfrage.method !== 'GET' || new URL(anfrage.url).origin !== self.location.origin) return;
  if (anfrage.mode === 'navigate') {
    // Startseite: Netz zuerst, ohne Netz die gemerkte Fassung.
    ereignis.respondWith(
      fetch(anfrage)
        .then((antwort) => merke(anfrage, antwort))
        .catch(() => caches.match(anfrage).then((gemerkt) => gemerkt || caches.match('./'))),
    );
    return;
  }
  ereignis.respondWith(caches.match(anfrage).then((gemerkt) => gemerkt || fetch(anfrage).then((antwort) => merke(anfrage, antwort))));
});
