import { z } from "zod";
import { ApiError } from "@/lib/http/api-error";
import { limitParam, paginationQuery } from "@/lib/http/pagination";
import { CATEGORY_KEYS, categoryKey, categoryList, lengthParam, quoteContent, sourceFrom } from "@/lib/validators/common";

// §8.3.1: which quotes a random draw or a list takes from
export const quoteFilterQuery = z.object({
  categories: categoryList.optional(),
  exclude_categories: categoryList.optional(),
  min_length: lengthParam.optional(),
  max_length: lengthParam.optional(),
});

/** The filter as categories to take from (an empty list matches nothing) and a length range. */
export function quoteFilter(query: z.infer<typeof quoteFilterQuery>) {
  if (query.categories && query.exclude_categories) throw new ApiError("CATEGORY_FILTER_CONFLICT");
  if (query.min_length !== undefined && query.max_length !== undefined && query.max_length < query.min_length) {
    throw new ApiError("INVALID_LENGTH_RANGE");
  }
  const excluded = query.exclude_categories;
  const categories = excluded ? CATEGORY_KEYS.filter((key) => !excluded.includes(key)) : query.categories;
  return { categories, min: query.min_length, max: query.max_length };
}

export const quotesQuery = paginationQuery.extend(quoteFilterQuery.shape);

export const trendingQuery = quoteFilterQuery.extend({ limit: limitParam(50) });

export const quoteQuery = z.object({ format: z.enum(["json", "text"]).default("json") });

export const createQuoteBody = z.strictObject({
  content: quoteContent,
  category: categoryKey,
  source_from: sourceFrom,
});

export const updateQuoteBody = createQuoteBody.partial().refine(
  (body) => Object.keys(body).length > 0,
  "至少提供一個欄位",
);
