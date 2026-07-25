-- APAGA DEFINITIVAMENTE O HISTÓRICO DE ACESSOS ANTIGO
-- Execute uma única vez no SQL Editor do Supabase.

drop table if exists public.qr_access_logs cascade;
