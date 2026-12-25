-- Testa as regras de acesso num PostgreSQL vazio, imitando o mínimo do Supabase.
-- Uso: ver tests/rls.sh. Nunca correr na base de dados real.
\set ON_ERROR_STOP on
\set QUIET on
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
end $$;
create schema auth;
grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated; -- como o Supabase faz
\i supabase/schema.sql
\i supabase/schema.sql

create function public.t_falha(q text, nome text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok   %', nome; return; end;
  raise exception 'FALHOU: % (devia ter sido recusado)', nome;
end $$;
create function public.t_n(q text, n int, nome text) returns void language plpgsql as $$
declare r int;
begin
  execute q into r;
  if r is distinct from n then raise exception 'FALHOU: % (esperado %, veio %)', nome, n, r; end if;
  raise notice 'ok   %', nome;
end $$;
grant execute on function public.t_falha(text,text), public.t_n(text,int,text) to public;

insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a','admin@x.mz','{"nome":"Admin","role":"SUPER_ADMIN"}'),
 ('00000000-0000-0000-0000-000000000001','ana@x.mz','{"nome":"Ana"}'),
 ('00000000-0000-0000-0000-000000000002','rui@x.mz','{}');
select t_n($$select count(*) from perfis where role='USER' and estado='pendente'$$, 3, 'todos entram como USER pendente, mesmo a pedir outro role');
update perfis set role='SUPER_ADMIN', estado='activo' where email='admin@x.mz';

set role anon;
select t_falha('select * from perfis', 'anónimo não lê perfis');
select t_falha('select * from despesas', 'anónimo não lê despesas');
select t_n('select pedidos_abertos()::int', 1, 'anónimo sabe se os pedidos estão abertos');

set role authenticated;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select t_falha($$insert into contas(nome) values('X')$$, 'pendente não regista nada');
select t_falha($$update perfis set estado='activo'$$, 'não se aprova a si próprio');
select t_falha($$update perfis set role='SUPER_ADMIN'$$, 'não se promove a si próprio');
select t_falha($$select admin_definir_estado('00000000-0000-0000-0000-000000000001','activo')$$, 'USER não usa funções de admin');
select t_n('select count(*) from perfis', 1, 'só vê o próprio perfil');
with u as (update sistema set permitir_exportar=false returning 1) select t_n('select permitir_exportar::int from sistema', 1, 'USER não muda permissões');

set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select t_n('select count(*) from perfis', 3, 'admin vê todos os perfis');
select admin_definir_estado('00000000-0000-0000-0000-000000000001','activo');
select admin_definir_estado('00000000-0000-0000-0000-000000000002','activo');
select t_falha($$select admin_definir_estado('00000000-0000-0000-0000-00000000000a','inactivo')$$, 'admin não se desactiva');
select t_falha($$select admin_definir_estado('00000000-0000-0000-0000-000000000001','xpto')$$, 'estado inválido recusado');

set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
insert into contas(id,nome) values('10000000-0000-0000-0000-000000000001','M-Pesa');
insert into despesas(conta_id,descricao,valor,data) values('10000000-0000-0000-0000-000000000001','Chapa',50,'2026-01-01');
insert into objectivos(id,nome,valor_alvo) values('20000000-0000-0000-0000-000000000001','Casa',1000);
insert into reforcos(objectivo_id,valor,data) values('20000000-0000-0000-0000-000000000001',100,'2026-01-01');
select t_falha($$insert into reforcos(objectivo_id,valor,data) values('20000000-0000-0000-0000-000000000001',-101,'2026-01-01')$$, 'não retira mais do que guardou');
select t_falha($$insert into despesas(descricao,valor,data) values('X',-5,'2026-01-01')$$, 'valor negativo recusado');

set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select t_n('select count(*) from despesas', 0, 'não vê despesas de outra pessoa');
select t_falha($$insert into despesas(user_id,descricao,valor,data) values('00000000-0000-0000-0000-000000000001','X',5,'2026-01-01')$$, 'não escreve em nome de outra pessoa');
select t_falha($$insert into despesas(conta_id,descricao,valor,data) values('10000000-0000-0000-0000-000000000001','X',5,'2026-01-01')$$, 'não usa a conta de outra pessoa');
select t_falha($$insert into reforcos(objectivo_id,valor,data) values('20000000-0000-0000-0000-000000000001',5,'2026-01-01')$$, 'não mexe no objectivo de outra pessoa');
delete from despesas; 

set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select t_n('select count(*) from despesas', 0, 'admin não vê o dinheiro dos utilizadores');
update sistema set permitir_objectivos=false, aceitar_pedidos=false;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select t_n('select count(*) from despesas', 1, 'ninguém apagou a despesa da Ana');
select t_falha($$insert into objectivos(nome,valor_alvo) values('Carro',5)$$, 'objectivos desligados: não cria');
select t_n('select count(*) from objectivos', 1, 'objectivos desligados: continua a ver');
delete from contas;
select t_n('select count(*) from despesas where conta_id is null and user_id is not null', 1, 'eliminar conta mantém a despesa');
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select admin_definir_estado('00000000-0000-0000-0000-000000000001','inactivo');
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select t_n('select count(*) from despesas', 0, 'conta desactivada perde o acesso imediatamente');
reset role;
select t_falha($$insert into auth.users values('00000000-0000-0000-0000-000000000003','z@x.mz','{}')$$, 'pedidos fechados: não entra ninguém novo');
\echo Todas as regras de acesso passaram.
