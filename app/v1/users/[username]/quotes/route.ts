import { ApiError } from "@/lib/http/api-error";
import { decodeCursor, olderThan, pageOf } from "@/lib/http/pagination";
import { jsonList, route, withRoute } from "@/lib/http/with-route";
import { QUOTE_SELECT, type QuoteRow, toQuote } from "@/lib/quotes/serialize";
import { db } from "@/lib/supabase";
import { findProfile } from "@/lib/users/profile";
import { quoteFilter, quotesQuery } from "@/lib/validators/quotes";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = route({
  GET: withRoute(
    { auth: "public", rate: "RL-PUBLIC", cache: "C-30", query: quotesQuery },
    async ({ params, query, requestId }) => {
      const after = decodeCursor(query.cursor);
      const filter = quoteFilter(query);
      const profile = await findProfile(params.username!);
      // Every category excluded: nothing can match
      if (filter.categories?.length === 0) return jsonList([], { limit: query.limit, next_cursor: null, has_more: false }, requestId);
      let read = db().from("quotes").select(QUOTE_SELECT).eq("submitter_id", profile.id).eq("status", "published")
        .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(query.limit + 1);
      if (filter.categories) read = read.in("category_key", filter.categories);
      if (filter.min !== undefined) read = read.gte("length", filter.min);
      if (filter.max !== undefined) read = read.lte("length", filter.max);
      if (after) read = read.or(olderThan(after));
      const { data, error } = await read;
      if (error) throw new ApiError("SERVICE_UNAVAILABLE", { cause: error });
      const page = pageOf(data, query.limit, (row) => ({ c: row.created_at, i: row.id }));
      return jsonList(page.items.map((row) => toQuote(row as QuoteRow)), page.pagination, requestId);
    },
  ),
});
