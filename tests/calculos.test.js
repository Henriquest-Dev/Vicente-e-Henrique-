import test from "node:test";
import assert from "node:assert/strict";
import * as c from "../js/calculos.js";
import { lerValor, mt, mtCurto, somarMeses, somarDias, nomeMes } from "../js/formato.js";

const d = {
  contas: [{ id: "a", saldo_inicial: 1000 }, { id: "b", saldo_inicial: 0 }],
  rendimentos: [{ id: 1, conta_id: "a", valor: 500.1, data: "2026-02-10", descricao: "Salário" }, { id: 2, conta_id: null, valor: 0.2, data: "2026-01-31", descricao: "Troco" }],
  despesas: [
    { id: 3, conta_id: "a", valor: 100.3, data: "2026-02-11", estado: "paga", categoria: "comida", descricao: "Pão" },
    { id: 4, conta_id: "a", valor: 999, data: "2026-02-20", estado: "por_pagar", categoria: "casa", descricao: "Renda" },
    { id: 5, conta_id: "a", valor: 50, data: "2026-02-20", estado: "planeada", categoria: "lazer", descricao: "Cinema" },
  ],
  objectivos: [{ id: "o", valor_alvo: 400 }],
  reforcos: [{ objectivo_id: "o", valor: 150 }, { objectivo_id: "o", valor: -50 }],
};

test("só as despesas pagas mexem no saldo; o guardado sai do disponível", () => {
  assert.deepEqual(c.saldo(d), { nasContas: 1400, guardado: 100, disponivel: 1300 });
  assert.equal(c.saldoConta(d, d.contas[0]), 1399.8);
});
test("resumo do mês", () => {
  assert.deepEqual(c.resumoMes(d, "2026-02"), { mes: "2026-02", rendimento: 500.1, despesa: 100.3, porPagar: 999, resultado: 399.8 });
  assert.deepEqual(c.serieMeses(d, "2026-02", 3).map((m) => m.mes), ["2025-12", "2026-01", "2026-02"]);
});
test("progresso e ritmo mensal do objectivo", () => {
  assert.deepEqual(c.progresso(d, d.objectivos[0]), { guardado: 100, falta: 300, pct: 25 });
  assert.equal(c.porMes(300, "2026-05-15", "2026-02-11"), 100);
  assert.equal(c.porMes(300, "2026-01-01", "2026-02-11"), null);
});
test("ler valores como as pessoas os escrevem", () => {
  for (const [t, v] of [["1500", 1500], ["1.500", 1500], ["1 500,50", 1500.5], ["1500.5", 1500.5], ["1.234.567,89", 1234567.89], ["250 MT", 250]]) assert.equal(lerValor(t), v, t);
  for (const t of ["", "abc", "1,2,3", "1.2345", "--5"]) assert.ok(Number.isNaN(lerValor(t)), t);
});
test("formatos", () => {
  assert.equal(mt(1234567.5), "1\u00a0234\u00a0567,50\u00a0MT");
  assert.equal(mt(-1500), "−1\u00a0500,00\u00a0MT");
  assert.equal(mtCurto(1500), "1\u00a0500\u00a0MT");
  assert.equal(somarMeses("2026-01", -1), "2025-12");
  assert.equal(somarDias("2026-02-28", 1), "2026-03-01");
  assert.equal(nomeMes("2026-03"), "Março de 2026");
});
test("CSV: aspas, separador, decimais e fórmulas", () => {
  assert.equal(c.csv(["a", "b"], [['x;"y"', 1.5], ["=1+1", -2]]), '\ufeffa;b\r\n"x;""y""";1,50\r\n\'=1+1;-2,00\r\n');
});
test("procura ignora acentos", () => assert.equal(c.procurar(d.despesas, "pao").length, 1));
