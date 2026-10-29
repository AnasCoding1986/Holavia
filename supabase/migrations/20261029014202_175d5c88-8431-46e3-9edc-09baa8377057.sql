create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if TG_TABLE_NAME = 'articles' then
    if new.title is not distinct from old.title
       and new.slug is not distinct from old.slug
       and new.excerpt is not distinct from old.excerpt
       and new.body_json is not distinct from old.body_json
       and new.body_html is not distinct from old.body_html
       and new.topic_id is not distinct from old.topic_id
       and new.cover_image_id is not distinct from old.cover_image_id then
      return new;
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;