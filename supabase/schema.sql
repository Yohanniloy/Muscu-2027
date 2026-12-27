-- ============================================================
-- MUSCU 2027 — Schéma de la base de données Supabase
-- ============================================================
-- Mode d'emploi (voir aussi README.md) :
--   1. Ouvre ton projet sur https://supabase.com
--   2. Menu de gauche : « SQL Editor » → « New query »
--   3. Colle TOUT ce fichier et clique sur « Run ».
--   4. C'est tout : les tables, la sécurité (RLS) et les index
--      sont créés. Tu peux relancer ce fichier sans risque :
--      il ne détruit aucune donnée existante.
--
-- Principe de sécurité : chaque ligne appartient à UN utilisateur
-- (colonne user_id). La Row Level Security (RLS) garantit que
-- personne ne peut lire ou modifier les données d'un autre,
-- même avec la clé publique « anon ». L'application est prévue
-- pour un seul utilisateur (toi), mais la protection est réelle.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- Bibliothèque d'exercices ----------
create table if not exists public.exercises (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null,
  muscle      text not null,           -- Épaules, Dos, Pectoraux, Biceps, Triceps, Jambes, Abdos
  equipment   text not null default 'Haltères',
  kind        text not null default 'isolation',  -- isolation | compose | jambes
  custom      boolean not null default false,
  favorite    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------- Blocs d'entraînement (périodes de 6 semaines) ----------
create table if not exists public.blocks (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  number      integer not null,
  name        text not null,
  starts_on   date,
  ends_on     date,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------- Séances (modèles) ----------
create table if not exists public.sessions (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  block_id    text references public.blocks (id) on delete cascade,
  name        text not null,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- Exercices d'une séance modèle ----------
create table if not exists public.session_exercises (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id  text not null references public.sessions (id) on delete cascade,
  exercise_id text not null,
  sort_order  integer not null default 0,
  sets        integer not null default 3,
  rep_min     integer not null default 8,
  rep_max     integer not null default 12,
  rest_sec    integer not null default 60
);

-- ---------- Planning hebdomadaire (jours choisis) ----------
create table if not exists public.week_plans (
  id          text primary key,        -- format : "2027-W05"
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_key    text not null,
  days        jsonb not null default '[]'::jsonb,  -- ex. ["2027-02-01","2027-02-03","2027-02-06"]
  updated_at  timestamptz not null default now(),
  unique (user_id, week_key)
);

-- ---------- Séances réalisées (historique, jamais effacé) ----------
create table if not exists public.workouts (
  id            text primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id    text,                  -- modèle d'origine (peut avoir été supprimé depuis)
  session_name  text not null,
  date          date not null,
  finished      boolean not null default false,
  created_at    timestamptz not null default now()
);

-- ---------- Séries d'une séance réalisée ----------
-- Une ligne par série. done = true => série validée : c'est
-- l'historique de progression, conservé même si l'exercice est
-- ensuite retiré d'une séance ou de la bibliothèque.
create table if not exists public.workout_sets (
  id            text primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id    text not null references public.workouts (id) on delete cascade,
  exercise_id   text not null,
  exercise_name text not null,
  sort_order    integer not null default 0,   -- ordre de l'exercice dans la séance
  set_index     integer not null default 0,   -- numéro de la série dans l'exercice
  target_min    integer,
  target_max    integer,
  rest_sec      integer not null default 60,
  load_kg       numeric,
  reps          integer,
  done          boolean not null default false,
  removed_today boolean not null default false  -- exercice retiré « juste pour aujourd'hui »
);

-- ---------- Réglages (thème, etc.) ----------
create table if not exists public.settings (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  theme       text not null default 'auto',   -- clair | sombre | auto
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY : chacun ne voit QUE ses propres lignes.
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array['exercises','blocks','sessions','session_exercises','week_plans','workouts','workout_sets','settings']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "mes donnees" on public.%I', t);
    if t = 'settings' then
      execute format('create policy "mes donnees" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    else
      execute format('create policy "mes donnees" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    end if;
  end loop;
end $$;

-- ============================================================
-- INDEX (pour que l'appli reste rapide quand l'historique grandit)
-- ============================================================
create index if not exists idx_exercises_user        on public.exercises (user_id);
create index if not exists idx_sessions_block        on public.sessions (user_id, block_id, sort_order);
create index if not exists idx_se_session            on public.session_exercises (user_id, session_id, sort_order);
create index if not exists idx_weekplans_user_week   on public.week_plans (user_id, week_key);
create index if not exists idx_workouts_user_date    on public.workouts (user_id, date desc);
create index if not exists idx_wsets_workout         on public.workout_sets (user_id, workout_id, sort_order, set_index);
create index if not exists idx_wsets_exercise_done   on public.workout_sets (user_id, exercise_id, done);
