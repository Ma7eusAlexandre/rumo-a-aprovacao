/* Funciona sem internet: guarda os arquivos do app. Busca a versão nova primeiro (para as atualizações
   chegarem logo) e, se estiver sem internet, usa a cópia guardada. */
const CACHE = 'rumo-v10';   // aumente a cada atualização
const ARQUIVOS = ['./', 'index.html', 'css/estilo.css', 'js/editais.js', 'js/comparar.js', 'js/dados.js', 'js/firebase-config.js', 'js/nuvem.js', 'js/app.js', 'js/fundo.js',
  'img/fundo-soldado.webp', 'img/icone-192.png', 'img/icone-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === location.origin;
  if (!mesmoSite && !url.host.includes('fonts.')) return;   // Firebase/Google nunca passam pelo cache   // a nuvem (Supabase) nunca passa pelo cache
  // arquivos do próprio site: sempre pergunta ao servidor se mudou (não usa a cópia de 10 min do navegador)
  e.respondWith(fetch(req, mesmoSite ? { cache: 'no-cache' } : undefined).then(resp => {
    if (resp.ok || resp.type === 'opaque') { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
    return resp;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
