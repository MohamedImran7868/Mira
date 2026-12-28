import { logActivity } from "../_shared/activity.ts";
import { id, MiraError, optionalText, pageNumber } from "../_shared/check.ts";
import { maybe, readPage, searchable } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

serveActions("admin-users", "users", (action) => {
  action("list", { page: pageNumber, search: optionalText(100) }, ({ db, input }) => {
    const words = searchable(input.search);
    let query = db.from("user").select("userID, user_name, user_email, created_at", { count: "exact" })
      .eq("role", "student").order("created_at", { ascending: false });
    if (words) query = query.or(`user_name.ilike.%${words}%,user_email.ilike.%${words}%`);
    return readPage(query, input.page, (row) => ({
      id: row.userID,
      name: row.user_name ?? "",
      email: row.user_email,
      joinedAt: row.created_at,
    }));
  });

  // Deleting the sign-in deletes everything that belongs to the person with it.
  action("remove", { id }, async ({ db, caller, input }) => {
    const person = await maybe(
      db.from("user").select("user_name, user_image").eq("userID", input.id).eq("role", "student").maybeSingle(),
    );
    if (!person) throw new MiraError("not_found");
    if (person.user_image !== "Default_pfp.jpg") {
      await db.storage.from("profile-picture").remove([person.user_image]);
    }
    const { error } = await db.rpc("delete_auth_user", { user_id: input.id });
    if (error) throw error;
    // The log keeps no name of a person who is gone.
    await logActivity(db, caller, { did: "deleted", thing: "user", name: "" });
    return done;
  });
});
