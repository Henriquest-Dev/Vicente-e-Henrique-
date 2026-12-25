// Ecrãs do utilizador: Início, Despesas, Rendimentos, Objectivos, Contas.
import { html, icone, vazio, segmentos } from "../ui.js";
import { CATEGORIAS, ESTADOS_DESPESA, ESTADOS_OBJECTIVO, TIPOS_CONTA } from "../dominio.js";
import { hoje, mesDe, mt, mtCurto, nomeMes, dataRelativa, primeiroNome, somarMeses } from "../formato.js";
import { saldo, saldoConta, resumoMes, movimentos, progresso, procurar, soma } from "../calculos.js";
import { faixa } from "../tecidos.js";
import { e, achar } from "../estado.js";

const mesActual = () => mesDe(hoje());
const nomeConta = (id) => (id ? achar("contas", id)?.nome : null) ?? "Sem conta";
// o olho esconde os valores só no Início, onde está o botão
const oculto = () => e.esconder && (!location.hash || location.hash === "#/inicio");
const dinheiro = (v) => (oculto() ? "••••" : mtCurto(v));

export const cabecalho = (titulo, extra, sub) => html`<header class="topo"><div><h1>${titulo}</h1>${sub && html`<p>${sub}</p>`}</div><div class="topo-accoes">${extra}</div></header>`;
export const botaoNovo = (accao, texto) => html`<button type="button" class="botao" data-accao="${accao}">${icone("mais", 18)}${texto}</button>`;

const navMes = () => html`<div class="nav-mes"><button type="button" id="mes-antes" class="redondo" data-accao="mes" data-valor="-1" aria-label="Mês anterior">${icone("esq")}</button>
  <span aria-live="polite">${nomeMes(e.mes)}</span>
  <button type="button" id="mes-depois" class="redondo" data-accao="mes" data-valor="1" aria-label="Mês seguinte">${icone("dir")}</button></div>`;

/** Menu «Mover» de um cartão: o arrasto não pode ser a única forma. */
export const mover = (accao, id, nome, estados, actual) => html`<label class="mover" title="Mover">${icone("mover", 18)}
  <select id="mover-${id}" data-mudar="${accao}" data-id="${id}" aria-label="Mover ${nome}">${Object.entries(estados)
    .filter(([k, x]) => k === actual || !x.soSaida)
    .map(([k, x]) => html`<option value="${k}" ${k === actual && html`selected`}>${x.nome}</option>`)}</select></label>`;

export const quadro = (estados, itens, cartao, { total, novo, classe = "" } = {}) => html`<div class="quadro ${classe}" id="quadro" style="--n:${Object.keys(estados).length}">
  ${Object.entries(estados).map(([k, x]) => {
    const l = itens.filter((i) => i.estado === k);
    return html`<section class="coluna" data-coluna="${k}" ${x.soSaida && html`data-so-saida`} aria-label="${x.nome}">
      <header><h2>${x.nome}</h2><span class="conta">${l.length}</span>${total && html`<span class="total">${total(l)}</span>`}
        ${novo && html`<button type="button" class="redondo peq" data-accao="${novo}" data-valor="${k}" aria-label="Adicionar em ${x.nome}">${icone("mais", 18)}</button>`}</header>
      <div class="cartoes">${l.length ? l.map(cartao) : html`<p class="coluna-vazia">${x.vazio}</p>`}</div></section>`;
  })}</div>`;

const linhaMovimento = (m, comConta = true) => html`<li><button type="button" data-accao="abrir-${m.tipo}" data-id="${m.id}">
  <span class="bola ${m.tipo}">${icone(m.tipo === "despesa" ? m.categoria : "entra", 18)}</span>
  <span class="nome">${m.descricao}<small>${dataRelativa(m.data)}${comConta && `, ${nomeConta(m.conta_id)}`}</small></span>
  <b class="${m.tipo}">${m.tipo === "rendimento" ? "+" : "−"}${dinheiro(m.valor)}</b></button></li>`;

const quando = (x) => {
  const atraso = x.estado === "por_pagar" && x.data < hoje();
  return html`<span class="${atraso ? "atraso" : ""}">${atraso && icone("alerta", 14)}${atraso ? "Venceu " + dataRelativa(x.data).toLowerCase() : dataRelativa(x.data)}</span>`;
};

// ───────────── Início ─────────────
export function inicio() {
  const s = saldo(e.d);
  const r = resumoMes(e.d, mesActual());
  const porPagar = e.d.despesas.filter((x) => x.estado === "por_pagar").sort((a, b) => a.data.localeCompare(b.data));
  const aberto = soma(porPagar);
  const base = Math.max(r.rendimento, r.despesa + aberto, 1);
  const sobra = r.rendimento - r.despesa - aberto;
  const pct = (v) => (Math.max(0, v) / base) * 100;
  const objectivos = e.d.objectivos.filter((o) => o.estado === "a_poupar");
  const recentes = movimentos(e.d).slice(0, 7);
  const novo = !e.d.contas.length && !recentes.length;

  return html`
  ${cabecalho(`Olá, ${primeiroNome(e.perfil.nome)}`, botaoNovo("registar", "Registar"))}
  <section class="heroi" aria-label="Saldo">
    <div class="heroi-saldo">
      <p>Saldo disponível <button type="button" id="olho" class="olho" data-accao="esconder" aria-label="${e.esconder ? "Mostrar valores" : "Esconder valores"}">${icone(e.esconder ? "olhofechado" : "olho", 19)}</button></p>
      <strong class="grande">${e.esconder ? "••••••" : mt(s.disponivel)}</strong>
      <dl><div><dt>Nas contas</dt><dd>${dinheiro(s.nasContas)}</dd></div><div><dt>Guardado em objectivos</dt><dd>${dinheiro(s.guardado)}</dd></div></dl>
    </div>
    <div class="heroi-mes">
      <h2>${nomeMes(mesActual())}</h2>
      <p class="rend"><span>Rendimento do mês</span><b>${dinheiro(r.rendimento)}</b></p>
      <div class="tear" aria-hidden="true"><i class="gasto" style="width:${pct(r.despesa).toFixed(2)}%"></i><i class="aberto" style="width:${pct(aberto).toFixed(2)}%"></i>${sobra > 0 && faixa(4, 100, "sobra")}</div>
      <dl class="legenda"><div class="gasto"><dt>Despesas</dt><dd>${dinheiro(r.despesa)}</dd></div><div class="aberto"><dt>Por pagar</dt><dd>${dinheiro(aberto)}</dd></div>
      <div class="sobra"><dt>${sobra < 0 ? "Em falta" : "Sobra"}</dt><dd>${dinheiro(Math.abs(sobra))}</dd></div></dl>
    </div>
  </section>
  ${novo ? html`<section class="painel comecar"><h2>Por onde começar</h2><ol>
      <li><span>Junta as contas onde tens dinheiro: M-Pesa, banco, carteira.</span><button type="button" class="botao" data-accao="nova-conta">Criar conta</button></li>
      <li><span>Regista o que recebes e o que gastas.</span><button type="button" class="botao claro" data-accao="registar">Registar</button></li>
      ${e.sistema.permitir_objectivos && html`<li><span>Escolhe um objectivo e vê a capulana ganhar cor.</span><button type="button" class="botao claro" data-accao="novo-objectivo">Criar objectivo</button></li>`}</ol></section>`
  : html`<div class="grelha-inicio">
    <section class="painel"><header><h2>Movimentos recentes</h2><a href="#/despesas">Ver despesas</a></header>
      ${recentes.length ? html`<ul class="movimentos">${recentes.map((m) => linhaMovimento(m))}</ul>` : vazio("Ainda não registaste nada.", botaoNovo("registar", "Registar"))}</section>
    <section class="coluna fixa" aria-label="Por pagar"><header><h2>Por pagar</h2><span class="conta">${porPagar.length}</span><span class="total">${dinheiro(aberto)}</span></header>
      <div class="cartoes">${porPagar.length ? porPagar.slice(0, 5).map((x) => html`<article class="cartao simples"><div><button type="button" class="abrir" data-accao="abrir-despesa" data-id="${x.id}">${x.descricao}</button><p>${quando(x)}</p></div>
        <b>${dinheiro(x.valor)}</b><button type="button" class="redondo pagar" data-accao="pagar" data-id="${x.id}" aria-label="Marcar ${x.descricao} como paga">${icone("check", 18)}</button></article>`) : html`<p class="coluna-vazia">Nada por pagar.</p>`}</div></section>
  </div>
  ${e.sistema.permitir_objectivos && objectivos.length > 0 && html`<section class="seccao"><header><h2>A poupar para</h2><a href="#/objectivos">Ver quadro</a></header>
    <div class="fila-objectivos">${objectivos.map((o) => cartaoObjectivo(o, false))}</div></section>`}`}`;
}

// ───────────── Despesas ─────────────
const cartaoDespesa = (x) => html`<article class="cartao" data-cartao="${x.id}">
  <div class="cartao-topo"><span class="bola despesa">${icone(x.categoria, 17)}</span><button type="button" class="abrir" data-accao="abrir-despesa" data-id="${x.id}">${x.descricao}</button>${mover("mover-despesa", x.id, x.descricao, ESTADOS_DESPESA, x.estado)}</div>
  <strong>${mtCurto(x.valor)}</strong><footer>${quando(x)}<span>${nomeConta(x.conta_id)}</span></footer></article>`;

export function despesas() {
  const actual = e.mes === mesActual();
  // o que ficou por pagar de meses anteriores acompanha-te no mês actual
  const doMes = e.d.despesas.filter((x) => mesDe(x.data) === e.mes || (actual && x.estado !== "paga" && x.data < hoje()));
  const lista = procurar(doMes, e.pesquisa).filter((x) => !e.categoria || x.categoria === e.categoria);
  const ordem = (a, b) => (a.estado === "paga" ? b.data.localeCompare(a.data) : a.data.localeCompare(b.data));
  const filtrado = e.pesquisa.trim() || e.categoria;
  return html`${cabecalho("Despesas", botaoNovo("nova-despesa", "Nova despesa"), html`${mtCurto(resumoMes(e.d, e.mes).despesa)} pagos em ${nomeMes(e.mes).toLowerCase()}`)}
  <div class="barra">${navMes()}${segmentos("Ver como", [["quadro", "Quadro", "quadro"], ["lista", "Lista", "lista"]], e.modo, "modo")}
    <label class="procura">${icone("procurar", 18)}<input id="pesquisa" type="search" placeholder="Procurar" aria-label="Procurar despesas" value="${e.pesquisa}" data-escrever="pesquisa"></label>
    <select id="filtro-categoria" class="filtro" aria-label="Categoria" data-mudar="categoria"><option value="">Todas as categorias</option>${Object.entries(CATEGORIAS).map(([k, r]) => html`<option value="${k}" ${k === e.categoria && html`selected`}>${r}</option>`)}</select></div>
  ${filtrado && !lista.length ? vazio("Nenhuma despesa corresponde ao que procuras.", html`<button type="button" class="botao claro" data-accao="limpar-filtros">Limpar filtros</button>`)
    : e.modo === "quadro" ? quadro(ESTADOS_DESPESA, [...lista].sort(ordem), cartaoDespesa, { total: (l) => mtCurto(soma(l)), novo: "nova-despesa" })
    : !lista.length ? vazio(`Sem despesas em ${nomeMes(e.mes).toLowerCase()}.`, botaoNovo("nova-despesa", "Nova despesa"))
    : html`<div class="painel tabela"><table><thead><tr><th>Despesa</th><th>Categoria</th><th>Conta</th><th>Situação</th><th>Data</th><th class="num">Valor</th><th><span class="so-leitor">Acções</span></th></tr></thead>
      <tbody>${[...lista].sort((a, b) => b.data.localeCompare(a.data)).map((x) => html`<tr><td><button type="button" class="abrir" data-accao="abrir-despesa" data-id="${x.id}">${x.descricao}</button></td><td>${CATEGORIAS[x.categoria]}</td><td>${nomeConta(x.conta_id)}</td>
      <td><span class="etiqueta ${x.estado}">${ESTADOS_DESPESA[x.estado].nome}</span></td><td>${quando(x)}</td><td class="num"><b>${mt(x.valor)}</b></td>
      <td class="num"><button type="button" class="redondo peq" data-accao="eliminar-despesa" data-id="${x.id}" aria-label="Eliminar ${x.descricao}">${icone("lixo", 17)}</button></td></tr>`)}</tbody></table></div>`}`;
}

// ───────────── Rendimentos ─────────────
export function rendimentos() {
  const lista = e.d.rendimentos.filter((x) => mesDe(x.data) === e.mes).sort((a, b) => b.data.localeCompare(a.data));
  const total = soma(lista);
  const antes = resumoMes(e.d, somarMeses(e.mes, -1)).rendimento;
  const dif = total - antes;
  return html`${cabecalho("Rendimentos", botaoNovo("novo-rendimento", "Novo rendimento"))}
  <div class="barra">${navMes()}</div>
  <div class="grelha-rend"><section class="heroi so"><div class="heroi-saldo"><p>Recebido em ${nomeMes(e.mes).toLowerCase()}</p><strong class="grande">${mt(total)}</strong>
    <p class="nota">${antes === 0 ? "Sem registos no mês anterior para comparar." : dif === 0 ? "Igual ao mês anterior." : `${mtCurto(Math.abs(dif))} ${dif > 0 ? "acima" : "abaixo"} do mês anterior.`}</p></div></section>
  <section class="painel"><header><h2>Entradas</h2></header>${lista.length ? html`<ul class="movimentos">${lista.map((x) => linhaMovimento({ ...x, tipo: "rendimento" }))}</ul>` : vazio(`Sem rendimentos em ${nomeMes(e.mes).toLowerCase()}.`, botaoNovo("novo-rendimento", "Novo rendimento"))}</section></div>`;
}

// ───────────── Objectivos ─────────────
const cartaoObjectivo = (o, noQuadro = true) => {
  const p = progresso(e.d, o);
  return html`<article class="cartao objectivo" ${noQuadro && html`data-cartao="${o.id}"`}>${faixa(o.tecido, p.pct)}
    <div class="cartao-topo"><button type="button" class="abrir" data-accao="abrir-objectivo" data-id="${o.id}">${o.nome}</button>${noQuadro && mover("mover-objectivo", o.id, o.nome, ESTADOS_OBJECTIVO, o.estado)}</div>
    <p class="valores"><strong>${dinheiro(p.guardado)}</strong> de ${dinheiro(o.valor_alvo)}</p>
    <footer><span>${Math.floor(p.pct)}%</span>${o.prazo && html`<span>até ${dataRelativa(o.prazo).toLowerCase()}</span>`}</footer></article>`;
};
export function objectivos() {
  const lista = [...e.d.objectivos].sort((a, b) => (a.criado_em ?? "").localeCompare(b.criado_em ?? ""));
  return html`${cabecalho("Objectivos", botaoNovo("novo-objectivo", "Novo objectivo"), html`${dinheiro(soma(e.d.reforcos))} guardados até agora`)}
  ${quadro(ESTADOS_OBJECTIVO, lista, (o) => cartaoObjectivo(o), { novo: "novo-objectivo" })}`;
}

// ───────────── Contas ─────────────
export const logoConta = (tipo, tam = 44) => {
  const t = TIPOS_CONTA[tipo] ?? TIPOS_CONTA.banco;
  return t.marca ? html`<img class="logo" src="marcas/${t.marca}.png" alt="" width="${tam}" height="${tam}">` : html`<span class="logo ${tipo}">${icone(t.icone, 22)}</span>`;
};
export function contas() {
  const total = saldo(e.d).nasContas;
  return html`${cabecalho("Contas", botaoNovo("nova-conta", "Nova conta"), html`${dinheiro(total)} ao todo`)}
  ${!e.d.contas.length ? html`<section class="painel">${vazio("Junta as contas onde tens dinheiro para saberes quanto há em cada uma.", botaoNovo("nova-conta", "Nova conta"))}</section>`
  : html`<div class="lista-contas">${e.d.contas.map((c) => {
    const movs = movimentos(e.d).filter((m) => m.conta_id === c.id);
    const mes = movs.filter((m) => mesDe(m.data) === mesActual());
    const de = (t) => soma(mes.filter((m) => m.tipo === t));
    return html`<article class="painel conta-cartao"><header>${logoConta(c.tipo)}<div><h2>${c.nome}</h2><p>${TIPOS_CONTA[c.tipo]?.nome}</p></div>
      <button type="button" class="redondo" data-accao="editar-conta" data-id="${c.id}" aria-label="Editar ${c.nome}">${icone("editar", 18)}</button></header>
      <strong class="saldo">${dinheiro(saldoConta(e.d, c))}</strong>
      <dl><div><dt>Entrou este mês</dt><dd>${dinheiro(de("rendimento"))}</dd></div><div><dt>Saiu este mês</dt><dd>${dinheiro(de("despesa"))}</dd></div></dl>
      ${movs.length ? html`<ul class="movimentos">${movs.slice(0, 3).map((m) => linhaMovimento(m, false))}</ul>` : html`<p class="nota">Ainda sem movimentos.</p>`}</article>`;
  })}</div>`}`;
}
