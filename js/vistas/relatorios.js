import { html, icone, segmentos, vazio } from "../ui.js";
import { CATEGORIAS } from "../dominio.js";
import { hoje, mesDe, mt, mtCurto, nomeMes } from "../formato.js";
import { serieMeses, porCategoria, soma } from "../calculos.js";
import { cabecalho } from "./financas.js";
import { e } from "../estado.js";

export function mesesDoPeriodo() {
  const m = mesDe(hoje());
  const n = e.periodo === "ano" ? Number(m.slice(5)) : Number(e.periodo);
  return serieMeses(e.d, m, n);
}

/** Um topo redondo para o eixo e os degraus até lá. */
function eixo(max) {
  const bruto = Math.max(max, 1) / 4;
  const p = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].find((k) => k * p >= bruto) * p;
  const n = Math.max(1, Math.ceil(max / passo));
  return { topo: passo * n, marcas: Array.from({ length: n + 1 }, (_, i) => passo * i) };
}
const abreviado = (v) => (v >= 1e6 ? `${String(+(v / 1e6).toFixed(1)).replace(".", ",")} M` : v >= 1000 ? `${String(+(v / 1000).toFixed(1)).replace(".", ",")} mil` : String(+v.toFixed(2)).replace(".", ","));

function barras(serie) {
  const { topo, marcas } = eixo(Math.max(...serie.flatMap((m) => [m.rendimento, m.despesa])));
  return html`<div class="grafico" aria-hidden="true">
    <div class="eixo">${marcas.map((v) => html`<span style="bottom:${(v / topo) * 100}%">${abreviado(v)}</span>`)}</div>
    <div class="area">${marcas.map((v) => html`<i class="grelha" style="bottom:${(v / topo) * 100}%"></i>`)}
      ${serie.map((m, i) => html`<div class="grupo ${i > serie.length / 2 && "fim"}">
        <i class="b rendimento" style="height:${(m.rendimento / topo) * 100}%"></i><i class="b despesa" style="height:${(m.despesa / topo) * 100}%"></i>
        <span class="mes">${nomeMes(m.mes, true)}</span>
        <div class="dica"><b>${nomeMes(m.mes)}</b><span><i class="rendimento"></i>Rendimento <em>${mtCurto(m.rendimento)}</em></span><span><i class="despesa"></i>Despesas <em>${mtCurto(m.despesa)}</em></span></div></div>`)}</div></div>`;
}

export function relatorios() {
  const serie = mesesDoPeriodo();
  const rend = soma(serie, (m) => m.rendimento);
  const desp = soma(serie, (m) => m.despesa);
  const res = soma([{ valor: rend }, { valor: -desp }]);
  const cats = porCategoria(e.d, serie.map((m) => m.mes));
  const pode = e.sistema.permitir_exportar;
  return html`${cabecalho("Relatórios", pode && html`<button type="button" class="botao" data-accao="exportar">${icone("exportar", 18)}Exportar CSV</button>`)}
  <div class="barra">${segmentos("Período", [["1", "Este mês"], ["3", "3 meses"], ["6", "6 meses"], ["ano", "Este ano"]], e.periodo, "periodo")}</div>
  ${!rend && !desp ? html`<section class="painel">${vazio("Sem movimentos neste período. Escolhe outro ou regista o primeiro.", html`<button type="button" class="botao" data-accao="registar">Registar</button>`)}</section>`
  : html`<p class="frase">${res >= 0 ? html`Recebeste ${mtCurto(rend)} e gastaste ${mtCurto(desp)}. Ficaram <mark>${mtCurto(res)}</mark>` : html`Gastaste ${mtCurto(desp)} e recebeste ${mtCurto(rend)}. Saíram <mark class="mau">${mtCurto(-res)}</mark> a mais`}${rend > 0 && res > 0 && html`, ou seja, ${Math.round((res / rend) * 100)}% do que entrou`}.</p>
  <div class="grelha-rel">
    <section class="painel"><header><h2>Rendimento e despesas por mês</h2><ul class="chaves"><li><i class="rendimento"></i>Rendimento</li><li><i class="despesa"></i>Despesas</li></ul></header>${barras(serie)}</section>
    <section class="painel"><header><h2>Para onde foi o dinheiro</h2></header>${cats.length ? html`<ul class="categorias">${cats.map((c) => html`<li>${icone(c.categoria, 18)}<span>${CATEGORIAS[c.categoria]}</span><b>${mtCurto(c.valor)}</b><small>${Math.round((c.valor / desp) * 100)}%</small><i style="width:${((c.valor / cats[0].valor) * 100).toFixed(1)}%"></i></li>`)}</ul>` : vazio("Sem despesas pagas neste período.")}</section>
  </div>
  <section class="painel tabela"><table><caption>Mês a mês</caption><thead><tr><th>Mês</th><th class="num">Rendimento</th><th class="num">Despesas</th><th class="num">Resultado</th></tr></thead>
    <tbody>${[...serie].reverse().map((m) => html`<tr><td>${nomeMes(m.mes)}</td><td class="num">${mt(m.rendimento)}</td><td class="num">${mt(m.despesa)}</td><td class="num"><b class="${m.resultado < 0 ? "atraso" : ""}">${mt(m.resultado)}</b></td></tr>`)}</tbody></table></section>`}`;
}
