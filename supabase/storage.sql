-- ============================================================
-- Storage bucket для фото блюд
-- Запустить ПОСЛЕ schema.sql
-- ============================================================

-- Создаём bucket (публичный — фото видят все авторизованные пользователи)
insert into storage.buckets (id, name, public)
values ('dish-photos', 'dish-photos', true)
on conflict (id) do nothing;

-- Политики storage
create policy "dish-photos: upload own"
  on storage.objects for insert
  with check (bucket_id = 'dish-photos' and auth.role() = 'authenticated');

create policy "dish-photos: update own"
  on storage.objects for update
  using (bucket_id = 'dish-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "dish-photos: delete own"
  on storage.objects for delete
  using (bucket_id = 'dish-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "dish-photos: public read"
  on storage.objects for select
  using (bucket_id = 'dish-photos');
