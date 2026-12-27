import { readBody, readPage, serveFor } from "../_shared/http.ts";

const PAGE_SIZE = 15;

serveFor("admin", async ({ req, db }) => {
  const { page, searchTerm } = await readBody(req);
  const from = (readPage(page) - 1) * PAGE_SIZE;

  let query = db
    .from("user")
    .select("userID, user_name, user_email, students(status)", {
      count: "exact",
    })
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  // These characters are part of the filter syntax, so a search can't use them.
  const search = String(searchTerm ?? "").replace(/[,()"\\%*]/g, " ").trim();
  if (search) {
    query = query.or(
      `user_name.ilike.%${search}%,user_email.ilike.%${search}%`,
    );
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return {
    students: data,
    totalCount: count ?? 0,
    totalPages: Math.ceil((count ?? 0) / PAGE_SIZE),
  };
});
