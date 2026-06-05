-- ============================================================
-- КБЖУ Tracker — схема базы данных
-- Запустить в Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Профили пользователей (дневные нормы)
create table if not exists profiles (
  id         uuid references auth.users(id) on delete cascade primary key,
  goal_calories numeric,
  goal_protein  numeric,
  goal_fat      numeric,
  goal_carbs    numeric,
  updated_at    timestamp with time zone default now()
);

-- Автоматически создаём профиль при регистрации
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. База блюд (общая для всех пользователей)
create table if not exists dishes (
  id         uuid default gen_random_uuid() primary key,
  user_id    uuid references auth.users(id) on delete cascade not null,
  name       text not null,
  calories   numeric not null check (calories >= 0),
  protein    numeric not null check (protein >= 0),
  fat        numeric not null check (fat >= 0),
  carbs      numeric not null check (carbs >= 0),
  photo_url  text,
  created_at timestamp with time zone default now()
);

create index if not exists dishes_name_idx on dishes using gin(to_tsvector('simple', name));

-- 3. Записи питания по дням
create table if not exists food_entries (
  id         uuid default gen_random_uuid() primary key,
  user_id    uuid references auth.users(id) on delete cascade not null,
  date       date not null,
  dish_id    uuid references dishes(id) on delete restrict not null,
  grams      numeric not null check (grams > 0),
  calories   numeric not null,
  protein    numeric not null,
  fat        numeric not null,
  carbs      numeric not null,
  note       text,
  created_at timestamp with time zone default now()
);

create index if not exists food_entries_user_date_idx on food_entries(user_id, date);

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================

alter table profiles    enable row level security;
alter table dishes      enable row level security;
alter table food_entries enable row level security;

-- profiles: только свой профиль
create policy "profiles: select own" on profiles for select using (auth.uid() = id);
create policy "profiles: update own" on profiles for update using (auth.uid() = id);

-- dishes: читают все авторизованные, пишет только владелец
create policy "dishes: select all"   on dishes for select using (auth.role() = 'authenticated');
create policy "dishes: insert own"   on dishes for insert with check (auth.uid() = user_id);
create policy "dishes: update own"   on dishes for update using (auth.uid() = user_id);
create policy "dishes: delete own"   on dishes for delete using (auth.uid() = user_id);

-- food_entries: только свои записи
create policy "entries: select own" on food_entries for select using (auth.uid() = user_id);
create policy "entries: insert own" on food_entries for insert with check (auth.uid() = user_id);
create policy "entries: update own" on food_entries for update using (auth.uid() = user_id);
create policy "entries: delete own" on food_entries for delete using (auth.uid() = user_id);
