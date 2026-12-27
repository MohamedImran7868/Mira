import { readBody, readChoice, readPage, serveFor } from "../_shared/http.ts";

const PAGE_SIZE = 15;
const SORT_FIELDS = [
  "timestamp",
  "feedback_category",
  "feedback_rating",
  "feedback_by",
  "feedback_title",
  "created_at",
] as const;

const CATEGORY_NAMES: Record<string, string> = {
  general: "General Feedback",
  bug: "Bug Report",
  feature: "Feature Request",
  improvement: "Improvement Suggestion",
  response: "Chatbot Response",
};

type Filters = {
  category?: string;
  rating?: number;
  startDate?: string;
  endDate?: string;
};

serveFor("admin", async ({ req, db }) => {
  const body = await readBody(req);
  const filters = (body.filters ?? {}) as Filters;
  const from = (readPage(body.page) - 1) * PAGE_SIZE;

  let query = db
    .from("feedback")
    .select(
      `feedback_id, feedback_title, feedback_message, feedback_rating,
       feedback_category, feedback_by, timestamp, created_at,
       user:students(user:user(user_name))`,
      { count: "exact" },
    )
    .order(readChoice(body.sortField ?? "timestamp", SORT_FIELDS, "Sort"), {
      ascending: body.sortOrder === "asc",
    })
    .range(from, from + PAGE_SIZE - 1);

  if (filters.category) query = query.eq("feedback_category", filters.category);
  if (filters.rating) query = query.eq("feedback_rating", filters.rating);
  if (filters.startDate && filters.endDate) {
    query = query
      .gte("timestamp", filters.startDate)
      .lte("timestamp", filters.endDate);
  }
  if (body.searchQuery) {
    query = query.ilike("feedback_by", `%${body.searchQuery}%`);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return {
    feedback: data.map((item) => ({
      ...item,
      displayCategory: CATEGORY_NAMES[item.feedback_category] ??
        item.feedback_category,
    })),
    totalCount: count ?? 0,
    totalPages: Math.ceil((count ?? 0) / PAGE_SIZE) || 1,
  };
});
