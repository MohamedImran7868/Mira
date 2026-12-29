import type { Area, Invitation } from "../_shared/contract/api.ts";
import { logActivity, toActivity } from "../_shared/activity.ts";
import { bool, email, id, list, MiraError, oneOf, optionalText, pageNumber } from "../_shared/check.ts";
import { type Database, maybe, randomCode, readPage, rows, scramble, searchable } from "../_shared/database.ts";
import { invitationEmail, sendEmail } from "../_shared/emails.ts";
import { readPreferences } from "../_shared/preferences.ts";
import { type Caller, done, serveActions, siteUrl } from "../_shared/serve.ts";

const areas = list(oneOf(["users", "feedback", "resources", "health"]), 4);
const DAY = 86_400_000;

const nameOf = async (db: Database, userId: string): Promise<string> => {
  const person = await maybe(
    db.from("user").select("user_name").eq("userID", userId).eq("role", "admin").maybeSingle(),
  );
  if (!person) throw new MiraError("not_found");
  return person.user_name ?? "";
};

/** A fresh link each time. Only a scrambled copy is kept, so an old link stops working. */
const makeLink = async () => {
  const token = randomCode(24);
  return {
    path: `/admin/join?token=${token}`,
    row: {
      token_hash: await scramble(token),
      status: "sent",
      sent_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + DAY).toISOString(),
    },
  };
};

const deliver = async (db: Database, caller: Caller, to: string, path: string) => {
  const { language } = await readPreferences(db, caller.id);
  // The link also comes back to the page, so inviting works before any email service is set up.
  return { link: siteUrl() + path, emailed: await sendEmail(to, invitationEmail(path), language) };
};

const statusOf = (row: { status: string; expires_at: string }): Invitation["status"] => {
  if (row.status === "registered") return "accepted";
  if (row.status === "cancelled") return "cancelled";
  return row.status === "sent" && Date.parse(row.expires_at) > Date.now() ? "waiting" : "expired";
};

serveActions("admin-team", "super-admin", (action) => {
  action("list", {}, async ({ db }) => {
    const [admins, invitations, sessions] = await Promise.all([
      rows(
        db.from("admin").select(
          "userID, admin_contact, super_admin, areas, user!admin_userID_fkey1(user_name, user_email)",
        ).order("created_at"),
      ),
      rows(
        db.from("invitations").select("id, email, areas, status, sent_at, expires_at").order("sent_at", {
          ascending: false,
        }).limit(30),
      ),
      db.auth.admin.listUsers({ perPage: 1_000 }),
    ]);
    if (sessions.error) throw sessions.error;
    const lastSignIn = new Map(sessions.data.users.map((user) => [user.id, user.last_sign_in_at]));
    return {
      members: admins.map((row) => {
        const person = [row.user].flat()[0];
        const signedIn = lastSignIn.get(row.userID);
        return {
          id: row.userID,
          name: person?.user_name ?? "",
          email: person?.user_email ?? "",
          contact: row.admin_contact ?? "",
          isSuperAdmin: row.super_admin === "yes",
          areas: row.areas as Area[],
          activeToday: signedIn !== undefined && Date.now() - Date.parse(signedIn) < DAY,
        };
      }),
      invitations: invitations.map((row) => ({
        id: row.id,
        email: row.email,
        areas: row.areas,
        status: statusOf(row),
        sentAt: row.sent_at,
      })),
    };
  });

  action("invite", { email, areas }, async ({ db, caller, input }) => {
    const [person, pending] = await Promise.all([
      maybe(db.from("user").select("role").eq("user_email", input.email).maybeSingle()),
      maybe(
        db.from("invitations").select("id").eq("email", input.email).eq("status", "sent")
          .gt("expires_at", new Date().toISOString()).limit(1).maybeSingle(),
      ),
    ]);
    if (person) throw new MiraError(person.role === "admin" ? "already_admin" : "email_taken", "email");
    if (pending) throw new MiraError("invite_pending", "email");
    const { path, row } = await makeLink();
    await rows(
      db.from("invitations").insert({
        ...row,
        email: input.email,
        areas: input.areas,
        invited_by: caller.id,
        invited_by_name: caller.name,
      }),
    );
    await logActivity(db, caller, { did: "invited", thing: "admin", name: input.email });
    return await deliver(db, caller, input.email, path);
  });

  action("renewLink", { id }, async ({ db, caller, input }) => {
    const { path, row } = await makeLink();
    const renewed = await rows(
      db.from("invitations").update(row).eq("id", input.id).neq("status", "registered").select("email"),
    );
    if (!renewed.length) throw new MiraError("not_found");
    return await deliver(db, caller, renewed[0].email, path);
  });

  action("cancelInvite", { id }, async ({ db, caller, input }) => {
    const cancelled = await rows(
      db.from("invitations").update({ status: "cancelled", token_hash: null }).eq("id", input.id).eq("status", "sent")
        .select("email"),
    );
    if (!cancelled.length) throw new MiraError("changed_meanwhile");
    await logActivity(db, caller, { did: "invite_cancelled", thing: "admin", name: cancelled[0].email });
    return done;
  });

  action("saveAreas", { id, areas }, async ({ db, caller, input }) => {
    const name = await nameOf(db, input.id);
    await rows(db.from("admin").update({ areas: [...new Set(input.areas)] }).eq("userID", input.id));
    await logActivity(db, caller, { did: "areas_changed", thing: "admin", name });
    return done;
  });

  action("setSuper", { id, isSuperAdmin: bool }, async ({ db, caller, input }) => {
    const name = await nameOf(db, input.id);
    const { data, error } = await db.rpc("change_super_admin", { p_user: input.id, p_super: input.isSuperAdmin });
    if (error) throw error;
    if (data !== "ok") throw new MiraError(data);
    await logActivity(db, caller, { did: input.isSuperAdmin ? "made_super" : "undid_super", thing: "admin", name });
    return done;
  });

  action("remove", { id }, async ({ db, caller, input }) => {
    const name = await nameOf(db, input.id);
    const { data, error } = await db.rpc("remove_admin", { p_user: input.id });
    if (error) throw error;
    if (data !== "ok") throw new MiraError(data);
    // Someone who removed their own account can't be linked to the entry any more, but their name stays.
    if (input.id !== caller.id) await logActivity(db, caller, { did: "removed", thing: "admin", name });
    return done;
  });

  action("activity", { page: pageNumber, search: optionalText(100) }, ({ db, input }) => {
    const words = searchable(input.search);
    let query = db.from("activities").select("*", { count: "exact" }).order("created_at", { ascending: false });
    if (words) query = query.or(`actor_name.ilike.%${words}%,entity_name.ilike.%${words}%`);
    return readPage(query, input.page, toActivity);
  });
});
