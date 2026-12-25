import { html, icone, folha } from "../ui.js";
import { ESTADOS_ACESSO, ROLES } from "../dominio.js";
import { iniciais, dataRelativa } from "../formato.js";
import { cabecalho, quadro, mover } from "./financas.js";
import { e } from "../estado.js";

const dia = (iso) => dataRelativa(new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Maputo" }).format(new Date(iso)));

const cartao = (p) => {
  const eu = p.id === e.perfil.id;
  return html`<article class="cartao pessoa" ${!eu && html`data-cartao="${p.id}"`}>
    <div class="cartao-topo"><span class="avatar">${iniciais(p.nome)}</span><div class="quem"><button type="button" class="abrir" data-accao="abrir-pessoa" data-id="${p.id}">${p.nome}</button><small>${p.email}</small></div>${!eu && mover("mover-pessoa", p.id, p.nome, ESTADOS_ACESSO, p.estado)}</div>
    <footer><span>${p.estado === "pendente" ? "Pediu" : "Entrou"} ${dia(p.criado_em).toLowerCase()}</span>${p.role === "SUPER_ADMIN" && html`<span class="etiqueta admin">${icone("escudo", 14)}SUPER ADMIN</span>`}</footer>
    ${p.estado === "pendente" && html`<div class="dois"><button type="button" class="botao claro peq" data-accao="rejeitar" data-id="${p.id}">Rejeitar</button><button type="button" class="botao peq" data-accao="aprovar" data-id="${p.id}">Aprovar</button></div>`}</article>`;
};

export function utilizadores() {
  const n = e.perfis.filter((p) => p.estado === "pendente").length;
  const lista = [...e.perfis].sort((a, b) => b.criado_em.localeCompare(a.criado_em));
  return html`${cabecalho("Utilizadores", null, n === 0 ? "Nenhum pedido à espera de resposta" : n === 1 ? "1 pedido à espera de resposta" : `${n} pedidos à espera de resposta`)}
  ${quadro(ESTADOS_ACESSO, lista, cartao)}`;
}

export function abrirPessoa(p, { mudarRole }) {
  const eu = p.id === e.perfil.id;
  const admin = p.role === "SUPER_ADMIN";
  folha({
    titulo: p.nome,
    corpo: html`<ul class="linhas"><li><span>Email</span><b>${p.email}</b></li><li><span>Situação</span><b>${ESTADOS_ACESSO[p.estado].nome}</b></li><li><span>Função</span><b>${ROLES[p.role]}</b></li><li><span>Pedido feito</span><b>${dia(p.criado_em)}</b></li>${p.decidido_em && html`<li><span>Última decisão</span><b>${dia(p.decidido_em)}</b></li>`}</ul>
      <p class="texto">${eu ? "Esta é a tua conta. Só outro SUPER ADMIN pode mudar o teu acesso." : "Os dados financeiros desta pessoa são privados e não aparecem aqui."}</p>
      ${!eu && p.estado === "activo" && html`<footer><button type="button" class="botao claro" data-folha="role">${icone("escudo", 18)}${admin ? "Passar a USER" : "Passar a SUPER ADMIN"}</button></footer>`}`,
    accoes: { role: (_, { fechar }) => (fechar(), mudarRole(p, admin ? "USER" : "SUPER_ADMIN")) },
  });
}

const PERMISSOES = [
  ["aceitar_pedidos", "Aceitar novos pedidos de acesso", "Desligado, o ecrã de entrada deixa de mostrar «Pedir acesso»."],
  ["permitir_objectivos", "Objectivos", "Desligado, os utilizadores deixam de criar e alterar objectivos. O que já guardaram mantém-se."],
  ["permitir_relatorios", "Relatórios", "Desligado, a página de relatórios deixa de aparecer."],
  ["permitir_exportar", "Exportar CSV", "Desligado, o botão de exportar deixa de aparecer."],
];
export const permissoes = () => html`${cabecalho("Permissões", null, "Aplicam-se a todos os utilizadores")}
  <section class="painel permissoes">${PERMISSOES.map(([k, nome, texto]) => html`<label><span><b>${nome}</b><small>${texto}</small></span><input type="checkbox" role="switch" id="perm-${k}" data-mudar="permissao" data-id="${k}" ${e.sistema[k] && html`checked`}></label>`)}</section>
  <section class="papeis"><div><h2>SUPER ADMIN</h2><p>Aprova e rejeita pedidos, activa e desactiva contas, define estas permissões. Não vê o dinheiro de ninguém.</p></div>
  <div><h2>USER</h2><p>Gere só as suas próprias finanças: despesas, rendimentos, objectivos, contas e relatórios.</p></div></section>`;
