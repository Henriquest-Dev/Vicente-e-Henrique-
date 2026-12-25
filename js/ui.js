// Peças de interface: HTML seguro, ícones, avisos e folhas (diálogos).
import { ICONES } from "./icones.js";

class Seguro {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
export const cru = (s) => new Seguro(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const valor = (v) => (v == null || v === false || v === true ? "" : Array.isArray(v) ? v.map(valor).join("") : v instanceof Seguro ? v.s : esc(v));
/** Tudo o que entra em ${} é escapado, excepto outros html`` e listas deles. */
export const html = (partes, ...vs) => new Seguro(partes.reduce((s, p, i) => s + valor(vs[i - 1]) + p));

export const icone = (nome, tam = 20) =>
  cru(`<svg class="ic" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] ?? ""}</svg>`);

/** Marca: dois postes e uma moeda entre eles, um M. */
export const marca = (tam = 36) =>
  cru(`<svg width="${tam}" height="${tam}" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="11" fill="#12382b"/><rect x="7.5" y="9" width="5" height="18" rx="2.5" fill="#c4f06a"/><rect x="23.5" y="9" width="5" height="18" rx="2.5" fill="#c4f06a"/><circle cx="18" cy="16" r="4.2" fill="#fff"/></svg>`);

export const vazio = (texto, botao) => html`<div class="vazio"><p>${texto}</p>${botao}</div>`;

export const segmentos = (nome, opcoes, actual, accao) => html`<div class="segmentos" role="group" aria-label="${nome}">
  ${opcoes.map(([v, r, ic]) => html`<button type="button" id="seg-${accao}-${v}" data-accao="${accao}" data-valor="${v}" aria-pressed="${String(v === actual)}">${ic && icone(ic, 17)}${r}</button>`)}
</div>`;

// ── Avisos ──
let relogio;
export function aviso(texto, { desfazer, erro } = {}) {
  const el = document.getElementById("aviso");
  clearTimeout(relogio);
  // popover: fica por cima dos diálogos abertos
  if (el.matches(":popover-open")) el.hidePopover();
  el.className = erro ? "erro" : "";
  el.innerHTML = html`${icone(erro ? "alerta" : "check", 18)}<span>${texto}</span>${desfazer && html`<button type="button">Anular</button>`}`;
  const fechar = () => el.matches(":popover-open") && el.hidePopover();
  if (desfazer) el.querySelector("button").onclick = () => (fechar(), desfazer());
  el.showPopover?.();
  relogio = setTimeout(fechar, desfazer || erro ? 7000 : 3200);
}

// ── Folha: diálogo ao centro no computador, a subir de baixo no telemóvel ──
export function folha({ titulo, corpo, aoEnviar, aoAbrir, accoes = {} }) {
  const dlg = document.createElement("dialog");
  dlg.className = "folha";
  dlg.setAttribute("aria-labelledby", "folha-titulo");
  dlg.innerHTML = html`<form method="dialog" novalidate>
    <header><h2 id="folha-titulo">${titulo}</h2><button type="button" class="redondo" data-fechar aria-label="Fechar">${icone("fechar")}</button></header>
    ${corpo}
  </form>`;
  const form = dlg.querySelector("form");
  const fechar = () => dlg.close();
  dlg.addEventListener("close", () => dlg.remove());
  // só fecha se o toque começou e acabou no fundo (não ao seleccionar texto para fora)
  let noFundo = false;
  dlg.addEventListener("pointerdown", (e) => (noFundo = e.target === dlg));
  dlg.addEventListener("click", (e) => {
    if ((e.target === dlg && noFundo) || e.target.closest("[data-fechar]")) return fechar();
    const b = e.target.closest("[data-folha]");
    if (b) accoes[b.dataset.folha]?.(b, { form, fechar });
  });
  form.addEventListener("input", (e) => e.target.setCustomValidity?.(""));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!aoEnviar) return fechar();
    if (!form.reportValidity()) return;
    const botao = form.querySelector("[type=submit]");
    botao.disabled = true;
    try {
      if ((await aoEnviar(Object.fromEntries(new FormData(form)), form)) !== false) fechar();
    } catch (erro) {
      aviso(erro.message, { erro: true });
    } finally {
      botao.disabled = false;
    }
  });
  document.body.append(dlg);
  dlg.showModal();
  aoAbrir?.(form, fechar);
  return { fechar, form };
}

export const confirmar = ({ titulo, texto, botao }) =>
  new Promise((ok) => {
    let sim = false;
    const f = folha({
      titulo,
      corpo: html`<p class="texto">${texto}</p><footer><button type="button" class="botao claro" data-fechar>Cancelar</button><button type="submit" class="botao perigo">${botao}</button></footer>`,
      aoEnviar: () => void (sim = true),
    });
    f.form.parentElement.addEventListener("close", () => ok(sim));
  });

/** Marca o campo com uma mensagem e devolve false, para travar o envio. */
export function campoErrado(form, nome, mensagem) {
  form.elements[nome].setCustomValidity(mensagem);
  form.reportValidity();
  return false;
}

export function descarregar(nome, texto) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
