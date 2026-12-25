// Modo demonstração: dados fictícios guardados só neste dispositivo. Mesma interface que dados-supabase.js.
import { hoje, mesDe, somarDias, somarMeses, diasEntre } from "./formato.js";

const CHAVE = "moz-demo-v1";
const VAZIO = () => ({ contas: [], rendimentos: [], despesas: [], objectivos: [], reforcos: [] });

function semente() {
  const h = hoje();
  const mes = mesDe(h);
  let n = 0;
  const id = () => `demo-${++n}`;
  const quando = (dias) => new Date(Date.now() + dias * 864e5).toISOString();
  const U = "demo-helena";
  const d = VAZIO();
  const conta = (nome, tipo, saldo_inicial) => {
    const c = { id: id(), user_id: U, nome, tipo, saldo_inicial, criado_em: quando(-200) };
    d.contas.push(c);
    return c.id;
  };
  const mpesa = conta("M-Pesa", "mpesa", 2400);
  const bci = conta("Conta à ordem", "bci", 18500);
  const mao = conta("Carteira", "dinheiro", 13800);

  // nos meses passados vale tudo; no actual, só o que já aconteceu
  const dia = (m, dd) => `${m}-${String(dd).padStart(2, "0")}`;
  const r = (data, descricao, valor, conta_id) => data <= h && d.rendimentos.push({ id: id(), user_id: U, conta_id, descricao, valor, data, criado_em: quando(diasEntre(h, data)) });
  const g = (data, descricao, valor, categoria, conta_id, estado = "paga") =>
    (estado !== "paga" || data <= h) && d.despesas.push({ id: id(), user_id: U, conta_id, descricao, valor, categoria, estado, data, criado_em: quando(diasEntre(h, data)) });

  for (let i = -5; i <= 0; i++) {
    const m = somarMeses(mes, i);
    const v = [0, 340, -210, 520, 120, -90][i + 5];
    r(dia(m, 1), "Salário", 42000, bci);
    if (i % 2 === 0) r(dia(m, 9), "Trabalho de design", 8500 + v * 4, mpesa);
    r(dia(m, 3), "Venda de bolos", 3200 + v, mpesa);
    g(dia(m, 1), "Chapa e txopela", 1650 + v / 2, "transporte", mao);
    g(dia(m, 2), "Renda da casa", 14000, "casa", bci);
    g(dia(m, 4), "Mercado do Zimpeto", 4850 + v * 2, "comida", mpesa);
    g(dia(m, 6), "Credelec", 1500, "energia", mpesa);
    g(dia(m, 7), "Pacote de internet", 1200, "comunicacao", mpesa);
    g(dia(m, 12), "Supermercado", 3960 + v, "comida", bci);
    g(dia(m, 15), "Mensalidade da escola", 5500, "escola", bci);
    if (i === -3) g(dia(m, 18), "Consulta no dentista", 3800, "saude", bci);
    if (i === -1) g(dia(m, 21), "Capulanas para o casamento", 2600, "compras", mao);
    if (i % 2) g(dia(m, 22), "Jantar na Costa do Sol", 2150, "lazer", bci);
  }
  g(somarDias(h, 2), "Factura da água", 980, "energia", mpesa, "por_pagar");
  g(somarDias(h, 4), "Xitique do grupo", 2500, "outros", mpesa, "por_pagar");
  g(somarDias(h, -1), "Seguro do carro", 3400, "transporte", bci, "por_pagar");
  const fim = somarDias(dia(somarMeses(mes, 1), 1), -1);
  const ateAoFim = (n) => [somarDias(h, n), fim].sort()[0];
  g(ateAoFim(9), "Uniforme novo", 1850, "escola", bci, "planeada");
  g(ateAoFim(13), "Prenda da avó Lurdes", 1200, "compras", null, "planeada");

  const o = (nome, valor_alvo, estado, tecido, prazo, guardados) => {
    const oid = id();
    d.objectivos.push({ id: oid, user_id: U, nome, valor_alvo, estado, tecido, prazo, criado_em: quando(-n) });
    guardados.forEach((valor, i) => d.reforcos.push({ id: id(), user_id: U, objectivo_id: oid, valor, data: somarDias(h, -30 * (guardados.length - i)), criado_em: quando(-30 * (guardados.length - i)) }));
  };
  o("Fundo de emergência", 40000, "a_poupar", 0, null, [6000, 5000, 7000, 6500]);
  o("Viagem a Inhambane", 25000, "a_poupar", 3, somarDias(h, 150), [4000, 4500]);
  o("Computador novo", 38000, "em_pausa", 1, null, [3500]);
  o("Machamba em Marracuene", 180000, "ideia", 2, null, []);
  o("Curso de inglês", 7500, "alcancado", 4, null, [4000, 3500]);

  const p = (pid, nome, email, estado, role, dias) => ({ id: pid, nome, email, estado, role, criado_em: quando(-dias), decidido_em: estado === "pendente" ? null : quando(1 - dias) });
  return {
    sessao: null,
    sistema: { aceitar_pedidos: true, permitir_objectivos: true, permitir_relatorios: true, permitir_exportar: true },
    perfis: [
      p("demo-admin", "Amílcar Tembe", "admin@exemplo.mz", "activo", "SUPER_ADMIN", 240),
      p(U, "Helena Cossa", "helena@exemplo.mz", "activo", "USER", 200),
      p("demo-3", "Nelson Bila", "nelson@exemplo.mz", "pendente", "USER", 0.2),
      p("demo-4", "Graça Nhantumbo", "graca@exemplo.mz", "pendente", "USER", 1.3),
      p("demo-5", "Edson Matsinhe", "edson@exemplo.mz", "pendente", "USER", 3),
      p("demo-6", "Telma Langa", "telma@exemplo.mz", "activo", "USER", 64),
      p("demo-7", "Júlio Mabunda", "julio@exemplo.mz", "activo", "USER", 41),
      p("demo-8", "Sónia Machava", "sonia@exemplo.mz", "inactivo", "USER", 120),
      p("demo-9", "Conta de teste", "teste@exemplo.mz", "rejeitado", "USER", 12),
    ],
    dados: { [U]: d },
  };
}

export function criarDemo() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(CHAVE));
  } catch {}
  s ??= semente();
  const gravar = () => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(s));
    } catch {} // sem armazenamento, a demonstração vive só em memória
  };
  const copia = (x) => JSON.parse(JSON.stringify(x));
  const meus = () => (s.dados[s.sessao] ??= VAZIO());
  const porEmail = (e) => s.perfis.find((p) => p.email.toLowerCase() === e.trim().toLowerCase());

  return {
    demo: true,
    aoMudarSessao() {},
    emRecuperacao: () => false,
    perfil: async () => copia(s.perfis.find((p) => p.id === s.sessao) ?? null),
    async entrar(email) {
      const p = porEmail(email);
      if (!p) throw new Error("Não há nenhuma conta de demonstração com esse email.");
      s.sessao = p.id;
      gravar();
    },
    async registar({ nome, email }) {
      if (!s.sistema.aceitar_pedidos) throw new Error("Os novos pedidos de acesso estão fechados.");
      if (porEmail(email)) throw new Error("Já existe uma conta com esse email. Usa «Entrar».");
      const p = { id: crypto.randomUUID(), nome, email: email.trim(), estado: "pendente", role: "USER", criado_em: new Date().toISOString(), decidido_em: null };
      s.perfis.push(p);
      s.sessao = p.id;
      gravar();
      return "sessao";
    },
    async sair() {
      s.sessao = null;
      gravar();
    },
    async recuperar() {
      throw new Error("No modo demonstração não se enviam emails.");
    },
    async novaSenha() {
      throw new Error("No modo demonstração não há palavras-passe.");
    },
    pedidosAbertos: async () => s.sistema.aceitar_pedidos,
    async mudarNome(id, nome) {
      s.perfis.find((p) => p.id === id).nome = nome;
      gravar();
    },
    carregar: async () => copia(meus()),
    async inserir(tabela, linha) {
      meus()[tabela].push(copia(linha));
      gravar();
    },
    async actualizar(tabela, id, campos) {
      Object.assign(meus()[tabela].find((x) => x.id === id), campos);
      gravar();
    },
    async eliminar(tabela, id) {
      const d = meus();
      d[tabela] = d[tabela].filter((x) => x.id !== id);
      if (tabela === "objectivos") d.reforcos = d.reforcos.filter((r) => r.objectivo_id !== id);
      if (tabela === "contas") for (const x of [...d.despesas, ...d.rendimentos]) if (x.conta_id === id) x.conta_id = null;
      gravar();
    },
    sistema: async () => copia(s.sistema),
    async mudarSistema(campos) {
      Object.assign(s.sistema, campos);
      gravar();
    },
    perfis: async () => copia(s.perfis),
    async definirEstado(id, estado) {
      Object.assign(s.perfis.find((p) => p.id === id), { estado, decidido_em: new Date().toISOString() });
      gravar();
    },
    async definirRole(id, role) {
      s.perfis.find((p) => p.id === id).role = role;
      gravar();
    },
    reiniciar() {
      const sessao = s.sessao;
      s = semente();
      s.sessao = s.perfis.some((p) => p.id === sessao) ? sessao : null;
      gravar();
    },
  };
}
