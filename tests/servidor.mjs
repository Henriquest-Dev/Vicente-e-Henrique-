// Servidor local sem dependências, com os mesmos cabeçalhos de segurança do netlify.toml.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const csp = (await readFile(join(raiz, "netlify.toml"), "utf8")).match(/Content-Security-Policy = "(.*)"/)[1];
const porta = process.env.PORT ?? 4173;

createServer(async (req, res) => {
  const caminho = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\/$/, "/index.html");
  try {
    const corpo = await readFile(join(raiz, caminho));
    res.writeHead(200, { "Content-Type": TIPOS[extname(caminho)] ?? "application/octet-stream", "Content-Security-Policy": csp, "Cache-Control": "no-cache" }).end(corpo);
  } catch {
    res.writeHead(404).end("Não encontrado");
  }
}).listen(porta, "127.0.0.1", () => console.log(`Moz Management em http://localhost:${porta}`));
