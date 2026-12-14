-- F25 (2026-12-14): "Edicao de perfil (nome, avatar)" so tinha o nome.
-- `profiles.avatar_url` existia e era lida por MemberRow/AuditTrailPanel, mas
-- nada no produto gravava nela: nao havia bucket nem upload. Este migration
-- cria o bucket e as policies; a UI vive em
-- src/components/lux/settings/AvatarUploader.tsx (Configuracoes > Conta).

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

-- Cada usuario so escreve dentro da propria pasta `<uid>/...` (mesmo padrao
-- de `storage.foldername`, usado pelas policies oficiais do Supabase).
drop policy if exists "Avatares: leitura publica" on storage.objects;
create policy "Avatares: leitura publica"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Avatares: dono envia" on storage.objects;
create policy "Avatares: dono envia"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Avatares: dono substitui" on storage.objects;
create policy "Avatares: dono substitui"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Avatares: dono remove" on storage.objects;
create policy "Avatares: dono remove"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );