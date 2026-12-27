import { readBody, readPage, serveFor } from "../_shared/http.ts";

const PAGE_SIZE = 9;

serveFor("signed-in", async ({ req, db }) => {
  const { page, type, searchQuery } = await readBody(req);
  const from = (readPage(page) - 1) * PAGE_SIZE;

  let query = db
    .from("resources")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (type) query = query.eq("resource_type", type);
  if (searchQuery) query = query.ilike("resource_name", `%${searchQuery}%`);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, totalPages: Math.ceil((count ?? 0) / PAGE_SIZE) || 1 };
});
