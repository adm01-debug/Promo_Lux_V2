-- F25 (2026-12-14): "Edicao de perfil (nome, avatar)" so tinha o nome.
-- `profiles.avatar_url` existia e era lida por MemberRow/AuditTrailPanel, mas
-- nada no produto gravava nela: nao havia bucket nem upload. Este migration
-- cria o bucket; a UI vive em
-- src/components/lux/settings/AvatarUploader.tsx (Configuracoes > Conta).
--
-- Sem policy em `storage.objects`, de proposito - mesmo padrao de
-- 20261126140000_job_exports_bucket.sql. Dois motivos:
--   1. `scripts/check-migrations.sh` rejeita policy nova em schema gerenciado
--      pelo Supabase (as historicas ficam como aviso [legado], as novas viram
--      erro de CI);
--   2. o `service_role` fica fora do navegador: quem escreve e a edge function
--      `profile-avatar`, que valida sessao, tipo e tamanho antes do upload.
-- Leitura nao precisa de policy: bucket publico serve por
-- /storage/v1/object/public/avatars/<uid>/avatar.<ext>.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,                          -- publico: <img src> direto, sem URL assinada
  2097152,                       -- 2 MB, suficiente para foto de perfil
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
