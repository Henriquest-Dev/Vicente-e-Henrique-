import { html, icone, marca } from "../ui.js";
import { faixa } from "../tecidos.js";
import { e } from "../estado.js";

const senha = (nome, rotulo, auto) => html`<label class="campo"><span>${rotulo}</span><input type="password" name="${nome}" required minlength="${auto === "new-password" ? 8 : 1}" autocomplete="${auto}"></label>`;
const email = html`<label class="campo"><span>Email</span><input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="nome@exemplo.com"></label>`;

const FORMAS = {
  entrar: () => html`<h2>Entrar</h2>${email}${senha("senha", "Palavra-passe", "current-password")}<button class="botao largo" type="submit">Entrar</button>
    <p class="troca"><button type="button" data-accao="forma" data-valor="recuperar">Esqueci-me da palavra-passe</button></p>
    ${e.pedidosAbertos && html`<p class="troca">Ainda não tens conta? <button type="button" data-accao="forma" data-valor="pedir">Pedir acesso</button></p>`}`,
  pedir: () => html`<h2>Pedir acesso</h2><p class="texto">Um administrador aprova o teu pedido antes de poderes entrar.</p>
    <label class="campo"><span>Nome</span><input name="nome" required maxlength="80" autocomplete="name"></label>${email}${!e.api.demo && senha("senha", "Palavra-passe (8 caracteres ou mais)", "new-password")}
    <button class="botao largo" type="submit">Pedir acesso</button><p class="troca">Já tens conta? <button type="button" data-accao="forma" data-valor="entrar">Entrar</button></p>`,
  recuperar: () => html`<h2>Recuperar a palavra-passe</h2><p class="texto">Enviamos-te uma ligação para escolheres uma nova.</p>${email}<button class="botao largo" type="submit">Enviar ligação</button>
    <p class="troca"><button type="button" data-accao="forma" data-valor="entrar">Voltar a entrar</button></p>`,
  nova: () => html`<h2>Escolhe uma palavra-passe nova</h2>${senha("senha", "Palavra-passe nova (8 caracteres ou mais)", "new-password")}<button class="botao largo" type="submit">Guardar palavra-passe</button>`,
  demo: () => html`<h2>Experimenta</h2><p class="texto">Modo demonstração, com dados fictícios guardados só neste dispositivo.</p>
    <button type="button" class="botao largo" data-accao="entrar-demo" data-valor="helena@exemplo.mz">${icone("contas", 18)}Entrar como USER</button>
    <button type="button" class="botao claro largo" data-accao="entrar-demo" data-valor="admin@exemplo.mz">${icone("escudo", 18)}Entrar como SUPER ADMIN</button>
    ${e.pedidosAbertos && html`<p class="troca">Ou <button type="button" data-accao="forma" data-valor="pedir">faz um pedido de acesso</button></p>`}`,
};

const moldura = (dentro) => html`<main class="entrada" id="vista" tabindex="-1">
  <section class="pano">${faixa(0, 100, "t1")}${faixa(3, 100, "t2")}${faixa(4, 100, "t3")}
    <div class="frase-pano"><p class="nome-marca">${marca(40)}Moz Management</p><h1>O teu dinheiro, bem arrumado.</h1><p>Rendimentos, despesas, contas e objectivos no mesmo sítio.</p></div></section>
  <section class="porta">${dentro}</section></main>`;

export const entrada = (forma) => {
  if (e.api.demo && forma === "entrar") forma = "demo";
  return moldura(html`<form id="form-entrada" data-forma="${forma}">${FORMAS[forma]()}</form>`);
};
export const recado = (titulo, texto, botoes) => moldura(html`<div class="recado"><h2>${titulo}</h2><p class="texto">${texto}</p>${botoes}</div>`);

export function espera() {
  const T = {
    pendente: ["O teu pedido foi enviado", "Assim que um administrador o aprovar, podes começar a usar o Moz Management."],
    rejeitado: ["O pedido não foi aprovado", "Se achas que foi engano, fala com quem gere a aplicação."],
    inactivo: ["A tua conta está desactivada", "Os teus dados continuam guardados. Fala com quem gere a aplicação para a reactivar."],
  }[e.perfil.estado];
  return recado(T[0], T[1], html`<button type="button" class="botao largo" data-accao="verificar">Verificar outra vez</button><button type="button" class="botao claro largo" data-accao="sair">Sair</button>`);
}
