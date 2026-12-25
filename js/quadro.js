// Arrastar cartões entre colunas, com rato, dedo (toque longo) ou teclado (menu «Mover»).

const FOLGA = 6; // px antes de contar como arrasto
const TOQUE_LONGO = 230; // ms

/** `raiz` contém [data-coluna] e [data-cartao]. Chama `aoMover(id, coluna)`. Ligar uma só vez. */
export function ligarQuadro(raiz, aoMover) {
  let g = null; // gesto em curso
  let engolirClique = false;

  const colunaEm = (x, y) => {
    const c = document.elementFromPoint(x, y)?.closest("[data-coluna]");
    return c && !c.hasAttribute("data-so-saida") && c.dataset.coluna !== g.origem ? c : null;
  };

  function levantar() {
    const r = g.cartao.getBoundingClientRect();
    g.activo = true;
    g.dx = g.x - r.left;
    g.dy = g.y - r.top;
    g.fantasma = g.cartao.cloneNode(true);
    g.fantasma.classList.add("fantasma");
    g.fantasma.removeAttribute("data-cartao");
    g.fantasma.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    g.fantasma.style.width = `${r.width}px`;
    document.body.append(g.fantasma);
    g.cartao.classList.add("levantado");
    g.quadro.classList.add("a-arrastar");
    navigator.vibrate?.(12);
    seguir();
    g.quadro.querySelectorAll("[data-coluna]").forEach((c) => c.toggleAttribute("data-destino", c.dataset.coluna !== g.origem && !c.hasAttribute("data-so-saida")));
    ciclo();
  }
  function seguir() {
    g.fantasma.style.transform = `translate(${g.x - g.dx}px, ${g.y - g.dy}px) rotate(1.5deg)`;
    const alvo = colunaEm(g.x, g.y);
    if (alvo === g.alvo) return;
    g.alvo?.classList.remove("alvo");
    alvo?.classList.add("alvo");
    g.alvo = alvo;
  }
  // desliza o quadro (e a página) quando o cartão chega à borda
  function ciclo() {
    if (!g?.activo) return;
    const b = 56;
    const r = g.quadro.getBoundingClientRect();
    const passo = (v, min, max) => (v < min + b ? -(min + b - v) : v > max - b ? v - max + b : 0) / 5;
    const sx = passo(g.x, Math.max(0, r.left), Math.min(innerWidth, r.right));
    const sy = passo(g.y, 0, innerHeight);
    if (sx) g.quadro.scrollLeft += sx;
    if (sy) scrollBy(0, sy);
    if (sx || sy) seguir();
    requestAnimationFrame(ciclo);
  }
  function largar(mover) {
    if (!g) return;
    const { activo, alvo, cartao, fantasma, quadro, espera } = g;
    clearTimeout(espera);
    g = null;
    if (!activo) return;
    engolirClique = true;
    setTimeout(() => (engolirClique = false), 0);
    fantasma.remove();
    cartao.classList.remove("levantado");
    quadro.classList.remove("a-arrastar");
    quadro.querySelectorAll("[data-destino]").forEach((c) => c.removeAttribute("data-destino"));
    alvo?.classList.remove("alvo");
    if (mover && alvo) aoMover(cartao.dataset.cartao, alvo.dataset.coluna);
  }

  raiz.addEventListener("pointerdown", (e) => {
    const cartao = e.target.closest("[data-cartao]");
    if (!cartao || e.button !== 0 || g || e.target.closest("select, a, input, button:not(.abrir)")) return;
    g = { cartao, quadro: cartao.closest(".quadro"), origem: cartao.closest("[data-coluna]").dataset.coluna, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, ponteiro: e.pointerId, rato: e.pointerType === "mouse" };
    if (!g.rato) g.espera = setTimeout(() => g && levantar(), TOQUE_LONGO);
  });
  document.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.ponteiro) return;
    g.x = e.clientX;
    g.y = e.clientY;
    if (g.activo) return seguir();
    if (Math.hypot(g.x - g.x0, g.y - g.y0) < FOLGA) return;
    if (g.rato) levantar();
    else largar(false); // o dedo mexeu-se antes do tempo: é a página a deslizar
  });
  document.addEventListener("pointerup", (e) => g && e.pointerId === g.ponteiro && largar(true));
  document.addEventListener("pointercancel", (e) => g && e.pointerId === g.ponteiro && largar(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && g?.activo && largar(false));
  document.addEventListener("touchmove", (e) => g?.activo && e.preventDefault(), { passive: false });
  raiz.addEventListener("contextmenu", (e) => g && !g.rato && e.preventDefault());
  raiz.addEventListener("dragstart", (e) => e.target.closest?.("[data-cartao]") && e.preventDefault());
  raiz.addEventListener("click", (e) => engolirClique && (e.stopPropagation(), e.preventDefault()), true);
}
