import { serveFor } from "../_shared/http.ts";

const compare = (current: number, previous: number) => {
  if (previous === 0) {
    return current > 0
      ? { change: "+∞%", trend: "up" }
      : { change: "+0%", trend: "neutral" };
  }
  const percentage = ((current - previous) / previous) * 100;
  return {
    change: `${percentage >= 0 ? "+" : ""}${Math.round(percentage)}%`,
    trend: percentage > 0 ? "up" : percentage < 0 ? "down" : "neutral",
  };
};

const STATS = [
  { title: "Total Users", table: "user", column: "user_count" },
  { title: "New Feedback", table: "feedback", column: "feedback_count" },
  { title: "Resources", table: "resources", column: "resource_count" },
  { title: "Students", table: "students", column: "student_count" },
] as const;

serveFor("admin", async ({ db }) => {
  const { data: history, error } = await db
    .from("statistics_history")
    .select("user_count, feedback_count, resource_count, student_count")
    .order("date", { ascending: false })
    .limit(2);
  if (error) throw error;
  const yesterday = history[1];

  return Promise.all(STATS.map(async ({ title, table, column }) => {
    const { count, error } = await db
      .from(table)
      .select("*", { count: "exact", head: true });
    if (error) throw error;
    const value = count ?? 0;
    return { title, value, ...compare(value, yesterday?.[column] ?? 0) };
  }));
});
