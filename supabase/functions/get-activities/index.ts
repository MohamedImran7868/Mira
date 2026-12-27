import { readBody, serveFor } from "../_shared/http.ts";

serveFor("admin", async ({ req, db }) => {
  const { limit } = await readBody(req);
  const { data, error } = await db
    .from("activities")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(Math.min(Math.max(Math.floor(Number(limit)) || 5, 1), 50));
  if (error) throw error;
  return data;
});
