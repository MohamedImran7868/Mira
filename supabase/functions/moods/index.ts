import { day, MiraError, oneOf } from "../_shared/check.ts";
import { rows, today } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

const LONGEST = 400 * 86_400_000;

serveActions("moods", "user", (action) => {
  action("list", { from: day, to: day }, async ({ db, caller, input }) => {
    if (Date.parse(input.to) - Date.parse(input.from) > LONGEST) throw new MiraError("not_valid", "from");
    return await rows(
      db.from("moods").select("day, mood, source").eq("user_id", caller.id)
        .gte("day", input.from).lte("day", input.to).order("day"),
    );
  });

  action("save", { day, mood: oneOf([1, 2, 3, 4, 5]) }, async ({ db, caller, input }) => {
    if (input.day > today()) throw new MiraError("not_valid", "day");
    const { error } = await db.rpc("save_mood", {
      p_user: caller.id,
      p_day: input.day,
      p_mood: input.mood,
      p_source: "tap",
    });
    if (error) throw error;
    return done;
  });
});
