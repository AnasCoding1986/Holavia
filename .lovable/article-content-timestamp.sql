-- Pending owner review: not applied.
-- Keep the existing triggers, and leave pages/site_settings behaviour unchanged.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_table_schema = 'public' and tg_table_name = 'articles' then
    if row(new.title, new.slug, new.excerpt, new.body_json, new.body_html,
           new.topic_id, new.cover_image_id)
       is distinct from
       row(old.title, old.slug, old.excerpt, old.body_json, old.body_html,
           old.topic_id, old.cover_image_id) then
      new.updated_at = now();
    else
      new.updated_at = old.updated_at;
    end if;
  else
    new.updated_at = now();
  end if;
  return new;
end;
$$;