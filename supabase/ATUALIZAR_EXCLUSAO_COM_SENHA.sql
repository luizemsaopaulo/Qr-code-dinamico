-- =========================================================
-- QR DINÂMICO - ATUALIZAÇÃO DA EXCLUSÃO COM SENHA
-- Rode este arquivo no SQL Editor do Supabase já instalado.
-- Depois configure a senha UMA ÚNICA VEZ no SQL Editor com:
-- select private.set_qr_delete_password('SUA_SENHA');
-- Não salve sua senha em arquivos publicados no GitHub.
-- =========================================================

create extension if not exists pgcrypto;

-- =========================================================
-- EXCLUSÃO PROTEGIDA POR SENHA
-- A senha NÃO fica no JavaScript nem no GitHub.
-- Configure-a uma única vez no SQL Editor usando:
-- select private.set_qr_delete_password('SUA_SENHA');
-- =========================================================

create schema if not exists private;

revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

create table if not exists private.app_secrets (
  secret_key text primary key,
  secret_value text not null,
  updated_at timestamptz not null default now()
);

revoke all on private.app_secrets from public, anon, authenticated;

create or replace function private.set_qr_delete_password(p_password text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, extensions, private
as $$
begin
  if p_password is null or length(p_password) < 4 then
    raise exception 'A senha de exclusão precisa ter pelo menos 4 caracteres.';
  end if;

  insert into private.app_secrets (secret_key, secret_value, updated_at)
  values (
    'qr_delete_password_hash',
    crypt(p_password, gen_salt('bf', 12)),
    now()
  )
  on conflict (secret_key) do update
  set secret_value = excluded.secret_value,
      updated_at = excluded.updated_at;
end;
$$;

revoke all on function private.set_qr_delete_password(text) from public, anon, authenticated;

create or replace function public.delete_qr_with_password(
  p_qr_id uuid,
  p_password text
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, extensions, private
as $$
declare
  v_hash text;
  v_deleted integer;
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado.' using errcode = '42501';
  end if;

  select secret_value
    into v_hash
  from private.app_secrets
  where secret_key = 'qr_delete_password_hash';

  if v_hash is null then
    raise exception 'Senha de exclusão ainda não configurada.';
  end if;

  if crypt(coalesce(p_password, ''), v_hash) <> v_hash then
    raise exception 'Senha de exclusão incorreta.';
  end if;

  delete from public.qr_links
  where id = p_qr_id;

  get diagnostics v_deleted = row_count;

  if v_deleted = 0 then
    raise exception 'QR não encontrado.';
  end if;

  return true;
end;
$$;

revoke all on function public.delete_qr_with_password(uuid, text) from public, anon;
grant execute on function public.delete_qr_with_password(uuid, text) to authenticated;

-- Bloqueia DELETE direto pela API.
-- A exclusão só pode ocorrer pela função acima, com a senha correta.
drop policy if exists "Administradores autenticados removem QR" on public.qr_links;
revoke delete on public.qr_links from anon, authenticated;

-- Concluído. Agora execute separadamente no SQL Editor:
-- select private.set_qr_delete_password('SUA_SENHA');
