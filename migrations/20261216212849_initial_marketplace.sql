CREATE TYPE "public"."marketplace_audit_action" AS ENUM('draft_created', 'draft_updated', 'draft_discarded', 'published', 'withdrawn');
CREATE TYPE "public"."marketplace_audit_outcome" AS ENUM('succeeded', 'failed');
CREATE TYPE "public"."marketplace_draft_status" AS ENUM('draft', 'published', 'withdrawn');
CREATE TYPE "public"."marketplace_listing_status" AS ENUM('published', 'withdrawn');
CREATE TABLE "marketplace_agent_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"status" "marketplace_draft_status" DEFAULT 'draft' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"source_agent_id" text,
	"source_namespace" text,
	"source_agent_updated_at" timestamp with time zone,
	"source_snapshot" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_by" text NOT NULL,
	"updated_by" text NOT NULL,
	"publisher_name" text NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tags" text[] NOT NULL,
	"harness_ids" text[] NOT NULL,
	"model_name" text,
	"system_prompt" text NOT NULL,
	"max_steps" integer DEFAULT 10 NOT NULL,
	"timeout_seconds" integer DEFAULT 300 NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"release_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marketplace_agent_drafts_slug_key" UNIQUE("slug"),
	CONSTRAINT "marketplace_agent_drafts_source_key" UNIQUE("source_namespace", "source_agent_id"),
	CONSTRAINT "marketplace_agent_drafts_slug_format" CHECK ("marketplace_agent_drafts"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length("marketplace_agent_drafts"."slug") <= 100),
	CONSTRAINT "marketplace_agent_drafts_revision_positive" CHECK ("marketplace_agent_drafts"."revision" > 0),
	CONSTRAINT "marketplace_agent_drafts_name_length" CHECK (char_length("marketplace_agent_drafts"."name") between 1 and 80),
	CONSTRAINT "marketplace_agent_drafts_tags_count" CHECK (cardinality("marketplace_agent_drafts"."tags") between 1 and 8 and array_position("marketplace_agent_drafts"."tags", '') is null),
	CONSTRAINT "marketplace_agent_drafts_summary_length" CHECK (char_length("marketplace_agent_drafts"."summary") between 1 and 240),
	CONSTRAINT "marketplace_agent_drafts_description_length" CHECK (char_length("marketplace_agent_drafts"."description") <= 12000),
	CONSTRAINT "marketplace_agent_drafts_prompt_length" CHECK (char_length("marketplace_agent_drafts"."system_prompt") between 1 and 30000),
	CONSTRAINT "marketplace_agent_drafts_changelog_length" CHECK (char_length("marketplace_agent_drafts"."release_notes") <= 4000),
	CONSTRAINT "marketplace_agent_drafts_harnesses_count" CHECK (cardinality("marketplace_agent_drafts"."harness_ids") between 1 and 8 and array_position("marketplace_agent_drafts"."harness_ids", '') is null),
	CONSTRAINT "marketplace_agent_drafts_steps_range" CHECK ("marketplace_agent_drafts"."max_steps" between 1 and 100),
	CONSTRAINT "marketplace_agent_drafts_timeout_range" CHECK ("marketplace_agent_drafts"."timeout_seconds" between 1 and 3600)
);

ALTER TABLE "marketplace_agent_drafts" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "marketplace_agent_listings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"status" "marketplace_listing_status" DEFAULT 'published' NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"tags" text[] NOT NULL,
	"harness_ids" text[] NOT NULL,
	"model_name" text,
	"system_prompt" text NOT NULL,
	"max_steps" integer DEFAULT 10 NOT NULL,
	"timeout_seconds" integer DEFAULT 300 NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"release_notes" text DEFAULT '' NOT NULL,
	"publisher_name" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marketplace_agent_listings_slug_key" UNIQUE("slug"),
	CONSTRAINT "marketplace_agent_listings_slug_format" CHECK ("marketplace_agent_listings"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length("marketplace_agent_listings"."slug") <= 100),
	CONSTRAINT "marketplace_agent_listings_name_length" CHECK (char_length("marketplace_agent_listings"."name") between 1 and 80),
	CONSTRAINT "marketplace_agent_listings_tags_count" CHECK (cardinality("marketplace_agent_listings"."tags") between 1 and 8 and array_position("marketplace_agent_listings"."tags", '') is null),
	CONSTRAINT "marketplace_agent_listings_summary_length" CHECK (char_length("marketplace_agent_listings"."summary") between 1 and 240),
	CONSTRAINT "marketplace_agent_listings_description_length" CHECK (char_length("marketplace_agent_listings"."description") <= 12000),
	CONSTRAINT "marketplace_agent_listings_harnesses_count" CHECK (cardinality("marketplace_agent_listings"."harness_ids") between 1 and 8 and array_position("marketplace_agent_listings"."harness_ids", '') is null),
	CONSTRAINT "marketplace_agent_listings_prompt_length" CHECK (char_length("marketplace_agent_listings"."system_prompt") between 1 and 30000),
	CONSTRAINT "marketplace_agent_listings_steps_range" CHECK ("marketplace_agent_listings"."max_steps" between 1 and 100),
	CONSTRAINT "marketplace_agent_listings_timeout_range" CHECK ("marketplace_agent_listings"."timeout_seconds" between 1 and 3600),
	CONSTRAINT "marketplace_agent_listings_version_length" CHECK (char_length("marketplace_agent_listings"."version") between 1 and 40),
	CONSTRAINT "marketplace_agent_listings_release_notes_length" CHECK (char_length("marketplace_agent_listings"."release_notes") <= 4000),
	CONSTRAINT "marketplace_agent_listings_publisher_name_length" CHECK (char_length("marketplace_agent_listings"."publisher_name") between 1 and 100)
);

ALTER TABLE "marketplace_agent_listings" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "marketplace_agent_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"listing_slug" text NOT NULL,
	"source_agent_id" text,
	"source_namespace" text,
	"source_agent_updated_at" timestamp with time zone,
	"source_snapshot" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"version" text NOT NULL,
	"name" text NOT NULL,
	"summary" text NOT NULL,
	"description" text NOT NULL,
	"tags" text[] NOT NULL,
	"harness_ids" text[] NOT NULL,
	"model_name" text,
	"system_prompt" text NOT NULL,
	"max_steps" integer NOT NULL,
	"timeout_seconds" integer NOT NULL,
	"release_notes" text DEFAULT '' NOT NULL,
	"publisher_name" text NOT NULL,
	"created_by" text NOT NULL,
	"published_by" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marketplace_agent_versions_listing_version_key" UNIQUE("listing_slug","version"),
	CONSTRAINT "marketplace_agent_versions_tags_count" CHECK (cardinality("marketplace_agent_versions"."tags") between 1 and 8 and array_position("marketplace_agent_versions"."tags", '') is null),
	CONSTRAINT "marketplace_agent_versions_harnesses_count" CHECK (cardinality("marketplace_agent_versions"."harness_ids") between 1 and 8 and array_position("marketplace_agent_versions"."harness_ids", '') is null),
	CONSTRAINT "marketplace_agent_versions_name_length" CHECK (char_length("marketplace_agent_versions"."name") between 1 and 80),
	CONSTRAINT "marketplace_agent_versions_summary_length" CHECK (char_length("marketplace_agent_versions"."summary") between 1 and 240),
	CONSTRAINT "marketplace_agent_versions_description_length" CHECK (char_length("marketplace_agent_versions"."description") <= 12000),
	CONSTRAINT "marketplace_agent_versions_prompt_length" CHECK (char_length("marketplace_agent_versions"."system_prompt") between 1 and 30000),
	CONSTRAINT "marketplace_agent_versions_steps_range" CHECK ("marketplace_agent_versions"."max_steps" between 1 and 100),
	CONSTRAINT "marketplace_agent_versions_timeout_range" CHECK ("marketplace_agent_versions"."timeout_seconds" between 1 and 3600),
	CONSTRAINT "marketplace_agent_versions_version_length" CHECK (char_length("marketplace_agent_versions"."version") between 1 and 40),
	CONSTRAINT "marketplace_agent_versions_release_notes_length" CHECK (char_length("marketplace_agent_versions"."release_notes") <= 4000),
	CONSTRAINT "marketplace_agent_versions_publisher_name_length" CHECK (char_length("marketplace_agent_versions"."publisher_name") between 1 and 100)
);

ALTER TABLE "marketplace_agent_versions" ENABLE ROW LEVEL SECURITY;
CREATE TABLE "marketplace_audit_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "marketplace_audit_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"listing_slug" text NOT NULL,
	"action" "marketplace_audit_action" NOT NULL,
	"actor_subject" text NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"outcome" "marketplace_audit_outcome" NOT NULL,
	"revision" integer,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL
);

ALTER TABLE "marketplace_audit_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "marketplace_agent_versions" ADD CONSTRAINT "marketplace_agent_versions_listing_slug_marketplace_agent_listings_slug_fk" FOREIGN KEY ("listing_slug") REFERENCES "public"."marketplace_agent_listings"("slug") ON DELETE no action ON UPDATE no action;
CREATE INDEX "marketplace_agent_drafts_creator_idx" ON "marketplace_agent_drafts" USING btree ("created_by","updated_at" DESC NULLS LAST);
CREATE INDEX "marketplace_agent_drafts_status_idx" ON "marketplace_agent_drafts" USING btree ("status","updated_at");
CREATE INDEX "marketplace_agent_drafts_namespace_idx" ON "marketplace_agent_drafts" USING btree ("source_namespace","updated_at" DESC);
CREATE INDEX "marketplace_agent_listings_tags_idx" ON "marketplace_agent_listings" USING gin ("tags");
CREATE INDEX "marketplace_agent_listings_published_at_idx" ON "marketplace_agent_listings" USING btree ("published_at" DESC NULLS LAST,"id");
CREATE INDEX "marketplace_agent_versions_public_idx" ON "marketplace_agent_versions" USING btree ("listing_slug","published_at" DESC NULLS LAST);
CREATE INDEX "marketplace_audit_events_listing_idx" ON "marketplace_audit_events" USING btree ("listing_slug","occurred_at" DESC NULLS LAST);
CREATE POLICY "marketplace_agent_drafts_service_access" ON "marketplace_agent_drafts" AS PERMISSIVE FOR ALL TO "service_role" USING (current_user = 'service_role') WITH CHECK (current_user = 'service_role');
CREATE POLICY "marketplace_agent_listings_public_read" ON "marketplace_agent_listings" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING ("marketplace_agent_listings"."status" = 'published');
CREATE POLICY "marketplace_agent_listings_service_access" ON "marketplace_agent_listings" AS PERMISSIVE FOR ALL TO "service_role" USING (current_user = 'service_role') WITH CHECK (current_user = 'service_role');
CREATE POLICY "marketplace_agent_versions_public_read" ON "marketplace_agent_versions" AS PERMISSIVE FOR SELECT TO "anon", "authenticated" USING (exists (
        select 1 from public.marketplace_agent_listings as listing
        where listing.slug = "marketplace_agent_versions"."listing_slug"
          and listing.status = 'published'
      ));
CREATE POLICY "marketplace_agent_versions_service_access" ON "marketplace_agent_versions" AS PERMISSIVE FOR SELECT TO "service_role" USING (current_user = 'service_role');
CREATE POLICY "marketplace_agent_versions_service_insert" ON "marketplace_agent_versions" AS PERMISSIVE FOR INSERT TO "service_role" WITH CHECK (current_user = 'service_role');
CREATE POLICY "marketplace_audit_events_service_access" ON "marketplace_audit_events" AS PERMISSIVE FOR ALL TO "service_role" USING (current_user = 'service_role') WITH CHECK (current_user = 'service_role');

-- Amplify-specific grants, atomic lifecycle functions, and immutable snapshots.
-- The remaining grants and lifecycle functions stay server-side.

revoke all on public.marketplace_agent_listings from public, anon, authenticated;
grant select (
  slug, status, name, summary, description, tags, harness_ids, system_prompt,
  max_steps, timeout_seconds, version, release_notes, publisher_name,
  published_at, updated_at
) on public.marketplace_agent_listings to anon, authenticated;
grant select, insert, update on public.marketplace_agent_listings to service_role;

revoke all on public.marketplace_agent_drafts from public, anon, authenticated;
grant select, insert, update, delete on public.marketplace_agent_drafts to service_role;

revoke all on public.marketplace_agent_versions from public, anon, authenticated;
grant select (
  listing_slug, version, name, summary, description, tags, harness_ids,
  system_prompt, max_steps, timeout_seconds, release_notes,
  publisher_name, published_at
) on public.marketplace_agent_versions to anon, authenticated;
grant select, insert on public.marketplace_agent_versions to service_role;

revoke all on public.marketplace_audit_events from public, anon, authenticated;
grant select, insert on public.marketplace_audit_events to service_role;
grant usage, select on sequence public.marketplace_audit_events_id_seq to service_role;

create function public.marketplace_create_draft(
  p_actor text,
  p_slug text,
  p_source_agent_id text,
  p_source_namespace text,
  p_source_agent_updated_at text,
  p_source_snapshot jsonb,
  p_publisher_name text,
  p_name text,
  p_summary text,
  p_description text,
  p_tags text[],
  p_harness_ids text[],
  p_model_name text,
  p_system_prompt text,
  p_max_steps integer,
  p_timeout_seconds integer,
  p_version text,
  p_release_notes text,
  p_expected_revision integer
)
returns table (id uuid, slug text, revision integer)
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  draft_row public.marketplace_agent_drafts%rowtype;
  prior_exists boolean;
  base_slug text;
  generated_slug text;
begin
  if p_actor is null or length(btrim(p_actor)) not between 1 and 200 then
    raise exception 'verified publisher identity is required' using errcode = '22023';
  end if;
  if p_source_agent_id is null or length(btrim(p_source_agent_id)) not between 1 and 200
    or p_source_namespace is null or length(btrim(p_source_namespace)) not between 1 and 200 then
    raise exception 'source agent and namespace are required' using errcode = '22023';
  end if;
  if p_source_snapshot is null or jsonb_typeof(p_source_snapshot) <> 'object'
    or octet_length(p_source_snapshot::text) > 50000 then
    raise exception 'source snapshot is invalid' using errcode = '22023';
  end if;
  if p_tags is null or cardinality(p_tags) not between 1 and 8
    or array_position(p_tags, null) is not null or array_position(p_tags, '') is not null
    or p_harness_ids is null or cardinality(p_harness_ids) not between 1 and 8
    or array_position(p_harness_ids, null) is not null or array_position(p_harness_ids, '') is not null then
    raise exception 'one to eight tags and harnesses are required' using errcode = '22023';
  end if;
  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'expected revision is required' using errcode = '22023';
  end if;

  if p_slug is null or btrim(p_slug) = '' then
    base_slug := trim(both '-' from regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '-', 'g'));
    if base_slug = '' then base_slug := 'agent'; end if;
    loop
      generated_slug := rtrim(left(base_slug, 70), '-') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
      exit when not exists (
        select 1 from public.marketplace_agent_drafts as existing
        where existing.slug = generated_slug
      );
    end loop;
  else
    generated_slug := p_slug;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(generated_slug, 0));
  select exists (
    select 1 from public.marketplace_agent_drafts as existing
    where existing.slug = generated_slug
  ) into prior_exists;
  if (not prior_exists and p_expected_revision <> 0) or (prior_exists and p_expected_revision = 0) then
    raise exception 'marketplace draft is not current at the expected revision' using errcode = '40001';
  end if;
  if prior_exists and exists (
    select 1 from public.marketplace_agent_drafts as existing where existing.slug = generated_slug
    and (existing.source_namespace <> p_source_namespace or existing.source_agent_id <> p_source_agent_id)
  ) then
    raise exception 'listing slug is already owned by a different source agent' using errcode = '42501';
  end if;
  if prior_exists and not exists (
    select 1 from public.marketplace_agent_drafts as existing
    where existing.slug = generated_slug and existing.revision = p_expected_revision
      and existing.source_namespace = p_source_namespace
      and existing.source_agent_id = p_source_agent_id
  ) then
    raise exception 'marketplace draft is not current at the expected revision' using errcode = '40001';
  end if;

  insert into public.marketplace_agent_drafts as existing (
    slug, status, source_agent_id, source_namespace, source_agent_updated_at,
    source_snapshot, created_by, updated_by, publisher_name, name, summary,
    description, tags, harness_ids, model_name, system_prompt, max_steps,
    timeout_seconds, version, release_notes
  ) values (
    generated_slug, 'draft', p_source_agent_id, p_source_namespace,
    nullif(p_source_agent_updated_at, '')::timestamptz, p_source_snapshot, p_actor, p_actor,
    p_publisher_name, p_name, p_summary, p_description, p_tags, p_harness_ids,
    nullif(p_model_name, ''), p_system_prompt, p_max_steps, p_timeout_seconds, p_version,
    p_release_notes
  ) on conflict on constraint marketplace_agent_drafts_slug_key do update set
    status = 'draft',
    source_agent_updated_at = excluded.source_agent_updated_at,
    source_snapshot = excluded.source_snapshot,
    updated_by = excluded.updated_by,
    publisher_name = excluded.publisher_name,
    name = excluded.name,
    summary = excluded.summary,
    description = excluded.description,
    tags = excluded.tags,
    harness_ids = excluded.harness_ids,
    model_name = excluded.model_name,
    system_prompt = excluded.system_prompt,
    max_steps = excluded.max_steps,
    timeout_seconds = excluded.timeout_seconds,
    version = excluded.version,
    release_notes = excluded.release_notes,
    updated_at = now(),
    revision = existing.revision + 1
  where existing.source_namespace = excluded.source_namespace
    and existing.source_agent_id = excluded.source_agent_id
    and existing.revision = p_expected_revision

  returning existing.* into draft_row;

  if not found then
    raise exception 'listing slug is already owned by a different source agent' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.marketplace_agent_versions as published_version
    where published_version.listing_slug = draft_row.slug
      and published_version.version = draft_row.version
  ) then
    raise exception 'marketplace version already exists for this listing' using errcode = '23505';
  end if;

  insert into public.marketplace_audit_events (
    listing_slug, action, actor_subject, outcome, revision
  ) values (
    draft_row.slug,
    case when prior_exists then 'draft_updated'::public.marketplace_audit_action
      else 'draft_created'::public.marketplace_audit_action end,
    p_actor, 'succeeded', draft_row.revision
  );
  return query select draft_row.id, draft_row.slug, draft_row.revision;
end;
$$;

create function public.marketplace_publish_draft(
  p_draft_id uuid,
  p_actor text,
  p_expected_revision integer
)
returns table (slug text, version text, published_at timestamptz)
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  draft_row public.marketplace_agent_drafts%rowtype;
  release_time timestamptz := now();
begin
  if p_actor is null or length(btrim(p_actor)) not between 1 and 200 then
    raise exception 'verified publisher identity is required' using errcode = '22023';
  end if;

  select * into draft_row
  from public.marketplace_agent_drafts as drafts
  where drafts.id = p_draft_id
  for update;
  if not found then
    raise exception 'marketplace draft not found' using errcode = 'P0002';
  end if;
  if draft_row.status <> 'draft' or draft_row.revision is distinct from p_expected_revision then
    raise exception 'marketplace draft is not current at the expected revision' using errcode = '40001';
  end if;

  insert into public.marketplace_agent_listings (
    slug, status, name, summary, description, tags, harness_ids, model_name,
    system_prompt, max_steps, timeout_seconds, version, release_notes,
    publisher_name, published_at, updated_at
  ) values (
    draft_row.slug, 'published', draft_row.name, draft_row.summary,
    draft_row.description, draft_row.tags, draft_row.harness_ids,
    draft_row.model_name, draft_row.system_prompt, draft_row.max_steps,
    draft_row.timeout_seconds, draft_row.version, draft_row.release_notes,
    draft_row.publisher_name, release_time, release_time
  ) on conflict on constraint marketplace_agent_listings_slug_key do update set
    status = 'published',
    name = excluded.name,
    summary = excluded.summary,
    description = excluded.description,
    tags = excluded.tags,
    harness_ids = excluded.harness_ids,
    model_name = excluded.model_name,
    system_prompt = excluded.system_prompt,
    max_steps = excluded.max_steps,
    timeout_seconds = excluded.timeout_seconds,
    version = excluded.version,
    release_notes = excluded.release_notes,
    publisher_name = excluded.publisher_name,
    published_at = excluded.published_at,
    updated_at = excluded.updated_at;

  insert into public.marketplace_agent_versions (
    listing_slug, source_agent_id, source_namespace, source_agent_updated_at,
    source_snapshot, version, name, summary, description, tags, harness_ids,
    model_name, system_prompt, max_steps, timeout_seconds, release_notes,
    publisher_name, created_by, published_by, published_at
  ) values (
    draft_row.slug, draft_row.source_agent_id, draft_row.source_namespace,
    draft_row.source_agent_updated_at, draft_row.source_snapshot,
    draft_row.version, draft_row.name, draft_row.summary, draft_row.description,
    draft_row.tags, draft_row.harness_ids, draft_row.model_name,
    draft_row.system_prompt, draft_row.max_steps, draft_row.timeout_seconds,
    draft_row.release_notes, draft_row.publisher_name, draft_row.created_by,
    p_actor, release_time
  );

  update public.marketplace_agent_drafts as drafts
  set status = 'published', updated_at = release_time, updated_by = p_actor,
      revision = drafts.revision + 1
  where drafts.id = draft_row.id;

  insert into public.marketplace_audit_events (
    listing_slug, action, actor_subject, occurred_at, outcome, revision
  ) values (
    draft_row.slug, 'published', p_actor, release_time, 'succeeded', draft_row.revision
  );

  return query select draft_row.slug, draft_row.version, release_time;
end;
$$;

create function public.marketplace_withdraw_draft(
  p_draft_id uuid,
  p_actor text,
  p_expected_revision integer
)
returns table (slug text, revision integer, withdrawn_at timestamptz)
language plpgsql
security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  draft_row public.marketplace_agent_drafts%rowtype;
  withdrawal_time timestamptz := now();
begin
  if p_actor is null or length(btrim(p_actor)) not between 1 and 200 then
    raise exception 'verified publisher identity is required' using errcode = '22023';
  end if;
  select * into draft_row
  from public.marketplace_agent_drafts as drafts
  where drafts.id = p_draft_id
  for update;
  if not found then
    raise exception 'marketplace draft not found' using errcode = 'P0002';
  end if;
  if draft_row.revision is distinct from p_expected_revision then
    raise exception 'marketplace listing is not current at the expected revision' using errcode = '40001';
  end if;

  update public.marketplace_agent_listings as listings
  set status = 'withdrawn', updated_at = withdrawal_time
  where listings.slug = draft_row.slug and listings.status = 'published';
  if not found then
    raise exception 'published marketplace listing not found' using errcode = 'P0002';
  end if;
  update public.marketplace_agent_drafts as drafts
  set status = case when drafts.status = 'draft' then drafts.status else 'withdrawn' end, updated_at = withdrawal_time,
      updated_by = p_actor, revision = drafts.revision + 1
  where drafts.id = draft_row.id;
  insert into public.marketplace_audit_events (
    listing_slug, action, actor_subject, occurred_at, outcome, revision
  ) values (
    draft_row.slug, 'withdrawn', p_actor, withdrawal_time, 'succeeded', draft_row.revision
  );
  return query select draft_row.slug, draft_row.revision + 1, withdrawal_time;
end;
$$;

create function public.marketplace_discard_draft(
  p_draft_id uuid, p_actor text, p_expected_revision integer
) returns boolean
language plpgsql security invoker
set search_path = pg_catalog, public, pg_temp
as $$
declare
  draft_row public.marketplace_agent_drafts%rowtype;
  latest public.marketplace_agent_versions%rowtype;
  listing_status public.marketplace_listing_status;
begin
  if p_actor is null or length(btrim(p_actor)) not between 1 and 200 then
    raise exception 'verified publisher identity is required' using errcode = '22023';
  end if;
  select * into draft_row from public.marketplace_agent_drafts where id = p_draft_id for update;
  if not found then raise exception 'marketplace draft not found' using errcode = 'P0002'; end if;
  if p_expected_revision is null or draft_row.revision is distinct from p_expected_revision or draft_row.status <> 'draft' then
    raise exception 'marketplace draft is not current at the expected revision' using errcode = '40001';
  end if;
  select * into latest from public.marketplace_agent_versions
    where listing_slug = draft_row.slug order by published_at desc, id desc limit 1;
  if found then
    select status into listing_status from public.marketplace_agent_listings where slug = draft_row.slug;
    update public.marketplace_agent_drafts set
      source_agent_id = latest.source_agent_id, source_namespace = latest.source_namespace,
      source_agent_updated_at = latest.source_agent_updated_at, source_snapshot = latest.source_snapshot,
      status = case when listing_status = 'published' then 'published'::public.marketplace_draft_status else 'withdrawn'::public.marketplace_draft_status end,
      publisher_name = latest.publisher_name, name = latest.name, summary = latest.summary,
      description = latest.description, tags = latest.tags, harness_ids = latest.harness_ids,
      model_name = latest.model_name, system_prompt = latest.system_prompt, max_steps = latest.max_steps,
      timeout_seconds = latest.timeout_seconds, version = latest.version, release_notes = latest.release_notes,
      updated_by = p_actor, updated_at = now(), revision = revision + 1 where id = draft_row.id;
  else
    delete from public.marketplace_agent_drafts where id = draft_row.id;
  end if;
  insert into public.marketplace_audit_events(listing_slug, action, actor_subject, outcome, revision)
    values (draft_row.slug, 'draft_discarded', p_actor, 'succeeded', p_expected_revision);
  return true;
end; $$;

create function public.marketplace_version_immutable()
returns trigger
language plpgsql
set search_path = pg_catalog, public, pg_temp
as $$
begin
  raise exception 'published marketplace versions are immutable';
end;
$$;

create trigger marketplace_agent_versions_immutable
before update or delete on public.marketplace_agent_versions
for each row execute function public.marketplace_version_immutable();

revoke all on function public.marketplace_create_draft(
  text, text, text, text, text, jsonb, text, text, text, text,
  text[], text[], text, text, integer, integer, text, text, integer
) from public, anon, authenticated;
revoke all on function public.marketplace_publish_draft(uuid, text, integer)
  from public, anon, authenticated;
revoke all on function public.marketplace_withdraw_draft(uuid, text, integer)
  from public, anon, authenticated;
revoke all on function public.marketplace_discard_draft(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.marketplace_version_immutable()
  from public, anon, authenticated;
grant execute on function public.marketplace_create_draft(
  text, text, text, text, text, jsonb, text, text, text, text,
  text[], text[], text, text, integer, integer, text, text, integer
) to service_role;
grant execute on function public.marketplace_publish_draft(uuid, text, integer)
  to service_role;
grant execute on function public.marketplace_withdraw_draft(uuid, text, integer)
  to service_role;
grant execute on function public.marketplace_discard_draft(uuid, text, integer) to service_role;
