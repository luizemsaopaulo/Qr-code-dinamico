-- =========================================================
-- QR DINÂMICO - INSTALAÇÃO SEM HISTÓRICO DE ACESSOS
-- Suporta vários QR Codes e não registra leituras.
-- =========================================================

create extension if not exists pgcrypto;

create table if not exists public.qr_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null default 'QR principal',
  destination_type text not null default 'whatsapp'
    check (destination_type in ('whatsapp', 'url')),
  phone text,
  message text,
  custom_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_qr_links_updated_at on public.qr_links;

create trigger trg_qr_links_updated_at
before update on public.qr_links
for each row
execute function public.set_updated_at();

insert into public.qr_links (
  slug,
  label,
  destination_type,
  phone,
  message,
  custom_url,
  active
)
values (
  'principal',
  'WhatsApp principal',
  'whatsapp',
  '5511947406124',
  '',
  null,
  true
)
on conflict (slug) do nothing;

alter table public.qr_links enable row level security;

drop policy if exists "Leitura publica de QR ativo" on public.qr_links;
create policy "Leitura publica de QR ativo"
on public.qr_links
for select
to anon
using (active = true);

drop policy if exists "Administradores autenticados leem QR" on public.qr_links;
create policy "Administradores autenticados leem QR"
on public.qr_links
for select
to authenticated
using (true);

drop policy if exists "Administradores autenticados inserem QR" on public.qr_links;
create policy "Administradores autenticados inserem QR"
on public.qr_links
for insert
to authenticated
with check (true);

drop policy if exists "Administradores autenticados atualizam QR" on public.qr_links;
create policy "Administradores autenticados atualizam QR"
on public.qr_links
for update
to authenticated
using (true)
with check (true);

drop policy if exists "Administradores autenticados removem QR" on public.qr_links;
create policy "Administradores autenticados removem QR"
on public.qr_links
for delete
to authenticated
using (true);

-- SEGURANÇA:
-- Em Authentication > Providers > Email, desative novos cadastros públicos.
-- Em Authentication > Users, mantenha somente usuários administradores.
