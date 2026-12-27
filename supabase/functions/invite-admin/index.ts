import { invitationEmail, sendEmail } from "../_shared/email.ts";
import {
  HttpError,
  readBody,
  readEmail,
  serveFor,
  siteUrl,
} from "../_shared/http.ts";

const INVITE_HOURS = 24;

const createPassword = (): string =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))))
    .replaceAll("+", "-")
    .replaceAll("/", "_");

serveFor("super-admin", async ({ req, db, caller }) => {
  const email = readEmail((await readBody(req)).email);
  const password = createPassword();

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw new HttpError(400, error.message);
  const userId = data.user.id;

  try {
    const { error: userError } = await db.from("user").insert({
      userID: userId,
      user_email: email,
      role: "admin",
      isProfile_set: "not set",
    });
    if (userError) throw userError;

    const { error: adminError } = await db
      .from("admin")
      .insert({ userID: userId });
    if (adminError) throw adminError;

    const { error: inviteError } = await db.from("invitations").insert({
      email,
      invited_by: caller.id,
      user_id: userId,
      expires_at: new Date(Date.now() + INVITE_HOURS * 3_600_000).toISOString(),
    });
    if (inviteError) throw inviteError;

    // The email holds the only copy of the password.
    const sent = await sendEmail({
      to: email,
      subject: "Admin Invitation",
      html: invitationEmail({ email, password, loginUrl: `${siteUrl()}/login` }),
    });
    if (!sent) throw new HttpError(502, "The invitation email couldn't be sent");
  } catch (err) {
    await db.auth.admin.deleteUser(userId);
    throw err;
  }

  return { success: true, message: "Admin created successfully" };
});
