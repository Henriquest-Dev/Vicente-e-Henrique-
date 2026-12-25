// Folhas para registar e editar.
import { html, icone, folha, aviso, confirmar, campoErrado } from "./ui.js";
import { CATEGORIAS, ESTADOS_DESPESA, TIPOS_CONTA } from "./dominio.js";
import { hoje, lerValor, mtCurto, numero, dataRelativa } from "./formato.js";
import { progresso, porMes } from "./calculos.js";
import { TECIDOS, faixa } from "./tecidos.js";
import { e, criar, actualizar, eliminar, achar, redesenhar } from "./estado.js";

const MAX = 1e11;
const emTexto = (v) => (v == null ? "" : numero(v).replace(/,00$/, "").replace("−", "-"));
const campoValor = (v, rotulo = "Valor", nome = "valor") => html`<label class="valor-grande"><span>${rotulo}</span>
  <span class="linha"><input name="${nome}" inputmode="decimal" autocomplete="off" placeholder="0" value="${emTexto(v)}" required><b>MT</b></span></label>`;
const contas = (actual) => html`<label class="campo"><span>Conta</span><select name="conta_id">
  <option value="">Sem conta</option>${e.d.contas.map((c) => html`<option value="${c.id}" ${c.id === actual && html`selected`}>${c.nome}</option>`)}</select></label>`;
const escolhas = (nome, opcoes, actual, classe = "") => html`<div class="escolhas ${classe}">${opcoes.map(
  ([v, r, ic]) => html`<label><input type="radio" name="${nome}" value="${v}" ${v === actual && html`checked`}><span>${ic && icone(ic, 17)}${r}</span></label>`,
)}</div>`;

function valorDe(form, nome = "valor", { zero, negativo } = {}) {
  const v = lerValor(form.elements[nome].value);
  if (Number.isNaN(v) || Math.abs(v) >= MAX || (!zero && v === 0) || (!negativo && v < 0)) return campoErrado(form, nome, "Escreve um valor, por exemplo 1500 ou 1 500,50.");
  return v;
}
/** Verifica texto obrigatório; os espaços não contam. */
const textoDe = (form, nome, mensagem) => form.elements[nome].value.trim() || campoErrado(form, nome, mensagem);
const dataDe = (form, nome = "data") => form.elements[nome].value || campoErrado(form, nome, "Escolhe a data.");

export function registar(tipo = "despesa", valores = {}, id = null) {
  const v = { data: hoje(), estado: "paga", categoria: "comida", conta_id: e.d.contas[0]?.id, ...valores };
  const despesa = tipo === "despesa";
  const tabela = despesa ? "despesas" : "rendimentos";
  folha({
    titulo: id ? (despesa ? "Editar despesa" : "Editar rendimento") : "Registar",
    corpo: html`
      ${!id && html`<div class="segmentos cheio" role="group" aria-label="Tipo de registo">
        <button type="button" data-folha="tipo" data-valor="despesa" aria-pressed="${String(despesa)}">${icone("sai", 17)}Despesa</button>
        <button type="button" data-folha="tipo" data-valor="rendimento" aria-pressed="${String(!despesa)}">${icone("entra", 17)}Rendimento</button></div>`}
      ${campoValor(v.valor)}
      <label class="campo"><span>${despesa ? "Em quê?" : "De onde veio?"}</span><input name="descricao" maxlength="120" required value="${v.descricao}" placeholder="${despesa ? "Ex.: Mercado do Zimpeto" : "Ex.: Salário"}"></label>
      ${despesa && html`<fieldset><legend>Categoria</legend>${escolhas("categoria", Object.entries(CATEGORIAS).map(([k, r]) => [k, r, k]), v.categoria)}</fieldset>
      <fieldset><legend>Situação</legend>${escolhas("estado", Object.entries(ESTADOS_DESPESA).map(([k, x]) => [k, x.nome]), v.estado, "iguais")}</fieldset>`}
      <div class="dois">${contas(v.conta_id)}<label class="campo"><span>Data</span><input type="date" name="data" required value="${v.data}"></label></div>
      <footer>${id && html`<button type="button" class="botao claro perigoso" data-folha="eliminar">${icone("lixo", 18)}Eliminar</button>`}
        <button type="submit" class="botao">${id ? "Guardar alterações" : despesa ? "Registar despesa" : "Registar rendimento"}</button></footer>`,
    aoAbrir: (form) => form.elements.valor.focus(),
    accoes: {
      tipo(b, { form, fechar }) {
        if (b.dataset.valor === tipo) return;
        const f = Object.fromEntries(new FormData(form));
        fechar();
        registar(b.dataset.valor, { ...v, ...f, valor: lerValor(f.valor) || undefined });
      },
      eliminar(_, { fechar }) {
        fechar();
        eliminarMovimento(tabela, id);
      },
    },
    async aoEnviar(f, form) {
      const valor = valorDe(form);
      const descricao = valor && textoDe(form, "descricao", despesa ? "Diz em que gastaste." : "Diz de onde veio o dinheiro.");
      const data = descricao && dataDe(form);
      if (!data) return false;
      const linha = { valor, descricao, data, conta_id: f.conta_id || null, ...(despesa && { categoria: f.categoria, estado: f.estado }) };
      const ok = id ? await actualizar(tabela, id, linha) : await criar(tabela, linha);
      if (!ok) return false;
      aviso(id ? "Alterações guardadas" : despesa ? "Despesa registada" : "Rendimento registado");
    },
  });
}

export async function eliminarMovimento(tabela, id) {
  const linha = achar(tabela, id);
  if (await eliminar(tabela, id)) aviso(tabela === "despesas" ? "Despesa eliminada" : "Rendimento eliminado", { desfazer: () => criar(tabela, linha) });
}

export function editarObjectivo(id = null, estado = "a_poupar") {
  const o = id ? achar("objectivos", id) : { estado, tecido: e.d.objectivos.length % TECIDOS.length };
  folha({
    titulo: id ? "Editar objectivo" : "Novo objectivo",
    corpo: html`
      <label class="campo"><span>O que queres alcançar?</span><input name="nome" maxlength="80" required value="${o.nome}" placeholder="Ex.: Viagem a Inhambane"></label>
      ${campoValor(o.valor_alvo, "Quanto custa")}
      <label class="campo"><span>Até quando (opcional)</span><input type="date" name="prazo" value="${o.prazo}"></label>
      <fieldset><legend>Capulana</legend><div class="tecidos">${TECIDOS.map(
        (t, i) => html`<label><input type="radio" name="tecido" value="${i}" aria-label="${t.nome}" ${i === o.tecido && html`checked`}>${faixa(i, 100)}</label>`,
      )}</div></fieldset>
      <footer><button type="submit" class="botao">${id ? "Guardar alterações" : "Criar objectivo"}</button></footer>`,
    aoAbrir: (form) => form.elements.nome.focus(),
    async aoEnviar(f, form) {
      const nome = textoDe(form, "nome", "Dá um nome ao objectivo.");
      const valor_alvo = nome && valorDe(form);
      if (!valor_alvo) return false;
      const linha = { nome, valor_alvo, prazo: f.prazo || null, tecido: Number(f.tecido) };
      const ok = id ? await actualizar("objectivos", id, linha) : await criar("objectivos", { ...linha, estado });
      if (!ok) return false;
      aviso(id ? "Alterações guardadas" : "Objectivo criado");
    },
  });
}

export function abrirObjectivo(id) {
  const o = achar("objectivos", id);
  const p = progresso(e.d, o);
  const ritmo = porMes(p.falta, o.prazo, hoje());
  const hist = e.d.reforcos.filter((r) => r.objectivo_id === id).sort((a, b) => b.data.localeCompare(a.data) || b.criado_em.localeCompare(a.criado_em));
  const podeMexer = e.sistema.permitir_objectivos;
  folha({
    titulo: o.nome,
    corpo: html`
      ${faixa(o.tecido, p.pct, "alta")}
      <div class="resumo-objectivo"><strong>${mtCurto(p.guardado)}</strong><span>de ${mtCurto(o.valor_alvo)}</span></div>
      <p class="texto">${p.falta === 0 ? "Já tens tudo o que precisas para este objectivo." : html`Faltam ${mtCurto(p.falta)}.`}
        ${ritmo && html` Para chegares a ${dataRelativa(o.prazo)}, guarda cerca de ${mtCurto(ritmo)} por mês.`}
        ${o.prazo && o.prazo <= hoje() && p.falta > 0 && html` O prazo era ${dataRelativa(o.prazo).toLowerCase()}.`}</p>
      ${podeMexer && html`<div class="reforcar">${campoValor(null, "Mexer no dinheiro guardado")}
        <div class="dois"><button type="button" class="botao claro" data-folha="retirar">Retirar</button><button type="submit" class="botao">Guardar dinheiro</button></div></div>`}
      ${hist.length > 0 && html`<h3>Histórico</h3><ul class="linhas">${hist.map(
        (r) => html`<li><span>${r.valor > 0 ? "Guardado" : "Retirado"}<small>${dataRelativa(r.data)}</small></span><b>${mtCurto(r.valor)}</b></li>`,
      )}</ul>`}
      ${podeMexer && html`<footer><button type="button" class="botao claro perigoso" data-folha="eliminar">${icone("lixo", 18)}Eliminar</button><button type="button" class="botao claro" data-folha="editar">${icone("editar", 18)}Editar</button></footer>`}`,
    accoes: {
      async retirar(b, { form, fechar }) {
        const v = valorDe(form);
        if (!v) return;
        if (v > p.guardado) return campoErrado(form, "valor", `Só tens ${mtCurto(p.guardado)} guardados aqui.`);
        b.disabled = true;
        if (await criar("reforcos", { objectivo_id: id, valor: -v, data: hoje() })) aviso(`${mtCurto(v)} de volta ao saldo disponível`), fechar();
        b.disabled = false;
      },
      editar: (_, { fechar }) => (fechar(), editarObjectivo(id)),
      async eliminar(_, { fechar }) {
        fechar();
        const sim = await confirmar({
          titulo: `Eliminar «${o.nome}»?`,
          texto: p.guardado > 0 ? `Os ${mtCurto(p.guardado)} guardados voltam ao saldo disponível. O histórico deste objectivo perde-se.` : "O objectivo deixa de aparecer no quadro.",
          botao: "Eliminar objectivo",
        });
        if (sim && (await eliminar("objectivos", id))) aviso("Objectivo eliminado");
      },
    },
    async aoEnviar(_, form) {
      const v = podeMexer && valorDe(form);
      if (!v) return false;
      if (!(await criar("reforcos", { objectivo_id: id, valor: v, data: hoje() }))) return false;
      const agora = achar("objectivos", id);
      if (progresso(e.d, agora).falta === 0 && agora.estado !== "alcancado") {
        const antes = agora.estado;
        if (await actualizar("objectivos", id, { estado: "alcancado" })) aviso(`«${o.nome}» alcançado!`, { desfazer: () => actualizar("objectivos", id, { estado: antes }) });
      } else {
        if (agora.estado === "ideia") await actualizar("objectivos", id, { estado: "a_poupar" });
        aviso(`${mtCurto(v)} guardados`);
      }
    },
  });
}

export function editarConta(id = null) {
  const c = id ? achar("contas", id) : { tipo: "mpesa", saldo_inicial: 0 };
  folha({
    titulo: id ? "Editar conta" : "Nova conta",
    corpo: html`
      <label class="campo"><span>Onde está o dinheiro?</span><select name="tipo">${Object.entries(TIPOS_CONTA).map(([k, t]) => html`<option value="${k}" ${k === c.tipo && html`selected`}>${t.nome}</option>`)}</select></label>
      <label class="campo"><span>Nome</span><input name="nome" maxlength="60" required value="${c.nome}" placeholder="Ex.: M-Pesa pessoal"></label>
      ${campoValor(c.saldo_inicial, "Saldo antes do primeiro registo", "saldo_inicial")}
      <footer>${id && html`<button type="button" class="botao claro perigoso" data-folha="eliminar">${icone("lixo", 18)}Eliminar</button>`}<button type="submit" class="botao">${id ? "Guardar alterações" : "Criar conta"}</button></footer>`,
    accoes: {
      async eliminar(_, { fechar }) {
        fechar();
        const sim = await confirmar({ titulo: `Eliminar «${c.nome}»?`, texto: `Os registos desta conta ficam, mas sem conta associada. O saldo inicial de ${mtCurto(c.saldo_inicial)} deixa de contar.`, botao: "Eliminar conta" });
        if (sim && (await eliminar("contas", id))) aviso("Conta eliminada");
      },
    },
    async aoEnviar(f, form) {
      const nome = textoDe(form, "nome", "Dá um nome à conta.");
      if (!nome) return false;
      const saldo_inicial = valorDe(form, "saldo_inicial", { zero: true, negativo: true });
      if (saldo_inicial === false) return false;
      const linha = { nome, tipo: f.tipo, saldo_inicial };
      if (!(id ? await actualizar("contas", id, linha) : await criar("contas", linha))) return false;
      aviso(id ? "Alterações guardadas" : "Conta criada");
    },
  });
}

export function abrirPerfil({ instalar, sair }) {
  folha({
    titulo: "O teu perfil",
    corpo: html`
      <label class="campo"><span>Nome</span><input name="nome" maxlength="80" required autocomplete="name" value="${e.perfil.nome}"></label>
      <label class="campo"><span>Email</span><input value="${e.perfil.email}" readonly></label>
      ${!e.api.demo && html`<label class="campo"><span>Palavra-passe nova (deixa vazio para manter)</span><input type="password" name="senha" minlength="8" autocomplete="new-password"></label>`}
      ${e.api.demo && html`<button type="button" class="botao claro largo" data-folha="reiniciar">Repor os dados de demonstração</button>`}
      ${instalar && html`<button type="button" class="botao claro largo" data-folha="instalar">${icone("instalar", 18)}Instalar neste dispositivo</button>`}
      <footer><button type="button" class="botao claro" data-folha="sair">${icone("sair", 18)}Sair</button><button type="submit" class="botao">Guardar alterações</button></footer>`,
    accoes: {
      sair: (_, { fechar }) => (fechar(), sair()),
      instalar: (_, { fechar }) => (fechar(), instalar()),
      reiniciar() {
        e.api.reiniciar();
        location.reload();
      },
    },
    async aoEnviar(f, form) {
      const nome = textoDe(form, "nome", "Escreve o teu nome.");
      if (!nome) return false;
      if (nome !== e.perfil.nome) await e.api.mudarNome(e.perfil.id, nome);
      e.perfil.nome = nome;
      if (f.senha) await e.api.novaSenha(f.senha);
      redesenhar();
      aviso("Alterações guardadas");
    },
  });
}
