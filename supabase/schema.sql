-- Moz Management: base de dados completa.
-- Supabase → SQL Editor → New query → colar tudo → Run. Pode ser corrido mais do que uma vez.
--
-- Princípio: o browser fala directamente com o Supabase, por isso as regras vivem AQUI.
-- Esconder um botão na interface não protege nada; estas políticas protegem.

create schema if not exists privado;

-- ───────────── Tabelas ─────────────

create table if not exists public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  nome        text not null check (char_length(nome) between 1 and 80),
  role        text not null default 'USER' check (role in ('SUPER_ADMIN', 'USER')),
  estado      text not null default 'pendente' check (estado in ('pendente', 'activo', 'inactivo', 'rejeitado')),
  criado_em   timestamptz not null default now(),
  decidido_em timestamptz
);

-- Permissões gerais: uma única linha.
create table if not exists public.sistema (
  id                    boolean primary key default true check (id),
  aceitar_pedidos       boolean not null default true,
  permitir_objectivos   boolean not null default true,
  permitir_relatorios   boolean not null default true,
  permitir_exportar     boolean not null default true
);
insert into public.sistema (id) values (true) on conflict do nothing;

create table if not exists public.contas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome          text not null check (char_length(nome) between 1 and 60),
  tipo          text not null default 'dinheiro' check (char_length(tipo) <= 20),
  saldo_inicial numeric(14, 2) not null default 0,
  criado_em     timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.rendimentos (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  conta_id  uuid,
  descricao text not null check (char_length(descricao) between 1 and 120),
  valor     numeric(14, 2) not null check (valor > 0),
  data      date not null,
  criado_em timestamptz not null default now(),
  -- chave composta: impossível apontar para a conta de outra pessoa
  foreign key (conta_id, user_id) references public.contas (id, user_id) on delete set null (conta_id)
);

create table if not exists public.despesas (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  conta_id  uuid,
  descricao text not null check (char_length(descricao) between 1 and 120),
  valor     numeric(14, 2) not null check (valor > 0),
  categoria text not null default 'outros' check (char_length(categoria) <= 20),
  estado    text not null default 'paga' check (estado in ('planeada', 'por_pagar', 'paga')),
  data      date not null,
  criado_em timestamptz not null default now(),
  foreign key (conta_id, user_id) references public.contas (id, user_id) on delete set null (conta_id)
);

create table if not exists public.objectivos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome       text not null check (char_length(nome) between 1 and 80),
  valor_alvo numeric(14, 2) not null check (valor_alvo > 0),
  prazo      date,
  estado     text not null default 'a_poupar' check (estado in ('ideia', 'a_poupar', 'em_pausa', 'alcancado')),
  tecido     smallint not null default 0 check (tecido between 0 and 5),
  criado_em  timestamptz not null default now(),
  unique (id, user_id)
);

-- Dinheiro posto de lado para um objectivo (positivo) ou retirado dele (negativo).
create table if not exists public.reforcos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  objectivo_id uuid not null,
  valor        numeric(14, 2) not null check (valor <> 0),
  data         date not null,
  criado_em    timestamptz not null default now(),
  foreign key (objectivo_id, user_id) references public.objectivos (id, user_id) on delete cascade
);

create index if not exists contas_user on public.contas (user_id);
create index if not exists rendimentos_user_data on public.rendimentos (user_id, data desc);
create index if not exists despesas_user_data on public.despesas (user_id, data desc);
create index if not exists objectivos_user on public.objectivos (user_id);
create index if not exists reforcos_user on public.reforcos (user_id);
create index if not exists reforcos_objectivo on public.reforcos (objectivo_id);

-- ───────────── Funções de apoio (fora da API pública) ─────────────

create or replace function privado.activo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and estado = 'activo');
$$;

create or replace function privado.super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and estado = 'activo' and role = 'SUPER_ADMIN');
$$;

create or replace function privado.objectivos_permitidos() returns boolean
language sql stable security definer set search_path = '' as $$
  select permitir_objectivos from public.sistema;
$$;

-- Cada conta nova entra como pedido pendente, sempre com o role USER.
create or replace function privado.novo_utilizador() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not (select aceitar_pedidos from public.sistema) then
    raise exception 'Os novos pedidos de acesso estão fechados.';
  end if;
  insert into public.perfis (id, email, nome)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''), split_part(coalesce(new.email, 'Utilizador'), '@', 1)), 80)
  );
  return new;
end;
$$;
drop trigger if exists ao_criar_utilizador on auth.users;
create trigger ao_criar_utilizador after insert on auth.users
  for each row execute function privado.novo_utilizador();

-- Não se retira de um objectivo mais do que lá está.
create or replace function privado.verificar_reforco() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.objectivos where id = new.objectivo_id for update;
  if (select coalesce(sum(valor), 0) from public.reforcos where objectivo_id = new.objectivo_id) + new.valor < 0 then
    raise exception 'O objectivo não tem esse valor guardado.';
  end if;
  return new;
end;
$$;
drop trigger if exists ao_reforcar on public.reforcos;
create trigger ao_reforcar before insert on public.reforcos
  for each row execute function privado.verificar_reforco();

-- ───────────── Funções chamadas pela aplicação ─────────────

create or replace function public.pedidos_abertos() returns boolean
language sql stable security definer set search_path = '' as $$
  select aceitar_pedidos from public.sistema;
$$;

create or replace function public.admin_definir_estado(alvo uuid, novo_estado text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.super_admin() then raise exception 'Só o SUPER ADMIN pode mudar acessos.' using errcode = '42501'; end if;
  if alvo = auth.uid() then raise exception 'Não podes mudar o teu próprio acesso.'; end if;
  update public.perfis set estado = novo_estado, decidido_em = now() where id = alvo;
  if not found then raise exception 'Utilizador não encontrado.'; end if;
end;
$$;

create or replace function public.admin_definir_role(alvo uuid, novo_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.super_admin() then raise exception 'Só o SUPER ADMIN pode mudar funções.' using errcode = '42501'; end if;
  if alvo = auth.uid() then raise exception 'Não podes mudar a tua própria função.'; end if;
  update public.perfis set role = novo_role where id = alvo;
  if not found then raise exception 'Utilizador não encontrado.'; end if;
end;
$$;

-- ───────────── Permissões e Row Level Security ─────────────

revoke all on public.perfis, public.sistema, public.contas, public.rendimentos, public.despesas, public.objectivos, public.reforcos from anon, authenticated;
revoke execute on function public.pedidos_abertos(), public.admin_definir_estado(uuid, text), public.admin_definir_role(uuid, text) from public, anon, authenticated;
revoke execute on all functions in schema privado from public, anon, authenticated;

grant usage on schema privado to authenticated;
grant execute on function privado.activo(), privado.super_admin(), privado.objectivos_permitidos() to authenticated;
grant execute on function public.pedidos_abertos() to anon, authenticated;
grant execute on function public.admin_definir_estado(uuid, text), public.admin_definir_role(uuid, text) to authenticated;

grant select on public.perfis, public.sistema to authenticated;
grant update (nome) on public.perfis to authenticated; -- nunca role nem estado
grant update (aceitar_pedidos, permitir_objectivos, permitir_relatorios, permitir_exportar) on public.sistema to authenticated;
grant select, insert, update, delete on public.contas, public.rendimentos, public.despesas, public.objectivos, public.reforcos to authenticated;

alter table public.perfis enable row level security;
alter table public.sistema enable row level security;

drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = (select auth.uid()) or (select privado.super_admin()));
drop policy if exists perfis_editar on public.perfis;
create policy perfis_editar on public.perfis for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists sistema_ver on public.sistema;
create policy sistema_ver on public.sistema for select to authenticated using (true);
drop policy if exists sistema_editar on public.sistema;
create policy sistema_editar on public.sistema for update to authenticated
  using ((select privado.super_admin())) with check ((select privado.super_admin()));

-- Dados financeiros: só o próprio dono, e só com a conta activa.
-- O SUPER ADMIN gere acessos mas NÃO vê o dinheiro de ninguém.
do $$
declare t text;
begin
  foreach t in array array['contas', 'rendimentos', 'despesas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated
      using (user_id = (select auth.uid()) and (select privado.activo()))
      with check (user_id = (select auth.uid()) and (select privado.activo()))', t);
  end loop;
  -- Objectivos desligados: continuam a poder ser lidos (contam para o saldo), mas não alterados.
  foreach t in array array['objectivos', 'reforcos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono_ver on public.%I', t);
    execute format('drop policy if exists dono_criar on public.%I', t);
    execute format('drop policy if exists dono_editar on public.%I', t);
    execute format('drop policy if exists dono_eliminar on public.%I', t);
    execute format('create policy dono_ver on public.%I for select to authenticated
      using (user_id = (select auth.uid()) and (select privado.activo()))', t);
    execute format('create policy dono_criar on public.%I for insert to authenticated
      with check (user_id = (select auth.uid()) and (select privado.activo()) and (select privado.objectivos_permitidos()))', t);
    execute format('create policy dono_eliminar on public.%I for delete to authenticated
      using (user_id = (select auth.uid()) and (select privado.activo()) and (select privado.objectivos_permitidos()))', t);
  end loop;
  create policy dono_editar on public.objectivos for update to authenticated
    using (user_id = (select auth.uid()) and (select privado.activo()) and (select privado.objectivos_permitidos()))
    with check (user_id = (select auth.uid()) and (select privado.activo()) and (select privado.objectivos_permitidos()));
end $$;
revoke update on public.reforcos from authenticated; -- um reforço corrige-se com outro, não se reescreve

-- ───────────── Primeiro SUPER ADMIN ─────────────
-- 1. Cria a tua conta na aplicação. 2. Corre isto com o teu email:
--
--   update public.perfis set role = 'SUPER_ADMIN', estado = 'activo' where email = 'o-teu@email.com';
