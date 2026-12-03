const APP_SCOPE_KEY = new URL(self.registration.scope).pathname
  .replace(/^\/|\/$/g, '')
  .replace(/[^a-zA-Z0-9_-]+/g, '_') || 'root';
const CACHE_PREFIX = `floraura-${APP_SCOPE_KEY}-`;
const CACHE_NAME = `${CACHE_PREFIX}v1.0.51`;
const LEGACY_CACHES = [
  'floraura-v1.0.0',
  'floraura-v1.0.1',
  'floraura-v1.0.2',
  'floraura-v1.0.3',
  'floraura-v1.0.4',
  'floraura-v1.0.5',
  'floraura-v1.0.6',
  'floraura-v1.0.7',
  'floraura-v1.0.8',
  'floraura-v1.0.9',
  'floraura-v1.0.10',
  'floraura-v1.0.47',
  'floraura-v1.0.48',
  'floraura-v1.0.49',
  'floraura-v1.0.50'
];
const appAsset = (path) => new URL(path, self.registration.scope).href;
const ASSETS_TO_CACHE = [
  'index.html',
  'pages/offline.html',
  'assets/css/styles.css',
  'assets/images/logo.svg',
  'assets/images/icons/icon.svg',
  'assets/images/plant-placeholder.svg',
  'assets/images/icons/icon-192x192.png',
  'assets/images/icons/icon-512x512.png',
  'assets/images/welcome-flowers.jpg',
  'assets/js/app.js',
  'assets/js/firebase.js',
  'assets/js/db.js',
  'assets/js/modules/authentication.js',
  'assets/js/modules/UI.js',
  'assets/js/modules/catalog.js',
  'assets/js/modules/catalog-data.js',
  'assets/js/modules/plant-images.js',
  'assets/js/modules/home-features.js',
  'assets/js/modules/backup.js',
  'assets/js/modules/api.js',
  'manifest.json',
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js',
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js'
].map(appAsset);

// Instalação do Service Worker e Caching dos Ficheiros
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[FloraAura SW] A guardar recursos estáticos no cache...');
      return Promise.all(
        ASSETS_TO_CACHE.map((url) => cache.add(url).catch((error) => {
          console.warn('[FloraAura SW] Não foi possível guardar no precache:', url, error);
        }))
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const appClient = clients.find((client) => client.url.startsWith(self.registration.scope));
      if (appClient) {
        return appClient.focus();
      }
      return self.clients.openWindow(appAsset('index.html'));
    })
  );
});

// Ativação e limpeza de Caches Antigos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if ((key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) || LEGACY_CACHES.includes(key)) {
            console.log('[FloraAura SW] A remover cache antigo:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Estratégia de Pedidos: Tenta Rede, com Fallback para Cache e Página Offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  const isAppAsset = requestUrl.origin === self.location.origin
    && requestUrl.href.startsWith(self.registration.scope);
  const isPlantPhoto = requestUrl.origin === 'https://images.unsplash.com';
  const isFirebaseSdk = requestUrl.origin === 'https://www.gstatic.com'
    && requestUrl.pathname.startsWith('/firebasejs/13.4.0/');
  if (!isAppAsset && !isPlantPhoto && !isFirebaseSdk) return;

  const networkResponse = fetch(event.request);
  const cacheUpdate = networkResponse
    .then((response) => {
      if (response.status === 200 || response.type === 'opaque') {
        return caches.open(CACHE_NAME)
          .then((cache) => cache.put(event.request, response.clone()))
          .catch((error) => console.error('[FloraAura SW] Não foi possível guardar a resposta no cache:', error));
      }
    }, () => undefined);

  event.waitUntil(cacheUpdate);
  event.respondWith(
    networkResponse.catch(async () => {
      const cachedResponse = await caches.match(event.request);
      if (cachedResponse) {
        return cachedResponse;
      }
      // Se for uma navegação HTML e falhar, exibe a página offline
      if (event.request.mode === 'navigate') {
        const offlineResponse = await caches.match(appAsset('pages/offline.html'));
        return offlineResponse || Response.error();
      }
      return Response.error();
    })
  );
});