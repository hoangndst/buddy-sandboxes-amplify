-- add profile image storage

create table public.profile_images (
  id uuid primary key default gen_random_uuid(),
  profile_type text not null check (profile_type in ('user', 'agent')),
  owner_subject text not null,
  namespace text not null default '',
  resource_id text not null,
  object_key text not null unique,
  byte_size integer not null check (byte_size between 1 and 307200),
  updated_at timestamptz not null default now(),
  constraint profile_images_scope_valid check (
    (profile_type = 'user' and namespace = '' and resource_id = owner_subject)
    or (profile_type = 'agent' and namespace <> '' and resource_id <> '')
  ),
  constraint profile_images_resource_key unique (profile_type, namespace, resource_id)
);

create index profile_images_owner_idx
  on public.profile_images (owner_subject, profile_type);

alter table public.profile_images enable row level security;

create policy profile_images_service_access
  on public.profile_images
  as permissive for all to service_role
  using (current_user = 'service_role')
  with check (current_user = 'service_role');

revoke all on public.profile_images from public, anon, authenticated;
grant select, insert, update, delete on public.profile_images to service_role;

create table public.profile_image_uploads (
  id uuid primary key default gen_random_uuid(),
  owner_subject text not null,
  profile_type text not null check (profile_type in ('user', 'agent')),
  namespace text not null default '',
  resource_id text not null,
  object_key text not null unique,
  byte_size integer not null check (byte_size between 1 and 307200),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint profile_image_uploads_scope_valid check (
    (profile_type = 'user' and namespace = '' and resource_id = owner_subject)
    or (profile_type = 'agent' and namespace <> '' and resource_id <> '')
  )
);

create index profile_image_uploads_expiry_idx
  on public.profile_image_uploads (expires_at);

alter table public.profile_image_uploads enable row level security;

create policy profile_image_uploads_service_access
  on public.profile_image_uploads
  as permissive for all to service_role
  using (current_user = 'service_role')
  with check (current_user = 'service_role');

revoke all on public.profile_image_uploads from public, anon, authenticated;
grant select, insert, update, delete on public.profile_image_uploads to service_role;

alter table public.marketplace_agent_listings
  add column avatar_key text;

grant select (avatar_key) on public.marketplace_agent_listings to anon, authenticated;
grant update (avatar_key) on public.marketplace_agent_listings to service_role;

create function public.profile_image_set(
  p_owner_subject text,
  p_profile_type text,
  p_namespace text,
  p_resource_id text,
  p_object_key text,
  p_byte_size integer
)
returns table (previous_key text)
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  old_key text;
begin
  if p_owner_subject is null or length(btrim(p_owner_subject)) not between 1 and 200
    or p_profile_type not in ('user', 'agent')
    or p_namespace is null or length(p_namespace) > 200
    or p_resource_id is null or length(btrim(p_resource_id)) not between 1 and 200
    or p_object_key is null or p_object_key not like 'profile-images/%'
    or p_byte_size is null or p_byte_size not between 1 and 307200 then
    raise exception 'profile image data is invalid' using errcode = '22023';
  end if;

  if p_profile_type = 'user'
    and (p_namespace <> '' or p_resource_id <> p_owner_subject) then
    raise exception 'user profile scope is invalid' using errcode = '22023';
  end if;
  if p_profile_type = 'agent' and (p_namespace = '' or p_resource_id = '') then
    raise exception 'agent profile scope is invalid' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    concat_ws(chr(31), p_profile_type, p_namespace, p_resource_id), 0
  ));

  select images.object_key into old_key
  from public.profile_images as images
  where images.profile_type = p_profile_type
    and images.namespace = p_namespace
    and images.resource_id = p_resource_id
  for update;

  insert into public.profile_images as existing (
    profile_type, owner_subject, namespace, resource_id, object_key, byte_size, updated_at
  ) values (
    p_profile_type, p_owner_subject, p_namespace, p_resource_id,
    p_object_key, p_byte_size, now()
  ) on conflict (profile_type, namespace, resource_id) do update set
    owner_subject = excluded.owner_subject,
    object_key = excluded.object_key,
    byte_size = excluded.byte_size,
    updated_at = excluded.updated_at;

  return query select old_key;
end;
$$;

revoke all on function public.profile_image_set(text, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.profile_image_set(text, text, text, text, text, integer)
  to service_role;

create function public.profile_image_delete(
  p_owner_subject text,
  p_profile_type text,
  p_namespace text,
  p_resource_id text
)
returns table (previous_key text)
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  old_key text;
begin
  if p_owner_subject is null or length(btrim(p_owner_subject)) not between 1 and 200
    or p_profile_type not in ('user', 'agent')
    or p_namespace is null or length(p_namespace) > 200
    or p_resource_id is null or length(btrim(p_resource_id)) not between 1 and 200 then
    raise exception 'profile image scope is invalid' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    concat_ws(chr(31), p_profile_type, p_namespace, p_resource_id), 0
  ));

  delete from public.profile_images as images
  where images.profile_type = p_profile_type
    and images.namespace = p_namespace
    and images.resource_id = p_resource_id
    and images.owner_subject = p_owner_subject
  returning images.object_key into old_key;

  return query select old_key;
end;
$$;

revoke all on function public.profile_image_delete(text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.profile_image_delete(text, text, text, text)
  to service_role;

create function public.profile_images_sync_marketplace()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    if old.profile_type = 'agent' then
      update public.marketplace_agent_listings as listings
      set avatar_key = null, updated_at = now()
      where listings.status = 'published'
        and exists (
          select 1
          from public.marketplace_agent_versions as versions
          where versions.listing_slug = listings.slug
            and versions.source_namespace = old.namespace
            and versions.source_agent_id = old.resource_id
        );
    end if;
    return old;
  end if;

  if new.profile_type = 'agent' then
    update public.marketplace_agent_listings as listings
    set avatar_key = new.object_key, updated_at = now()
    where listings.status = 'published'
      and exists (
        select 1
        from public.marketplace_agent_versions as versions
        where versions.listing_slug = listings.slug
          and versions.source_namespace = new.namespace
          and versions.source_agent_id = new.resource_id
      );
  end if;
  return new;
end;
$$;

revoke all on function public.profile_images_sync_marketplace()
  from public, anon, authenticated;
grant execute on function public.profile_images_sync_marketplace() to service_role;

create trigger profile_images_sync_marketplace
  after insert or update of object_key or delete on public.profile_images
  for each row execute function public.profile_images_sync_marketplace();

create function public.marketplace_version_sync_agent_avatar()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
begin
  if new.source_agent_id is not null and new.source_namespace is not null then
    update public.marketplace_agent_listings as listings
    set avatar_key = images.object_key
    from public.profile_images as images
    where listings.slug = new.listing_slug
      and listings.status = 'published'
      and images.profile_type = 'agent'
      and images.namespace = new.source_namespace
      and images.resource_id = new.source_agent_id;
  end if;
  return new;
end;
$$;

revoke all on function public.marketplace_version_sync_agent_avatar()
  from public, anon, authenticated;
grant execute on function public.marketplace_version_sync_agent_avatar() to service_role;

create trigger marketplace_version_sync_agent_avatar
  after insert on public.marketplace_agent_versions
  for each row execute function public.marketplace_version_sync_agent_avatar();
