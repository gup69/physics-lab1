const CACHE_NAME = 'physics-lab-v3';

// 1. Сразу переводим новый Service Worker в стадию ожидания -> активации
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

// 2. Удаляем ВСЕ старые кэши у всех пользователей и берём под контроль открытые вкладки
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 3. Стратегия «сначала сеть, при обрыве связи — кэш» только для файлов портала
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Внешние запросы (счётчик посещений, ИИ-сервисы и т.д.) не кэшируем
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
