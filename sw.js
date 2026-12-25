// Guarda a aplicação (não os dados) para abrir sem internet.
// Rede primeiro: com internet vês sempre a versão mais recente; sem ela, a última que abriste.
const CACHE = "moz-v1";
const BASE = [
  "./", "manifest.webmanifest", "css/app.css", "fonts/bricolage.woff2", "fonts/jakarta.woff2", "vendor/supabase.js",
  "icons/icon.svg", "icons/icon-192.png",
  ...["app", "calculos", "config", "dados-demo", "dados-supabase", "dominio", "estado", "formato", "formularios", "icones", "quadro", "tecidos", "ui", "vistas/admin", "vistas/entrada", "vistas/financas", "vistas/relatorios"].map((f) => `js/${f}.js`),
  ...["absa", "bci", "bim", "emola", "mkesh", "moza", "mpesa", "standard"].map((f) => `marcas/${f}.png`),
];

self.addEventListener("install", (ev) => ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (ev) =>
  ev.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("moz-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())),
);
self.addEventListener("fetch", (ev) => {
  const { request } = ev;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return; // o Supabase nunca passa por aqui
  const chave = request.mode === "navigate" ? "./" : request;
  ev.respondWith(
    fetch(request)
      .then((r) => {
        if (r.ok && !r.redirected) {
          const copia = r.clone();
          ev.waitUntil(caches.open(CACHE).then((c) => c.put(chave, copia)));
        }
        return r;
      })
      .catch(async () => (await caches.match(chave)) ?? Response.error()),
  );
});
