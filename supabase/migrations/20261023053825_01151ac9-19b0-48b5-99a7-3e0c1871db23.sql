create type public.app_role as enum ('owner');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
revoke all on public.user_roles from anon;
grant select on public.user_roles to authenticated;
alter table public.user_roles enable row level security;
create policy "users read own roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.topics to anon, authenticated;
grant insert, update, delete on public.topics to authenticated;
alter table public.topics enable row level security;
create policy "public reads topics" on public.topics
  for select to anon, authenticated using (true);
create policy "owner full access" on public.topics
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

insert into public.topics (name, slug, sort_order) values
  ('Food', 'food', 1),
  ('Sleep', 'sleep', 2),
  ('Mind', 'mind', 3),
  ('Movement', 'movement', 4);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  alt_text text not null default '',
  caption text,
  width int,
  height int,
  created_at timestamptz not null default now()
);
grant select on public.images to anon, authenticated;
grant insert, update, delete on public.images to authenticated;
alter table public.images enable row level security;
create policy "public reads images" on public.images
  for select to anon, authenticated using (true);
create policy "owner full access" on public.images
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text,
  body_json jsonb not null default '{}',
  body_html text not null default '',
  body_text text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  topic_id uuid not null references public.topics(id) on delete restrict,
  cover_image_id uuid references public.images(id) on delete set null,
  featured boolean not null default false,
  published_at timestamptz,
  reading_time_minutes int not null default 1 check (reading_time_minutes >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(excerpt, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(body_text, '')), 'C')
  ) stored
);
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
alter table public.articles enable row level security;
create policy "public reads published" on public.articles
  for select to anon, authenticated using (status = 'published');
create policy "owner full access" on public.articles
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

create index articles_search_idx on public.articles using gin (search);
create unique index articles_one_featured_idx on public.articles (featured) where featured = true;
create index articles_status_published_at_idx on public.articles (status, published_at desc);
create index articles_topic_id_idx on public.articles (topic_id);

create or replace function public.articles_before_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  if tg_op = 'UPDATE' and old.published_at is not null then
    new.published_at = old.published_at;
  end if;
  if new.status = 'draft' then
    new.featured = false;
  end if;
  return new;
end;
$$;

create trigger articles_before_insert_update
  before insert or update on public.articles
  for each row execute function public.articles_before_write();

create table public.pages (
  slug text primary key check (slug in ('about', 'contact', 'health-note', 'privacy')),
  title text not null,
  body_json jsonb not null default '{}',
  body_html text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.pages to anon, authenticated;
grant insert, update, delete on public.pages to authenticated;
alter table public.pages enable row level security;
create policy "public reads pages" on public.pages
  for select to anon, authenticated using (true);
create policy "owner full access" on public.pages
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

insert into public.pages (slug, title) values
  ('about', 'About'),
  ('contact', 'Contact'),
  ('health-note', 'Health note'),
  ('privacy', 'Privacy');

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  blog_title text not null default 'Holavia',
  tagline text,
  home_welcome text,
  footer_text text,
  social_links jsonb not null default '{}',
  contact_email text,
  profile_image_id uuid references public.images(id) on delete set null,
  default_share_image_id uuid references public.images(id) on delete set null,
  last_backup_at timestamptz,
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
alter table public.site_settings enable row level security;
create policy "public reads site_settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "owner full access" on public.site_settings
  for all to authenticated
  using (public.has_role(auth.uid(), 'owner'))
  with check (public.has_role(auth.uid(), 'owner'));

insert into public.site_settings (id) values (1);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_articles_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();
create trigger set_pages_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();
create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

grant usage on schema public to anon, authenticated;

insert into public.user_roles (user_id, role)
select id, 'owner' from auth.users where email = 'anasdev36@gmail.com'
on conflict (user_id, role) do nothing;