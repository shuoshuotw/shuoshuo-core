import { json, route, withRoute } from "@/lib/http/with-route";
import { rpc } from "@/lib/supabase";
import { CATEGORY_KEYS } from "@/lib/validators/common";
import { quoteFilter, trendingQuery } from "@/lib/validators/quotes";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = route({
  GET: withRoute(
    { auth: "public", rate: "RL-PUBLIC", cache: "C-30", query: trendingQuery },
    async ({ query, requestId }) => {
      const filter = quoteFilter(query);
      // Every category excluded: nothing can match
      if (filter.categories?.length === 0) return json([], requestId);
      return json(await rpc("trending_quotes", {
        categories: filter.categories ?? [...CATEGORY_KEYS],
        n: query.limit,
        min: filter.min,
        max: filter.max,
      }, { requestId }), requestId);
    },
  ),
});
