-- Phase 1 : archive des réponses, cache, journal d'audit, étiquettes.
-- Toutes les tables ont la Row Level Security : chaque utilisateur ne voit que ses propres lignes.

-- Niveau de certitude commun à toute l'application.
do $$ begin
  create type certainty as enum ('etabli', 'probable', 'hypothese');
exception when duplicate_object then null; end $$;

do $$ begin
  create type chain as enum ('bitcoin', 'ethereum', 'tron');
exception when duplicate_object then null; end $$;

------------------------------------------------------------------------------
-- Archive permanente des réponses brutes des API (texte exact, dédoublonné par SHA-256).
------------------------------------------------------------------------------
create table if not exists public.api_responses (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sha256     text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  body       text not null,
  byte_size  integer not null check (byte_size >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, sha256),
  -- L'empreinte doit correspondre exactement au contenu stocké.
  constraint api_responses_hash_matches check (encode(sha256(convert_to(body, 'UTF8')), 'hex') = sha256)
);

alter table public.api_responses enable row level security;

create policy "api_responses: lecture des siennes" on public.api_responses
  for select to authenticated using (user_id = auth.uid());
create policy "api_responses: ajout des siennes" on public.api_responses
  for insert to authenticated with check (user_id = auth.uid());
-- Pas de modification ni de suppression : c'est une pièce d'audit.

------------------------------------------------------------------------------
-- Cache à durée limitée : clé de requête → réponse archivée.
------------------------------------------------------------------------------
create table if not exists public.api_cache (
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cache_key       text not null check (cache_key ~ '^[0-9a-f]{64}$'),
  provider        text not null,
  request_url     text not null,
  response_sha256 text not null,
  fetched_at      timestamptz not null default now(),
  expires_at      timestamptz not null,
  primary key (user_id, cache_key),
  foreign key (user_id, response_sha256) references public.api_responses (user_id, sha256)
);

create index if not exists api_cache_expires_idx on public.api_cache (expires_at);

alter table public.api_cache enable row level security;

create policy "api_cache: lecture des siennes" on public.api_cache
  for select to authenticated using (user_id = auth.uid());
create policy "api_cache: ajout des siennes" on public.api_cache
  for insert to authenticated with check (user_id = auth.uid());
create policy "api_cache: mise à jour des siennes" on public.api_cache
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "api_cache: suppression des siennes" on public.api_cache
  for delete to authenticated using (user_id = auth.uid());

------------------------------------------------------------------------------
-- Journal d'audit : chaque consultation (réseau ou cache) et, plus tard, chaque export.
-- Ajout uniquement : un déclencheur interdit toute modification ou suppression.
------------------------------------------------------------------------------
create table if not exists public.audit_log (
  id              bigint generated always as identity primary key,
  user_id         uuid not null default auth.uid() references auth.users (id) on delete restrict,
  at              timestamptz not null default now(),
  action          text not null check (action in ('consultation', 'export', 'etiquette', 'dossier')),
  chain           chain,
  address         text,
  source          text,
  request_url     text,
  cache_key       text,
  response_sha256 text check (response_sha256 is null or response_sha256 ~ '^[0-9a-f]{64}$'),
  from_cache      boolean,
  http_status     integer,
  cached_at       timestamptz,
  case_id         uuid,
  details         jsonb not null default '{}'::jsonb
);

create index if not exists audit_log_user_at_idx on public.audit_log (user_id, at desc);
create index if not exists audit_log_address_idx on public.audit_log (user_id, address);

alter table public.audit_log enable row level security;

create policy "audit_log: lecture du sien" on public.audit_log
  for select to authenticated using (user_id = auth.uid());
create policy "audit_log: ajout au sien" on public.audit_log
  for insert to authenticated with check (user_id = auth.uid() and at >= now() - interval '1 minute');

create or replace function public.audit_log_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'Le journal d''audit ne peut être ni modifié ni supprimé.';
end $$;

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

------------------------------------------------------------------------------
-- Étiquettes (plateformes, sanctions, signalements). Lecture pour les utilisateurs connectés ;
-- écriture uniquement par les scripts d'import (clé de service, qui contourne la RLS).
-- Les étiquettes personnelles de l'enquêteur seront dans une table propre (phase 2).
------------------------------------------------------------------------------
create table if not exists public.labels (
  id          bigint generated always as identity primary key,
  chain       chain not null,
  address     text not null, -- forme normalisée (EIP-55 pour 0x, minuscules pour bech32)
  label       text not null,
  category    text not null check (category in ('plateforme', 'sanction', 'arnaque', 'autre')),
  source      text not null,
  source_ref  text,
  certainty   certainty not null,
  provenance_verified boolean not null default true,
  imported_at timestamptz not null default now(),
  unique (chain, address, label, source)
);

create index if not exists labels_lookup_idx on public.labels (chain, address);

alter table public.labels enable row level security;

create policy "labels: lecture pour les utilisateurs connectés" on public.labels
  for select to authenticated using (true);
