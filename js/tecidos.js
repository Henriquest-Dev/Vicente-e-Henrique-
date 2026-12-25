// Capulanas: cada objectivo tem um tecido, e o tecido vai ganhando cor à medida que o dinheiro entra.
import { html, cru } from "./ui.js";

const A = "#2b3a8c", V = "#d8412f", Y = "#f4b62c", F = "#12382b", L = "#c4f06a", B = "#fff8ea", R = "#7c1f4f", G = "#1a8050", O = "#ee7d2b";
const p = (w, h, fundo, dentro) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${fundo}"/>${dentro}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27")}")`;
};
const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const l = (d, f) => `<path d="${d}" fill="${f}"/>`;
const t = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;

export const TECIDOS = [
  { nome: "Sóis", img: p(56, 56, A, c(28, 28, 22, Y) + c(28, 28, 16, A) + c(28, 28, 11, V) + c(28, 28, 5, B) + [[0, 0], [56, 0], [0, 56], [56, 56]].map(([x, y]) => c(x, y, 9, V) + c(x, y, 4, Y)).join("")) },
  { nome: "Losangos", img: p(48, 48, V, l("M24 0 48 24 24 48 0 24Z", Y) + l("M24 9 39 24 24 39 9 24Z", F) + l("M24 17 31 24 24 31 17 24Z", B) + [[0, 0], [48, 0], [0, 48], [48, 48]].map(([x, y]) => c(x, y, 5, B)).join("")) },
  { nome: "Folhas", img: p(56, 56, G, l("M4 28C4 12 16 4 28 4 28 20 20 28 4 28Z", L) + l("M52 28C52 44 40 52 28 52 28 36 36 28 52 28Z", L) + l("M28 28C28 40 20 50 4 52 6 38 14 28 28 28Z", Y) + l("M28 28C28 16 36 6 52 4 50 18 42 28 28 28Z", Y) + t("M4 28 28 4M52 28 28 52M28 28 4 52M28 28 52 4", F, 1.6)) },
  { nome: "Ondas", img: p(48, 48, Y, [-48, 0, 48].map((y) => t(`M-24 ${y} 0 ${y + 20} 24 ${y} 48 ${y + 20} 72 ${y}`, A, 8) + t(`M-24 ${y + 24} 0 ${y + 44} 24 ${y + 24} 48 ${y + 44} 72 ${y + 24}`, V, 8) + t(`M-24 ${y + 12} 0 ${y + 32} 24 ${y + 12} 48 ${y + 32} 72 ${y + 12}M-24 ${y + 36} 0 ${y + 56} 24 ${y + 36} 48 ${y + 56} 72 ${y + 36}`, B, 2.4)).join("")) },
  { nome: "Búzios", img: p(52, 52, F, [[13, 13], [39, 39]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="11.5" fill="${B}"/>` + t(`M${x} ${y - 8}V${y + 8}`, F, 2) + t(`M${x - 3} ${y - 4}h6M${x - 3} ${y}h6M${x - 3} ${y + 4}h6`, F, 1.4)).join("") + [[39, 13], [13, 39]].map(([x, y]) => c(x, y, 9, L) + c(x, y, 5, F) + c(x, y, 2, L)).join("")) },
  { nome: "Leques", img: p(48, 48, R, [[24, 48], [0, 24], [48, 24], [24, 0]].map(([x, y]) => c(x, y, 23, O) + c(x, y, 18, R) + c(x, y, 13, B) + c(x, y, 8, V)).join("")) },
];

/** Faixa de tecido: colorida até `pct`, por tecer no resto. */
export const faixa = (tecido, pct, classe = "") =>
  html`<div class="faixa ${classe}" style="--tecido:${cru(TECIDOS[tecido].img.replace(/"/g, "&quot;"))};--pct:${pct.toFixed(2)}%" aria-hidden="true"><i></i></div>`;
