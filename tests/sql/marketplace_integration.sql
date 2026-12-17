begin;

do $test$
declare
  created_id uuid;
  created_slug text;
  created_revision integer;
  published_version text;
  published_at timestamptz;
  withdrawn_revision integer;
  api_role name;
  relation_id regclass;
  lifecycle_rpc regprocedure;
begin
  if not (
    select count(*) = 4 and bool_and(relrowsecurity)
    from pg_class as relation
    join pg_namespace as namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relname in (
        'marketplace_agent_listings',
        'marketplace_agent_drafts',
        'marketplace_agent_versions',
        'marketplace_audit_events'
      )
  ) then
    raise exception 'marketplace tables must all have row-level security enabled';
  end if;

  if not (
    select count(*) = 2 and bool_and(relrowsecurity)
    from pg_class as relation
    join pg_namespace as namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relname in ('profile_images', 'profile_image_uploads')
  ) then
    raise exception 'profile image tables must have row-level security enabled';
  end if;

  foreach api_role in array array['anon', 'authenticated'] loop
    foreach relation_id in array array[
      'public.marketplace_agent_drafts'::regclass,
      'public.marketplace_audit_events'::regclass,
      'public.marketplace_agent_listings'::regclass,
      'public.marketplace_agent_versions'::regclass
    ] loop
      if has_any_column_privilege(api_role, relation_id, 'insert, update')
        or has_table_privilege(api_role, relation_id, 'delete, truncate') then
        raise exception '% must not write to %', api_role, relation_id;
      end if;
    end loop;

    if has_any_column_privilege(api_role, 'public.marketplace_agent_drafts', 'select')
      or has_any_column_privilege(api_role, 'public.marketplace_audit_events', 'select') then
      raise exception '% must not read private tables', api_role;
    end if;
    if has_column_privilege(api_role, 'public.marketplace_agent_listings', 'id', 'select')
      or has_column_privilege(api_role, 'public.marketplace_agent_listings', 'model_name', 'select')
      or not has_column_privilege(api_role, 'public.marketplace_agent_listings', 'status', 'select')
      or not has_column_privilege(api_role, 'public.marketplace_agent_listings', 'system_prompt', 'select') then
      raise exception 'listing column grants are incorrect for %', api_role;
    end if;
    if exists (
      select 1 from pg_attribute
      where attrelid = 'public.marketplace_agent_versions'::regclass
        and attname in ('id', 'source_agent_id', 'source_namespace', 'source_snapshot',
                        'source_agent_updated_at', 'created_by', 'published_by', 'model_name')
        and has_column_privilege(api_role, attrelid, attnum, 'select')
    ) then
      raise exception '% must not read private version metadata', api_role;
    end if;
    foreach relation_id in array array[
      'public.profile_images'::regclass,
      'public.profile_image_uploads'::regclass
    ] loop
      if has_any_column_privilege(api_role, relation_id, 'select, insert, update')
        or has_table_privilege(api_role, relation_id, 'delete, truncate') then
        raise exception '% must not access private profile image data in %', api_role, relation_id;
      end if;
    end loop;
    if not has_column_privilege(api_role, 'public.marketplace_agent_listings', 'avatar_key', 'select')
      or has_column_privilege(api_role, 'public.marketplace_agent_listings', 'avatar_key', 'update') then
      raise exception 'profile image listing key grants are incorrect for %', api_role;
    end if;
  end loop;

  if not has_any_column_privilege('service_role', 'public.profile_images', 'select, insert, update')
    or not has_table_privilege('service_role', 'public.profile_images', 'delete')
    or not has_any_column_privilege('service_role', 'public.profile_image_uploads', 'select, insert, update')
    or not has_table_privilege('service_role', 'public.profile_image_uploads', 'delete')
    or not has_column_privilege('service_role', 'public.marketplace_agent_listings', 'avatar_key', 'update') then
    raise exception 'service role profile image grants are incomplete';
  end if;

  foreach lifecycle_rpc in array array[
    'public.profile_image_set(text,text,text,text,text,integer)'::regprocedure,
    'public.profile_image_delete(text,text,text,text)'::regprocedure
  ] loop
    if has_function_privilege('anon', lifecycle_rpc, 'execute')
      or has_function_privilege('authenticated', lifecycle_rpc, 'execute')
      or not has_function_privilege('service_role', lifecycle_rpc, 'execute')
      or (select prosecdef from pg_proc where oid = lifecycle_rpc) then
      raise exception 'unsafe profile image function privileges for %', lifecycle_rpc;
    end if;
  end loop;

  foreach lifecycle_rpc in array array[
    'public.marketplace_create_draft(text,text,text,text,text,jsonb,text,text,text,text,text[],text[],text,text,integer,integer,text,text,integer)'::regprocedure,
    'public.marketplace_discard_draft(uuid,text,integer)'::regprocedure,
    'public.marketplace_publish_draft(uuid,text,integer)'::regprocedure,
    'public.marketplace_withdraw_draft(uuid,text,integer)'::regprocedure
  ] loop
    if has_function_privilege('anon', lifecycle_rpc, 'execute')
      or has_function_privilege('authenticated', lifecycle_rpc, 'execute')
      or not has_function_privilege('service_role', lifecycle_rpc, 'execute')
      or (select prosecdef from pg_proc where oid = lifecycle_rpc) then
      raise exception 'unsafe lifecycle function privileges for %', lifecycle_rpc;
    end if;
  end loop;

  select result.id, result.slug, result.revision
    into created_id, created_slug, created_revision
  from public.marketplace_create_draft(
    'integration-test', ''::text, 'source-agent-1', 'integration-namespace', now()::text,
    '{"name":"Integration Agent"}'::jsonb, 'Integration Publisher',
    'Integration Agent', 'An integration profile.', '',
    array['engineering', 'test'], array['codex'], ''::text,
    'Return actionable findings.', 12, 600, '1.0.0', 'Initial test release.', 0
  ) as result;

  begin
    perform public.marketplace_create_draft(
      'second-editor', created_slug, 'source-agent-1', 'second-namespace', now()::text,
      '{}'::jsonb, 'Second Publisher', 'Another Agent', 'Another summary.', '',
      array['engineering'], array['codex'], ''::text, 'Review changes.', 12, 600, '1.0.1', '', created_revision
    );
    raise exception 'draft overwrite crossed namespace boundaries';
  exception when insufficient_privilege then
    if sqlerrm <> 'listing slug is already owned by a different source agent' then
      raise;
    end if;
  end;

  begin
    perform public.marketplace_publish_draft(created_id, 'integration-test', created_revision + 1);
    raise exception 'publish accepted an incorrect revision';
  exception when serialization_failure then
    null;
  end;

  select result.version, result.published_at
    into published_version, published_at
  from public.marketplace_publish_draft(created_id, 'integration-test', created_revision) as result;

  if published_version <> '1.0.0'
    or not exists (
      select 1 from public.marketplace_agent_listings as listing
      where listing.slug = created_slug and listing.status = 'published'
    )
    or not exists (
      select 1 from public.marketplace_agent_versions as version
      where version.listing_slug = created_slug and version.version = published_version
    ) then
    raise exception 'publishing must atomically create a catalog entry and immutable version';
  end if;

  begin
    update public.marketplace_agent_versions as version
    set summary = 'tampered'
    where version.listing_slug = created_slug;
    raise exception 'published version unexpectedly allowed an update';
  exception when raise_exception then
    if sqlerrm <> 'published marketplace versions are immutable' then
      raise;
    end if;
  end;

  begin
    perform public.marketplace_withdraw_draft(created_id, 'integration-test', created_revision);
    raise exception 'withdrawal accepted a stale revision';
  exception when serialization_failure then
    null;
  end;

  select result.revision into withdrawn_revision
  from public.marketplace_withdraw_draft(
    created_id, 'integration-test', created_revision + 1
  ) as result;

  if withdrawn_revision <> created_revision + 2
    or not exists (
      select 1 from public.marketplace_agent_listings as listing
      where listing.slug = created_slug and listing.status = 'withdrawn'
    )
    or not exists (
      select 1 from public.marketplace_agent_versions
      where listing_slug = created_slug and version = published_version
    ) then
    raise exception 'withdrawal must hide the listing and keep its version history';
  end if;

  perform public.marketplace_create_draft(
    'integration-test', created_slug, 'source-agent-1', 'integration-namespace', now()::text,
    '{}'::jsonb, 'Integration Publisher', 'Integration Agent', 'Changed summary.', '',
    array['engineering'], array['codex', 'opencode'], '', 'Updated instructions.',
    12, 600, '1.0.1', 'Update', withdrawn_revision
  );
  perform public.marketplace_discard_draft(created_id, 'integration-test', withdrawn_revision + 1);
  if not exists (
    select 1 from public.marketplace_agent_drafts
    where id = created_id and status = 'withdrawn' and version = published_version
      and harness_ids = array['codex'] and summary = 'An integration profile.'
  ) then
    raise exception 'discard must restore the withdrawn release and its compatibility';
  end if;
end;
$test$;

rollback;
