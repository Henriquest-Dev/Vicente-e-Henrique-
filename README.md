# Moz Management

Gestão financeira e administrativa: rendimentos, despesas, contas, objectivos e relatórios num só lugar. Aplicação web instalável (PWA), em HTML, CSS e JavaScript, com Supabase (PostgreSQL) por trás.

## Experimentar

```sh
npm start        # http://localhost:4173, sem instalar nada
```

Sem Supabase configurado, abre em **modo demonstração**: dados fictícios, guardados só no dispositivo, com entrada como USER ou SUPER ADMIN.

## Pôr a funcionar a sério

1. Cria um projecto em [supabase.com](https://supabase.com). Precisa de PostgreSQL 15 ou mais recente.
2. **SQL Editor → New query**: cola `supabase/schema.sql` e corre.
3. **Project Settings → API**: copia o URL e a chave *publishable* (ou *anon*) para `js/config.js`. Nunca a chave *secret* / *service_role*.
4. Publica a pasta. No Netlify não há passo de build; o `netlify.toml` já trata dos cabeçalhos de segurança.
5. **Authentication → URL Configuration**: põe o endereço do site em *Site URL* e *Redirect URLs*, para as mensagens de confirmação e recuperação voltarem ao sítio certo.
6. Pede acesso na própria aplicação e torna-te SUPER ADMIN no SQL Editor:

   ```sql
   update public.perfis set role = 'SUPER_ADMIN', estado = 'activo' where email = 'o-teu@email.com';
   ```

A partir daí, os outros pedidos aprovam-se na aplicação.

## Quem faz o quê

| | SUPER ADMIN | USER |
| --- | --- | --- |
| Aprovar, rejeitar, activar e desactivar contas | sim | |
| Mudar funções e permissões gerais | sim | |
| Despesas, rendimentos, objectivos, contas, relatórios, CSV | | só os seus |

- As regras estão na base de dados (Row Level Security), não só na interface. O SUPER ADMIN **não** consegue ler os dados financeiros de ninguém.
- Uma conta desactivada perde o acesso aos dados no momento, mesmo com a sessão aberta.
- «Relatórios» e «Exportar CSV», em Permissões, apenas escondem os ecrãs: os dados são do próprio utilizador. «Objectivos» e «Novos pedidos» são impostos também na base de dados.

## Como se fazem as contas

- **Nas contas** = saldos iniciais + rendimentos − despesas **pagas**. Planeadas e por pagar ainda não mexem no saldo.
- **Saldo disponível** = nas contas − guardado em objectivos.
- Passar uma despesa para «Paga» põe-lhe a data de hoje.

## Código

| | |
| --- | --- |
| `js/app.js` | arranque, navegação, acções |
| `js/vistas/`, `js/formularios.js` | ecrãs e folhas |
| `js/quadro.js` | arrastar cartões (rato, toque longo); o menu «Mover» faz o mesmo pelo teclado |
| `js/tecidos.js` | as capulanas dos objectivos |
| `js/calculos.js`, `js/formato.js` | contas, datas, meticais, CSV |
| `js/dados-supabase.js`, `js/dados-demo.js` | as duas fontes de dados, com a mesma interface |
| `sw.js` | abrir sem internet (os dados do Supabase nunca ficam em cache) |

Testes: `npm test` para os cálculos; `sh tests/rls.sh` para as regras de acesso, num PostgreSQL local.

Incluídos no repositório: supabase-js (MIT), ícones Lucide (ISC), letras Bricolage Grotesque e Plus Jakarta Sans (OFL).
