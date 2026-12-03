-- Vérifie l'isolement entre utilisateurs et l'immuabilité du journal. Toute erreur = échec.
\set ON_ERROR_STOP on
insert into auth.users values ('11111111-1111-1111-1111-111111111111', 'a@test.fr'), ('22222222-2222-2222-2222-222222222222', 'b@test.fr');
insert into public.labels (chain, address, label, category, source, certainty)
  values ('bitcoin', '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa', 'Test', 'autre', 'test', 'etabli');

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \gset
insert into public.api_responses (sha256, body, byte_size)
  values (encode(sha256(convert_to('{"a":1}', 'UTF8')), 'hex'), '{"a":1}', 7);
insert into public.api_cache (cache_key, provider, request_url, response_sha256, expires_at)
  values (repeat('a', 64), 'test', 'https://x', encode(sha256(convert_to('{"a":1}', 'UTF8')), 'hex'), now() + interval '1 hour');
insert into public.audit_log (action, chain, address, source) values ('consultation', 'bitcoin', 'x', 'test');

-- Empreinte falsifiée : refusée.
do $$ begin
  insert into public.api_responses (sha256, body, byte_size) values (repeat('0', 64), 'faux', 4);
  raise exception 'ÉCHEC : empreinte falsifiée acceptée';
exception when check_violation then raise notice 'OK : empreinte falsifiée refusée';
end $$;

-- Journal immuable (utilisateur : la RLS n'autorise ni UPDATE ni DELETE, rien ne change).
update public.audit_log set address = 'y';
delete from public.audit_log;
do $$ begin
  if (select count(*) from public.audit_log where address = 'x') <> 1 then
    raise exception 'ÉCHEC : journal modifié ou supprimé par l''utilisateur';
  end if;
  raise notice 'OK : journal non modifiable par l''utilisateur';
end $$;

-- Insertion pour le compte d'un autre : refusée.
do $$ begin
  insert into public.audit_log (user_id, action) values ('22222222-2222-2222-2222-222222222222', 'consultation');
  raise exception 'ÉCHEC : insertion pour autrui acceptée';
exception when insufficient_privilege then raise notice 'OK : insertion pour autrui refusée';
end $$;

-- Écriture d'étiquettes globales : refusée.
do $$ begin
  insert into public.labels (chain, address, label, category, source, certainty) values ('bitcoin', 'x', 'y', 'autre', 'z', 'etabli');
  raise exception 'ÉCHEC : écriture d''étiquette acceptée';
exception when insufficient_privilege then raise notice 'OK : étiquettes en lecture seule';
end $$;

-- Utilisateur B : ne voit rien de A, mais voit les étiquettes.
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \gset
do $$ begin
  if (select count(*) from public.api_responses) <> 0 then raise exception 'ÉCHEC : B voit l''archive de A'; end if;
  if (select count(*) from public.api_cache) <> 0 then raise exception 'ÉCHEC : B voit le cache de A'; end if;
  if (select count(*) from public.audit_log) <> 0 then raise exception 'ÉCHEC : B voit le journal de A'; end if;
  if (select count(*) from public.labels) <> 1 then raise exception 'ÉCHEC : B ne voit pas les étiquettes'; end if;
  raise notice 'OK : isolement entre utilisateurs';
end $$;

-- Même l'administrateur (clé de service, propriétaire) ne peut modifier le journal : déclencheur.
reset role;
do $$ begin
  update public.audit_log set address = 'y';
  raise exception 'ÉCHEC : journal modifiable par l''administrateur';
exception when raise_exception then
  if sqlerrm like 'ÉCHEC%' then raise; end if;
  raise notice 'OK : journal non modifiable, même par l''administrateur';
end $$;
do $$ begin
  delete from public.audit_log;
  raise exception 'ÉCHEC : journal supprimable par l''administrateur';
exception when raise_exception then
  if sqlerrm like 'ÉCHEC%' then raise; end if;
  raise notice 'OK : journal non supprimable, même par l''administrateur';
end $$;

-- Anonyme : rien.
reset role;
set role anon;
do $$ begin
  if (select count(*) from public.audit_log) + (select count(*) from public.api_cache)
     + (select count(*) from public.api_responses) + (select count(*) from public.labels) <> 0 then
    raise exception 'ÉCHEC : un visiteur anonyme voit des données';
  end if;
  raise notice 'OK : visiteur anonyme ne voit rien';
end $$;
reset role;
\echo 'TOUS LES TESTS SQL SONT PASSÉS'
