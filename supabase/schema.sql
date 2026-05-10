-- ============================================================
-- EngLearn — Supabase Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────
-- Table: users
-- ─────────────────────────────────────────
create table if not exists public.users (
  id               uuid primary key default uuid_generate_v4(),
  email            text unique not null,
  plan             text not null default 'free' check (plan in ('free', 'pro', 'max')),
  usage_today      integer not null default 0,
  image_today      integer not null default 0,
  usage_reset_at   timestamptz not null default now(),
  omise_customer_id text,
  plan_expires_at  timestamptz,
  created_at       timestamptz not null default now()
);

-- ─────────────────────────────────────────
-- Table: translations
-- ─────────────────────────────────────────
create table if not exists public.translations (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references public.users(id) on delete cascade,
  input_text  text not null,
  output_json jsonb not null,
  created_at  timestamptz not null default now()
);

create index if not exists translations_user_id_idx on public.translations(user_id);

-- ─────────────────────────────────────────
-- Table: vocab_book
-- ─────────────────────────────────────────
create table if not exists public.vocab_book (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid references public.users(id) on delete cascade,
  word_en       text not null,
  word_th       text not null,
  reading_th    text,
  ipa           text,
  word_type     text,
  frequency     integer default 3,
  example       text,
  example_th    text,
  related_words text[],
  saved_at      timestamptz not null default now()
);

create index if not exists vocab_book_user_id_idx on public.vocab_book(user_id);
create unique index if not exists vocab_book_user_word_idx on public.vocab_book(user_id, word_en);

-- ─────────────────────────────────────────
-- Row Level Security (RLS)
-- ─────────────────────────────────────────

-- users table
alter table public.users enable row level security;

create policy "Users can view own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

-- translations table
alter table public.translations enable row level security;

create policy "Users can view own translations"
  on public.translations for select
  using (auth.uid() = user_id);

create policy "Users can insert own translations"
  on public.translations for insert
  with check (auth.uid() = user_id);

-- vocab_book table
alter table public.vocab_book enable row level security;

create policy "Users can view own vocab"
  on public.vocab_book for select
  using (auth.uid() = user_id);

create policy "Users can insert own vocab"
  on public.vocab_book for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own vocab"
  on public.vocab_book for delete
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────
-- Function: auto-create user on signup
-- ─────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
