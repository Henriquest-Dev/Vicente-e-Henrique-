// Ligação ao Supabase. Mesma interface que dados-demo.js.

const carregarBiblioteca = () =>
  new Promise((ok, erro) => {
    const s = document.createElement("script");
    s.src = "vendor/supabase.js";
    s.onload = ok;
    s.onerror = () => erro(new Error("Não foi possível carregar a aplicação. Verifica a ligação à internet."));
    document.head.append(s);
  });

const MENSAGENS = [
  [/invalid login credentials/i, "Email ou palavra-passe errados."],
  [/email not confirmed/i, "Falta confirmares o email. Abre a mensagem que te enviámos."],
  [/already registered/i, "Já existe uma conta com esse email. Usa «Entrar»."],
  [/password should be|weak.?password/i, "Escolhe uma palavra-passe mais forte, com pelo menos 8 caracteres."],
  [/different from the old/i, "A palavra-passe nova tem de ser diferente da actual."],
  [/rate limit|too many|security purposes/i, "Demasiadas tentativas. Espera um minuto e tenta outra vez."],
  [/database error saving/i, "Os novos pedidos de acesso estão fechados."],
  [/failed to fetch|networkerror|load failed/i, "Sem ligação à internet. Nada foi guardado."],
  [/row-level security|permission denied/i, "Não tens permissão para fazer isto."],
  [/jwt|refresh token/i, "A sessão expirou. Entra outra vez."],
];
function traduzir(erro) {
  const m = erro?.message ?? String(erro);
  return new Error(MENSAGENS.find(([re]) => re.test(m))?.[1] ?? m);
}
async function ok(promessa) {
  let r;
  try {
    r = await promessa;
  } catch (e) {
    throw traduzir(e);
  }
  if (r.error) throw traduzir(r.error);
  return r.data;
}

export async function criarSupabase(url, chave) {
  await carregarBiblioteca();
  const sb = window.supabase.createClient(url, chave);
  const voltarA = location.origin + location.pathname;
  const ouvintes = new Set();
  let recuperar = false;
  sb.auth.onAuthStateChange((evento) => {
    if (evento === "PASSWORD_RECOVERY") recuperar = true;
    // fora do callback: chamar o Supabase aqui dentro bloqueia a biblioteca
    if (evento === "PASSWORD_RECOVERY" || evento === "SIGNED_OUT") setTimeout(() => ouvintes.forEach((f) => f(evento)), 0);
  });

  // O Supabase devolve no máximo 1000 linhas por pedido: ler por páginas.
  async function tudo(tabela) {
    const linhas = [];
    for (let de = 0; ; de += 1000) {
      const p = await ok(sb.from(tabela).select("*").order("id").range(de, de + 999));
      linhas.push(...p);
      if (p.length < 1000) return linhas;
    }
  }

  return {
    demo: false,
    aoMudarSessao: (f) => ouvintes.add(f),
    emRecuperacao: () => recuperar,
    async perfil() {
      const { session } = await ok(sb.auth.getSession());
      if (!session) return null;
      return ok(sb.from("perfis").select("*").eq("id", session.user.id).maybeSingle());
    },
    entrar: (email, senha) => ok(sb.auth.signInWithPassword({ email, password: senha })),
    async registar({ nome, email, senha }) {
      const r = await ok(sb.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: voltarA } }));
      return r.session ? "sessao" : "confirmar";
    },
    sair: () => sb.auth.signOut({ scope: "local" }),
    recuperar: (email) => ok(sb.auth.resetPasswordForEmail(email, { redirectTo: voltarA })),
    async novaSenha(senha) {
      await ok(sb.auth.updateUser({ password: senha }));
      recuperar = false;
    },
    pedidosAbertos: () => ok(sb.rpc("pedidos_abertos")),
    mudarNome: async (id, nome) => void (await ok(sb.from("perfis").update({ nome }).eq("id", id))),

    async carregar() {
      const nomes = ["contas", "rendimentos", "despesas", "objectivos", "reforcos"];
      const listas = await Promise.all(nomes.map(tudo));
      return Object.fromEntries(nomes.map((n, i) => [n, listas[i]]));
    },
    inserir: async (tabela, linha) => void (await ok(sb.from(tabela).insert(linha))),
    // .select() devolve as linhas mexidas: zero linhas quer dizer que a base de dados recusou
    async actualizar(tabela, id, campos) {
      const r = await ok(sb.from(tabela).update(campos).eq("id", id).select("id"));
      if (!r.length) throw new Error("A alteração não foi aceite. Actualiza a página e tenta outra vez.");
    },
    async eliminar(tabela, id) {
      const r = await ok(sb.from(tabela).delete().eq("id", id).select("id"));
      if (!r.length) throw new Error("Não foi possível eliminar. Actualiza a página e tenta outra vez.");
    },

    sistema: () => ok(sb.from("sistema").select("*").single()),
    async mudarSistema(campos) {
      const r = await ok(sb.from("sistema").update(campos).eq("id", true).select("id"));
      if (!r.length) throw new Error("Não tens permissão para fazer isto.");
    },
    perfis: () => tudo("perfis"),
    definirEstado: (alvo, novo_estado) => ok(sb.rpc("admin_definir_estado", { alvo, novo_estado })),
    definirRole: (alvo, novo_role) => ok(sb.rpc("admin_definir_role", { alvo, novo_role })),
  };
}
