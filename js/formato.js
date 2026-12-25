// Dinheiro, datas e texto. Moeda: metical. Fuso: Maputo.

const nf = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

/** 1234567.5 → "1 234 567,50" (sempre agrupado, com espaço que não parte a linha) */
export function numero(v) {
  const [int, dec] = nf.format(Math.abs(v)).split(",");
  return (v < 0 ? "−" : "") + int.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "," + dec;
}
export const mt = (v) => `${numero(v)}\u00a0MT`;
/** Sem cêntimos quando não os há: para cartões e eixos. */
export const mtCurto = (v) => mt(v).replace(/,00(?=\u00a0MT$)/, "");

/** Lê o que as pessoas escrevem: "1500", "1.500", "1 500,50", "1500.5". Devolve NaN se não der. */
export function lerValor(texto) {
  let t = String(texto).replace(/\s|\u00a0|MT|MZN/gi, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^-?\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Number(t);
}

export const hoje = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Maputo" }).format(new Date());
export const mesDe = (data) => data.slice(0, 7);

const utc = (d) => new Date(`${d}T00:00:00Z`);
export function somarDias(data, n) {
  const d = utc(data);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function somarMeses(mes, n) {
  const [a, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export const diasEntre = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function nomeMes(mes, curto = false) {
  const [a, m] = mes.split("-").map(Number);
  return curto ? MESES[m - 1].slice(0, 3).toLowerCase() : `${MESES[m - 1]} de ${a}`;
}
export function dataCurta(data) {
  const [a, m, d] = data.split("-").map(Number);
  const ano = data.slice(0, 4) === hoje().slice(0, 4) ? "" : ` ${a}`;
  return `${d} ${MESES[m - 1].slice(0, 3).toLowerCase()}${ano}`;
}
export function dataRelativa(data) {
  const n = diasEntre(hoje(), data);
  if (n === 0) return "Hoje";
  if (n === -1) return "Ontem";
  if (n === 1) return "Amanhã";
  return dataCurta(data);
}
export const primeiroNome = (n) => n.trim().split(/\s+/)[0];
export const iniciais = (n) => {
  const p = n.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};
export const semAcentos = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
