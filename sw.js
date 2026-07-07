// Nombre del almacenamiento en caché local para la aplicación de Registro
const CACHE_NAME = 'utsp-vigo-registros-v1';

// Recursos y librerías CDN externas que se guardarán localmente para el modo offline
// Eliminamos rutas con puntos absolutos para evitar problemas de subcarpetas en GitHub Pages
const ASSETS_TO_CACHE = [
  'index.html',
  'manifest.json',
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@latest',
  'https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

// Evento de instalación: descarga y guarda de forma segura los recursos necesarios
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('PWA: Descargando recursos principales...');
        // Usamos un mapeo individual para evitar que un fallo en un CDN externo bloquee toda la instalación de la app
        return Promise.allSettled(
          ASSETS_TO_CACHE.map(asset => {
            return cache.add(asset).catch(err => {
              console.warn(`PWA: No se pudo precargar en caché el recurso: ${asset}`, err);
            });
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

// Evento de activación: limpia cachés antiguas de versiones anteriores para evitar conflictos
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('PWA: Eliminando caché obsoleta antigua:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Evento fetch: intercepta las peticiones de red y sirve los archivos desde la caché local si está disponible
self.addEventListener('fetch', (event) => {
  // Solo interceptar peticiones de protocolo HTTP/HTTPS (ignorar extensiones, etc.)
  if (!event.request.url.startsWith('http')) return;

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request);
      }).catch(() => {
        if (event.request.mode === 'navigate') {
          return caches.match('index.html');
        }
      })
  );
});