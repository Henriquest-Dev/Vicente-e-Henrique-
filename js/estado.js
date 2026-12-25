// O estado da aplicação e as alterações aos dados. O ecrã muda logo; se o servidor recusar, volta atrás.
import { hoje, mesDe } from "./formato.js";
import { aviso } from "./ui.js";

export const e = {
  api: null,
  perfil: null,
  sistema: null,
  d: null, // dados financeiros do utilizador
  perfis: null, // só para o SUPER ADMIN
  mes: mesDe(hoje()),
  modo: "quadro",
  pesquisa: "",
  categoria: "",
  periodo: "6",
  esconder: false,
};

let desenhar = () => {};
export const aoMudar = (f) => (desenhar = f);
export const redesenhar = () => desenhar();

async function mudar(local, remoto) {
  const antes = e.d;
  e.d = local(antes);
  const depois = e.d;
  desenhar();
  try {
    await remoto();
    return true;
  } catch (erro) {
    if (e.d === depois) e.d = antes;
    else e.d = await e.api.carregar().catch(() => e.d); // já houve outra alteração por cima: ir buscar a verdade
    desenhar();
    aviso(erro.message, { erro: true });
    return false;
  }
}

export const criar = (tabela, linha) => {
  const nova = { id: crypto.randomUUID(), user_id: e.perfil.id, criado_em: new Date().toISOString(), ...linha };
  return mudar(
    (d) => ({ ...d, [tabela]: [...d[tabela], nova] }),
    () => e.api.inserir(tabela, nova),
  ).then((ok) => ok && nova);
};
export const actualizar = (tabela, id, campos) =>
  mudar(
    (d) => ({ ...d, [tabela]: d[tabela].map((x) => (x.id === id ? { ...x, ...campos } : x)) }),
    () => e.api.actualizar(tabela, id, campos),
  );
export const eliminar = (tabela, id) =>
  mudar(
    (d) => {
      const n = { ...d, [tabela]: d[tabela].filter((x) => x.id !== id) };
      const semConta = (x) => (x.conta_id === id ? { ...x, conta_id: null } : x);
      if (tabela === "objectivos") n.reforcos = d.reforcos.filter((r) => r.objectivo_id !== id);
      if (tabela === "contas") Object.assign(n, { despesas: d.despesas.map(semConta), rendimentos: d.rendimentos.map(semConta) });
      return n;
    },
    () => e.api.eliminar(tabela, id),
  );
export const achar = (tabela, id) => e.d[tabela].find((x) => x.id === id);

export async function mudarAcesso(id, campo, valor) {
  const p = e.perfis.find((x) => x.id === id);
  const antes = p[campo];
  p[campo] = valor;
  desenhar();
  try {
    await (campo === "estado" ? e.api.definirEstado(id, valor) : e.api.definirRole(id, valor));
    return true;
  } catch (erro) {
    p[campo] = antes;
    desenhar();
    aviso(erro.message, { erro: true });
    return false;
  }
}
