import { readBody, readChoice, serveFor } from "../_shared/http.ts";

const SORT_FIELDS = [
  "email",
  "status",
  "sent_at",
  "accepted_at",
  "expires_at",
] as const;

serveFor("super-admin", async ({ req, db }) => {
  const body = await readBody(req);
  const from = Math.max(0, Math.floor(Number(body.from)) || 0);
  const to = Math.min(
    Math.max(from, Math.floor(Number(body.to)) || 0),
    from + 49,
  );
  const { data, error, count } = await db
    .from("invitations")
    .select("id, email, status, sent_at, accepted_at, expires_at", {
      count: "exact",
    })
    .order(readChoice(body.sortField ?? "sent_at", SORT_FIELDS, "Sort"), {
      ascending: body.sortOrder === "asc",
    })
    .range(from, to);
  if (error) throw error;
  return { invitations: data, totalCount: count };
});
