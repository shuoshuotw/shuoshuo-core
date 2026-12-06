import { z } from "zod";
import { ApiError } from "@/lib/http/api-error";
import { json, route, text, withRoute } from "@/lib/http/with-route";
import { randomQuote } from "@/lib/quotes/random";
import { quoteFilter, quoteFilterQuery } from "@/lib/validators/quotes";

export const dynamic = "force-dynamic";

const query = quoteFilterQuery.extend({ format: z.enum(["json", "text"]).default("json") });

export const { GET, POST, PUT, PATCH, DELETE, OPTIONS } = route({
  GET: withRoute({ auth: "public", rate: "RL-PUBLIC", query }, async ({ query: q, requestId }) => {
    const filter = quoteFilter(q);
    if (filter.categories?.length === 0) throw new ApiError("NO_QUOTE_MATCHED");

    const quote = await randomQuote(filter, requestId);
    return q.format === "text" ? text(quote.content, { "X-Quote-Id": quote.id }) : json(quote, requestId);
  }),
});
