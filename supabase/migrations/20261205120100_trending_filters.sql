-- §8.3.2a: trending takes the same filters as the list and the random draw. min and max default to the full length
-- range; the old two-argument function goes, or PostgREST could not tell the two apart.
drop function private.trending_quotes(text[], int);

-- D-37: score = likes in the last 7 days + 5 x freshness; freshness falls linearly from 1 to 0 over 48 hours
create function private.trending_quotes(categories text[], n int, min int default null, max int default null) returns jsonb
language sql stable set search_path = '' as $$
  with recent_likes as (
    select l.quote_id, count(*) as likes from public.quote_likes l
    where l.created_at >= now() - interval '7 days'
    group by l.quote_id
  ), candidates as (
    select quote_id as id from recent_likes
    union
    select q.id from public.quotes q
    where q.status = 'published' and q.created_at >= now() - interval '48 hours'
  ), ranked as (
    select q as quote,
      coalesce(r.likes, 0)
        + 5 * greatest(0, 1 - extract(epoch from now() - q.created_at) / 172800) as score
    from candidates c
    join public.quotes q on q.id = c.id
    left join recent_likes r on r.quote_id = q.id
    where q.status = 'published' and (categories is null or q.category_key = any (categories))
      and q.length between coalesce(trending_quotes.min, 1) and coalesce(trending_quotes.max, 100)
    order by score desc, q.created_at desc
    limit least(n, 50)
  )
  select coalesce(jsonb_agg(private.quote_json(quote) order by score desc, (quote).created_at desc), '[]') from ranked;
$$;

grant execute on function private.trending_quotes(text[], int, int, int) to service_role;
