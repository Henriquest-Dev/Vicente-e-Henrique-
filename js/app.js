// Arranque, navegação e acções.
import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICA } from "./config.js";
import { criarDemo } from "./dados-demo.js";
import { criarSupabase } from "./dados-supabase.js";
import { html, icone, marca, aviso, folha, confirmar, descarregar } from "./ui.js";
import { e, aoMudar, actualizar, achar, mudarAcesso } from "./estado.js";
import { CATEGORIAS, ESTADOS_DESPESA, ESTADOS_OBJECTIVO, ROLES } from "./dominio.js";
import { hoje, mesDe, somarMeses, iniciais } from "./formato.js";
import { csv, progresso } from "./calculos.js";
import { ligarQuadro } from "./quadro.js";
import * as F from "./formularios.js";
import * as V from "./vistas/financas.js";
import { relatorios, mesesDoPeriodo } from "./vistas/relatorios.js";
import { utilizadores, permissoes, abrirPessoa } from "./vistas/admin.js";
import { entrada, espera, recado } from "./vistas/entrada.js";

const raiz = document.getElementById("app");
let forma = "entrar";
let instalador = null;

// ───────────── Navegação ─────────────
const ROTAS = {
  inicio: { nome: "Início", ver: V.inicio },
  despesas: { nome: "Despesas", ver: V.despesas },
  rendimentos: { nome: "Rendimentos", ver: V.rendimentos, icone: "nota" },
  objectivos: { nome: "Objectivos", ver: V.objectivos, permissao: "permitir_objectivos" },
  contas: { nome: "Contas", ver: V.contas },
  relatorios: { nome: "Relatórios", ver: relatorios, permissao: "permitir_relatorios" },
  utilizadores: { nome: "Utilizadores", ver: utilizadores, admin: true },
  permissoes: { nome: "Permissões", ver: permissoes, admin: true },
};
const souAdmin = () => e.perfil.role === "SUPER_ADMIN";
const permitidas = () => Object.keys(ROTAS).filter((k) => !!ROTAS[k].admin === souAdmin() && (!ROTAS[k].permissao || e.sistema[ROTAS[k].permissao]));
function rota() {
  const pedida = location.hash.replace(/^#\/?/, "");
  const ok = permitidas();
  return ok.includes(pedida) ? pedida : ok[0];
}
const ligacao = (k, actual) => html`<a href="#/${k}" ${k === actual && html`aria-current="page"`}>${icone(ROTAS[k].icone ?? k)}<span>${ROTAS[k].nome}</span>${k === "utilizadores" && pendentes() > 0 && html`<em>${pendentes()}</em>`}</a>`;
const pendentes = () => e.perfis?.filter((p) => p.estado === "pendente").length ?? 0;

function moldura(k) {
  const todas = permitidas();
  const emBaixo = todas.filter((r) => ["inicio", "despesas", "objectivos", "utilizadores", "permissoes"].includes(r));
  if (!souAdmin() && emBaixo.length < 3) emBaixo.push("contas");
  return html`<a class="saltar" href="#vista" data-accao="saltar">Saltar para o conteúdo</a>
  <aside class="lateral"><p class="nome-marca">${marca()}Moz Management</p><nav aria-label="Principal">${todas.map((r) => ligacao(r, k))}</nav>
    ${e.api.demo && html`<p class="demo">Demonstração: os dados são fictícios e ficam só neste dispositivo.</p>`}
    <button type="button" class="eu" data-accao="perfil"><span class="avatar">${iniciais(e.perfil.nome)}</span><span>${e.perfil.nome}<small>${ROLES[e.perfil.role]}</small></span></button></aside>
  <main id="vista" tabindex="-1" data-rota="${k}"><p id="sem-rede" ${navigator.onLine && html`hidden`}>${icone("semrede", 18)}Sem internet. ${e.api.demo ? "A demonstração continua a funcionar." : "Podes consultar, mas não registar."}</p>${ROTAS[k].ver()}</main>
  <nav class="baixo" aria-label="Principal">${emBaixo.slice(0, 2).map((r) => ligacao(r, k))}
    ${!souAdmin() && html`<button type="button" class="mais" data-accao="registar" aria-label="Registar">${icone("mais", 26)}</button>`}${emBaixo.slice(2, 3).map((r) => ligacao(r, k))}
    <button type="button" data-accao="menu">${icone("menu")}<span>Mais</span></button></nav>`;
}

let rotaAnterior;
function desenhar() {
  if (!e.perfil || e.api.emRecuperacao() || e.perfil.estado !== "activo") {
    raiz.className = "fora";
    raiz.innerHTML = e.api.emRecuperacao() ? entrada("nova") : e.perfil ? espera() : entrada(forma);
    return;
  }
  const k = rota();
  const f = document.activeElement;
  const foco = f?.id && raiz.contains(f) ? { id: f.id, sel: f.matches("input[type=search]") ? f.selectionStart : null } : null;
  const desliza = document.getElementById("quadro")?.scrollLeft ?? 0;
  raiz.className = "dentro";
  raiz.innerHTML = moldura(k);
  document.title = `${ROTAS[k].nome} | Moz Management`;
  if (k !== rotaAnterior) {
    if (rotaAnterior) {
      scrollTo(0, 0);
      document.getElementById("vista").focus({ preventScroll: true });
    }
    rotaAnterior = k;
    // no telemóvel só cabe uma coluna: começar pela primeira que tem alguma coisa
    const cheia = document.querySelector(".quadro .coluna:has(.cartao)");
    if (cheia) cheia.parentElement.scrollLeft = cheia.offsetLeft - cheia.parentElement.firstElementChild.offsetLeft;
    return;
  }
  const q = document.getElementById("quadro");
  if (q) q.scrollLeft = desliza;
  const alvo = foco && document.getElementById(foco.id);
  if (alvo) {
    alvo.focus({ preventScroll: true });
    if (foco.sel != null) alvo.setSelectionRange(foco.sel, foco.sel);
  }
}

// ───────────── Sessão ─────────────
async function carregarSessao() {
  e.perfil = await e.api.perfil();
  if (!e.perfil) e.pedidosAbertos = await e.api.pedidosAbertos().catch(() => true);
  else if (e.perfil.estado === "activo") {
    [e.sistema, e.d, e.perfis] = await Promise.all([e.api.sistema(), souAdmin() ? null : e.api.carregar(), souAdmin() ? e.api.perfis() : null]);
  }
}
async function entrarNaApp() {
  rotaAnterior = undefined;
  try {
    await carregarSessao();
    desenhar();
  } catch (erro) {
    raiz.className = "fora";
    raiz.innerHTML = recado("Não foi possível abrir os teus dados", erro.message, html`<button type="button" class="botao largo" data-accao="recarregar">Tentar outra vez</button>`);
  }
}
async function sair() {
  await e.api.sair();
  Object.assign(e, { perfil: null, d: null, perfis: null, pesquisa: "", categoria: "", mes: mesDe(hoje()) });
  forma = "entrar";
  history.replaceState(null, "", location.pathname);
  await entrarNaApp();
}

// ───────────── Mover cartões ─────────────
async function moverDespesa(id, estado) {
  const { estado: antes, data } = achar("despesas", id);
  if (estado === antes) return;
  // pagar é uma coisa que acontece hoje, seja qual for a data prevista
  const campos = estado === "paga" ? { estado, data: hoje() } : { estado };
  if (await actualizar("despesas", id, campos)) aviso(`Marcada como ${ESTADOS_DESPESA[estado].feito}`, { desfazer: () => actualizar("despesas", id, { estado: antes, data }) });
}
async function moverObjectivo(id, estado) {
  const { estado: antes } = achar("objectivos", id);
  if (estado === antes) return;
  if (await actualizar("objectivos", id, { estado })) aviso(`Movido para «${ESTADOS_OBJECTIVO[estado].nome}»`, { desfazer: () => actualizar("objectivos", id, { estado: antes }) });
}
const DECISOES = { activo: (n) => `${n} já tem acesso`, inactivo: (n) => `${n} ficou sem acesso`, rejeitado: (n) => `Pedido de ${n} rejeitado` };
async function moverPessoa(id, estado) {
  const p = e.perfis.find((x) => x.id === id);
  const antes = p.estado;
  if (estado === antes) return;
  if (await mudarAcesso(id, "estado", estado)) aviso(DECISOES[estado](p.nome), { desfazer: () => mudarAcesso(id, "estado", antes) });
}
const mudarRole = async (p, role) => {
  const sobe = role === "SUPER_ADMIN";
  const sim = await confirmar({
    titulo: sobe ? `Tornar ${p.nome} SUPER ADMIN?` : `Passar ${p.nome} a USER?`,
    texto: sobe ? "Vai poder aprovar pessoas, desactivar contas e mudar permissões. Deixa de ver o ecrã de finanças." : "Deixa de poder gerir acessos e volta a ver as suas finanças.",
    botao: sobe ? "Tornar SUPER ADMIN" : "Passar a USER",
  });
  if (sim && (await mudarAcesso(p.id, "role", role))) aviso(`${p.nome} é agora ${ROLES[role]}`);
};

// ───────────── Exportar ─────────────
function exportar() {
  const meses = mesesDoPeriodo().map((m) => m.mes);
  const dentro = (x) => meses.includes(mesDe(x.data));
  const conta = (id) => (id ? achar("contas", id)?.nome : "") ?? "";
  const porData = (a, b) => a.data.localeCompare(b.data);
  const FICHEIROS = {
    movimentos: () =>
      csv(["Data", "Tipo", "Descrição", "Categoria", "Situação", "Conta", "Valor (MT)"], [
        ...e.d.rendimentos.filter(dentro).map((x) => ({ data: x.data, l: [x.data, "Rendimento", x.descricao, "", "Recebido", conta(x.conta_id), x.valor] })),
        ...e.d.despesas.filter(dentro).map((x) => ({ data: x.data, l: [x.data, "Despesa", x.descricao, CATEGORIAS[x.categoria], ESTADOS_DESPESA[x.estado].nome, conta(x.conta_id), -x.valor] })),
      ].sort(porData).map((x) => x.l)),
    resumo: () => csv(["Mês", "Rendimento (MT)", "Despesas (MT)", "Resultado (MT)"], mesesDoPeriodo().map((m) => [m.mes, m.rendimento, m.despesa, m.resultado])),
    objectivos: () => csv(["Objectivo", "Situação", "Valor alvo (MT)", "Guardado (MT)", "Falta (MT)", "Prazo"], e.d.objectivos.map((o) => {
      const p = progresso(e.d, o);
      return [o.nome, ESTADOS_OBJECTIVO[o.estado].nome, o.valor_alvo, p.guardado, p.falta, o.prazo];
    })),
  };
  const opcao = (k, nome, texto) => html`<li><button type="button" data-folha="baixar" data-valor="${k}">${icone("exportar")}<span class="nome">${nome}<small>${texto}</small></span></button></li>`;
  folha({
    titulo: "Exportar CSV",
    corpo: html`<ul class="movimentos">${opcao("movimentos", "Movimentos", "Rendimentos e despesas do período escolhido")}${opcao("resumo", "Resumo mensal", "Totais de cada mês do período")}${opcao("objectivos", "Objectivos", "Todos, com o progresso de hoje")}</ul><p class="texto">Os ficheiros abrem no Excel e no Google Sheets.</p>`,
    accoes: {
      baixar(b, { fechar }) {
        descarregar(`moz-${b.dataset.valor}-${hoje()}.csv`, FICHEIROS[b.dataset.valor]());
        fechar();
        aviso("Ficheiro exportado");
      },
    },
  });
}

// ───────────── Acções: data-accao (clique), data-mudar (change), data-escrever (input) ─────────────
const definir = (campo) => (b) => ((e[campo] = b.dataset.valor), desenhar());
const ACCOES = {
  registar: () => F.registar("despesa"),
  "nova-despesa": (b) => F.registar("despesa", b.dataset.valor ? { estado: b.dataset.valor } : {}),
  "novo-rendimento": () => F.registar("rendimento"),
  "abrir-despesa": (b) => F.registar("despesa", achar("despesas", b.dataset.id), b.dataset.id),
  "abrir-rendimento": (b) => F.registar("rendimento", achar("rendimentos", b.dataset.id), b.dataset.id),
  "eliminar-despesa": (b) => F.eliminarMovimento("despesas", b.dataset.id),
  pagar: (b) => moverDespesa(b.dataset.id, "paga"),
  "novo-objectivo": (b) => F.editarObjectivo(null, b.dataset.valor),
  "abrir-objectivo": (b) => F.abrirObjectivo(b.dataset.id),
  "nova-conta": () => F.editarConta(),
  "editar-conta": (b) => F.editarConta(b.dataset.id),
  "limpar-filtros": () => (Object.assign(e, { pesquisa: "", categoria: "" }), desenhar()),
  mes: (b) => ((e.mes = somarMeses(e.mes, Number(b.dataset.valor))), desenhar()),
  modo: definir("modo"),
  periodo: definir("periodo"),
  esconder: () => ((e.esconder = !e.esconder), desenhar()),
  exportar,
  aprovar: (b) => moverPessoa(b.dataset.id, "activo"),
  rejeitar: (b) => moverPessoa(b.dataset.id, "rejeitado"),
  "abrir-pessoa": (b) => abrirPessoa(e.perfis.find((p) => p.id === b.dataset.id), { mudarRole }),
  perfil: () => F.abrirPerfil({ instalar: instalador && instalar, sair }),
  menu() {
    const k = rota();
    folha({
      titulo: "Moz Management",
      corpo: html`<nav class="menu-mais" aria-label="Todas as páginas">${permitidas().map((r) => ligacao(r, k))}</nav><footer><button type="button" class="botao claro largo" data-folha="perfil">O teu perfil</button></footer>`,
      aoAbrir: (form, fechar) => form.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar)),
      accoes: { perfil: (_, { fechar }) => (fechar(), ACCOES.perfil()) },
    });
  },
  saltar: () => document.getElementById("vista").focus(),
  forma: (b) => ((forma = b.dataset.valor), desenhar(), raiz.querySelector("form input")?.focus()),
  async "entrar-demo"(b) {
    await e.api.entrar(b.dataset.valor);
    await entrarNaApp();
  },
  async verificar() {
    await entrarNaApp();
    if (e.perfil?.estado === "pendente") aviso("O pedido ainda está à espera de aprovação");
  },
  recarregar: () => location.reload(),
  sair,
};
const MUDAR = {
  "mover-despesa": (s) => moverDespesa(s.dataset.id, s.value),
  "mover-objectivo": (s) => moverObjectivo(s.dataset.id, s.value),
  "mover-pessoa": (s) => moverPessoa(s.dataset.id, s.value),
  categoria: (s) => ((e.categoria = s.value), desenhar()),
  async permissao(c) {
    const campo = c.dataset.id;
    e.sistema[campo] = c.checked;
    try {
      await e.api.mudarSistema({ [campo]: c.checked });
      aviso("Permissão guardada");
    } catch (erro) {
      e.sistema[campo] = !c.checked;
      desenhar();
      aviso(erro.message, { erro: true });
    }
  },
};

ligarQuadro(raiz, (id, coluna) => ({ despesas: moverDespesa, objectivos: moverObjectivo, utilizadores: moverPessoa })[rota()](id, coluna));

raiz.addEventListener("click", async (ev) => {
  // tocar em qualquer ponto livre do cartão abre-o
  const b = ev.target.closest("[data-accao]") ?? (!ev.target.closest("select, .mover") && ev.target.closest(".cartao")?.querySelector(".abrir"));
  if (!b) return;
  if (b.tagName === "A") ev.preventDefault();
  try {
    await ACCOES[b.dataset.accao](b);
  } catch (erro) {
    aviso(erro.message, { erro: true });
  }
});
raiz.addEventListener("change", (ev) => MUDAR[ev.target.dataset.mudar]?.(ev.target));
raiz.addEventListener("input", (ev) => ev.target.dataset.escrever && ((e[ev.target.dataset.escrever] = ev.target.value), desenhar()));
raiz.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  const d = Object.fromEntries(new FormData(form));
  const botao = form.querySelector("[type=submit]");
  botao.disabled = true;
  try {
    const qual = form.dataset.forma;
    if (qual === "entrar") await e.api.entrar(d.email, d.senha);
    if (qual === "pedir" && (await e.api.registar({ ...d, nome: d.nome.trim() })) === "confirmar") {
      raiz.innerHTML = recado("Confirma o teu email", `Enviámos uma mensagem para ${d.email}. Abre a ligação que lá está e depois entra. O pedido segue para aprovação.`, html`<button type="button" class="botao largo" data-accao="forma" data-valor="entrar">Já confirmei</button>`);
      return;
    }
    if (qual === "recuperar") {
      await e.api.recuperar(d.email);
      forma = "entrar";
      desenhar();
      return aviso("Se esse email tiver conta, a ligação vai a caminho");
    }
    if (qual === "nova") await e.api.novaSenha(d.senha);
    forma = "entrar";
    await entrarNaApp();
  } catch (erro) {
    aviso(erro.message, { erro: true });
  } finally {
    botao.disabled = false;
  }
});

addEventListener("hashchange", () => {
  if (/^#(\/|$)/.test(location.hash) || !location.hash) e.perfil && desenhar();
});
for (const t of ["online", "offline"]) addEventListener(t, () => document.getElementById("sem-rede")?.toggleAttribute("hidden", navigator.onLine));

// Ao voltar à aplicação passado um bocado, ir buscar o que mudou (outro dispositivo, acesso retirado).
let escondidaEm = 0;
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) return void (escondidaEm = Date.now());
  if (!e.perfil || e.api.demo || Date.now() - escondidaEm < 60_000 || document.querySelector("dialog")) return;
  await carregarSessao().then(desenhar, () => {});
});

// ───────────── PWA ─────────────
addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  instalador = ev;
});
async function instalar() {
  instalador.prompt();
  await instalador.userChoice;
  instalador = null;
}
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && !window.MOZ_SEM_SW) navigator.serviceWorker.register("sw.js").catch(() => {});

// ───────────── Arranque ─────────────
aoMudar(desenhar);
try {
  e.api = SUPABASE_URL ? await criarSupabase(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA) : criarDemo();
  e.api.aoMudarSessao((evento) => {
    if (evento === "SIGNED_OUT" && e.perfil) (e.perfil = null), entrarNaApp();
    if (evento === "PASSWORD_RECOVERY") desenhar();
  });
  await entrarNaApp();
} catch (erro) {
  raiz.className = "fora";
  raiz.innerHTML = recado("Não foi possível abrir a aplicação", erro.message, html`<button type="button" class="botao largo" data-accao="recarregar">Tentar outra vez</button>`);
}
