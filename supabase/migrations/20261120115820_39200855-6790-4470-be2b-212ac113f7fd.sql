CREATE OR REPLACE FUNCTION public.articles_before_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if new.status = 'published' then
      new.published_at = coalesce(new.published_at, now());
    end if;
  elsif new.status = 'published' and old.status is distinct from 'published' then
    new.published_at = now();
  else
    new.published_at = old.published_at;
  end if;

  if new.status = 'draft' then
    new.featured = false;
  end if;
  return new;
end;
$function$;