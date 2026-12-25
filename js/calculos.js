// Todas as contas, sem tocar no ecrã. Somas em cêntimos inteiros para não haver erros de arredondamento.
import { mesDe, somarMeses, semAcentos } from "./formato.js";

const cent = (v) => Math.round(Number(v) * 100);
export const soma = (lista, f = (x) => x.valor) => lista.reduce((s, x) => s + cent(f(x)), 0) / 100;

export const pagas = (d) => d.despesas.filter((x) => x.estado === "paga");
export const guardadoEm = (d, objectivoId) => soma(d.reforcos.filter((r) => r.objectivo_id === objectivoId));

/** Dinheiro que existe, o que está reservado em objectivos e o que sobra para usar. */
export function saldo(d) {
  const nasContas = soma([
    ...d.contas.map((c) => ({ valor: c.saldo_inicial })),
    ...d.rendimentos,
    ...pagas(d).map((x) => ({ valor: -x.valor })),
  ]);
  const guardado = soma(d.reforcos);
  return { nasContas, guardado, disponivel: soma([{ valor: nasContas }, { valor: -guardado }]) };
}

export function saldoConta(d, conta) {
  return soma([
    { valor: conta.saldo_inicial },
    ...d.rendimentos.filter((r) => r.conta_id === conta.id),
    ...pagas(d).filter((x) => x.conta_id === conta.id).map((x) => ({ valor: -x.valor })),
  ]);
}

export function resumoMes(d, mes) {
  const doMes = (x) => mesDe(x.data) === mes;
  const rendimento = soma(d.rendimentos.filter(doMes));
  const despesa = soma(pagas(d).filter(doMes));
  const porPagar = soma(d.despesas.filter((x) => doMes(x) && x.estado === "por_pagar"));
  return { mes, rendimento, despesa, porPagar, resultado: soma([{ valor: rendimento }, { valor: -despesa }]) };
}

/** Os `n` meses que acabam em `mes`, do mais antigo para o mais recente. */
export const serieMeses = (d, mes, n) => Array.from({ length: n }, (_, i) => resumoMes(d, somarMeses(mes, i - n + 1)));

export function porCategoria(d, meses) {
  const total = {};
  for (const x of pagas(d)) if (meses.includes(mesDe(x.data))) (total[x.categoria] ??= []).push(x);
  return Object.entries(total)
    .map(([categoria, l]) => ({ categoria, valor: soma(l) }))
    .sort((a, b) => b.valor - a.valor);
}

/** Rendimentos e despesas pagas numa só lista, do mais recente para o mais antigo. */
export const movimentos = (d) =>
  [...d.rendimentos.map((x) => ({ ...x, tipo: "rendimento" })), ...pagas(d).map((x) => ({ ...x, tipo: "despesa" }))].sort(
    (a, b) => b.data.localeCompare(a.data) || (b.criado_em ?? "").localeCompare(a.criado_em ?? ""),
  );

export function progresso(d, o) {
  const guardado = guardadoEm(d, o.id);
  const falta = Math.max(0, soma([{ valor: o.valor_alvo }, { valor: -guardado }]));
  return { guardado, falta, pct: Math.max(0, Math.min(100, (guardado / o.valor_alvo) * 100)) };
}

/** Quanto pôr de lado por mês para chegar a tempo; null se não houver prazo ou já tiver passado. */
export function porMes(falta, prazo, hoje) {
  if (!prazo || prazo <= hoje || falta <= 0) return null;
  const [a1, m1] = hoje.split("-").map(Number);
  const [a2, m2] = prazo.split("-").map(Number);
  return Math.ceil(cent(falta) / Math.max(1, (a2 - a1) * 12 + m2 - m1)) / 100;
}

export const procurar = (lista, texto) => {
  const t = semAcentos(texto.trim());
  return t ? lista.filter((x) => semAcentos(x.descricao).includes(t)) : lista;
};

// ── CSV ──
// Separador ";" e vírgula decimal: abre direito no Excel em português.
const celula = (v) => {
  if (typeof v === "number") return v.toFixed(2).replace(".", ",");
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // o Excel executaria isto como fórmula
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const csv = (cabecalho, linhas) => "\ufeff" + [cabecalho, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n";
