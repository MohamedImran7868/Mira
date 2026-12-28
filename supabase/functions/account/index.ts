import { bool, email, language, MiraError, nullable, oneOf, optional, optionalText, text } from "../_shared/check.ts";
import { LEGAL_VERSION, LIMITS } from "../_shared/contract/limits.ts";
import { logAttack } from "../_shared/attacks.ts";
import { connectAsVisitor, maybe, rows, scramble } from "../_shared/database.ts";
import { type Context, done, limit, serveActions, siteUrl } from "../_shared/serve.ts";
import { readSettings } from "../_shared/settings.ts";
import { checkHuman, checkPassword } from "../_shared/sign-up-checks.ts";
import { isRudeName } from "../_shared/words.ts";

const HOUR = 3_600;
const robotToken = optional(text(4_096));
const name = text(LIMITS.name);
const password = text(200, { keepSpaces: true });

const checkName = (value: string): void => {
  if (isRudeName(value)) throw new MiraError("rude_name", "name");
};

/** Three emails an hour for one address, whoever asks for them. */
const limitEmails = (context: Context<"anyone">, address: string) =>
  limit(context, "emails", { seconds: HOUR, times: 3, who: address });

const signInAs = async (address: string, secret: string) => {
  const { data, error } = await connectAsVisitor().auth.signInWithPassword({ email: address, password: secret });
  return { session: data.session, error };
};

const WRONG_TRIES = 8;

serveActions("account", "anyone", (action) => {
  // Sign-in passes through here so that password guessing is slowed down and lands in the attack log.
  action("signIn", { email, password, robotToken }, async (context) => {
    const { input, db, address } = context;
    const tries = { seconds: 15 * 60, times: WRONG_TRIES };
    const isGuessing = await isOverTries(context, input.email);
    if (isGuessing) {
      await logAttack(db, { kind: "password_guessing", outcome: "blocked", address, place: "account", caller: null });
      throw new MiraError("too_many_tries");
    }
    await checkHuman(context, input.robotToken, "account");
    const { session, error } = await signInAs(input.email, input.password);
    if (error?.code === "email_not_confirmed") throw new MiraError("email_not_confirmed");
    if (error?.status === 429) throw new MiraError("too_many_tries");
    if (!session) {
      await limit(context, "wrong-password", { ...tries, who: `${address}:${input.email}` });
      throw new MiraError("wrong_login");
    }
    return { accessToken: session.access_token, refreshToken: session.refresh_token };
  });

  action("register", {
    name,
    email,
    password,
    language,
    agreed: bool,
    guessMood: bool,
    look: oneOf(["day", "night", "device"]),
    pip: bool,
    effects: nullable(bool),
    sceneMoving: bool,
    robotToken,
  }, async (context) => {
    const { input, db } = context;
    if (!input.agreed) throw new MiraError("required", "agreed");
    checkName(input.name);
    if ((await readSettings(db)).protectedUntil) throw new MiraError("sign_ups_paused");
    await checkHuman(context, input.robotToken, "account");
    await checkPassword(input.password);
    await limitEmails(context, input.email);

    // Signs up as a visitor, so this server never holds the new session.
    const { data, error } = await connectAsVisitor().auth.signUp({
      email: input.email,
      password: input.password,
      options: { emailRedirectTo: `${siteUrl()}/login` },
    });
    if (error?.code === "user_already_exists") throw new MiraError("email_taken", "email");
    if (error?.code === "weak_password") throw new MiraError("weak_password", "password");
    if (error?.status === 429) throw new MiraError("too_many_tries");
    if (error) throw new MiraError("email_not_sent");
    // Supabase answers with a made-up person when the email already has an account.
    if (!data.user?.identities?.length) throw new MiraError("email_taken", "email");

    const { look, pip, effects, sceneMoving } = input;
    const { error: profileError } = await db.rpc("create_profile", {
      p_user: data.user.id,
      p_name: input.name,
      p_email: input.email,
      p_language: input.language,
      p_version: LEGAL_VERSION,
      p_guess_mood: input.guessMood,
      p_preferences: { look, pip, effects, sceneMoving },
    });
    if (profileError) {
      // Without a profile the account can't be used, and its email would stay taken.
      await db.auth.admin.deleteUser(data.user.id);
      throw profileError;
    }
    return done;
  });

  // Both answer the same whether or not the email has an account, so nobody can use them to find out.
  action("resend", { email }, async (context) => {
    await limitEmails(context, context.input.email);
    const { error } = await connectAsVisitor().auth.resend({
      type: "signup",
      email: context.input.email,
      options: { emailRedirectTo: `${siteUrl()}/login` },
    });
    if (error) console.error("Resend failed:", error.code);
    return done;
  });

  action("reset", { email, robotToken }, async (context) => {
    await checkHuman(context, context.input.robotToken, "account");
    await limitEmails(context, context.input.email);
    const { error } = await connectAsVisitor().auth.resetPasswordForEmail(context.input.email, {
      redirectTo: `${siteUrl()}/new-password`,
    });
    if (error) console.error("Reset failed:", error.code);
    return done;
  });

  action("invitation", { token: text(100) }, async ({ db, input }) => {
    const invitation = await maybe(
      db.from("invitations").select("invited_by_name").eq("token_hash", await scramble(input.token)).eq(
        "status",
        "sent",
      )
        .gt("expires_at", new Date().toISOString()).maybeSingle(),
    );
    if (!invitation) throw new MiraError("link_expired");
    return { invitedBy: invitation.invited_by_name ?? "" };
  });

  action("acceptInvitation", {
    token: text(100),
    name,
    password,
    contact: optionalText(LIMITS.contact),
  }, async ({ db, input }) => {
    checkName(input.name);
    const tokenHash = await scramble(input.token);
    const invitation = await maybe(
      db.from("invitations").select("email").eq("token_hash", tokenHash).eq("status", "sent")
        .gt("expires_at", new Date().toISOString()).maybeSingle(),
    );
    if (!invitation) throw new MiraError("link_expired");
    await checkPassword(input.password);

    // The link proves who they are: a super admin sent it to them.
    const { data, error } = await db.auth.admin.createUser({
      email: invitation.email,
      password: input.password,
      email_confirm: true,
    });
    if (error?.code === "email_exists") throw new MiraError("email_taken");
    if (error) throw error;
    const accepted = await db.rpc("accept_invitation", {
      p_token_hash: tokenHash,
      p_user: data.user.id,
      p_name: input.name,
      p_contact: input.contact,
    });
    if (accepted.error || !accepted.data) {
      await db.auth.admin.deleteUser(data.user.id);
      if (accepted.error) throw accepted.error;
      throw new MiraError("link_expired");
    }
    const { session } = await signInAs(invitation.email, input.password);
    if (!session) throw new MiraError("unknown");
    return { accessToken: session.access_token, refreshToken: session.refresh_token };
  });

  // For an admin who lost their phone. The old phone stops working and they connect a new one.
  action("useBackupCode", { code: text(20) }, async (context) => {
    const { db, caller, input } = context;
    if (!caller) throw new MiraError("sign_in_needed");
    await limit(context, "backup-codes", { seconds: HOUR, times: 5 });
    const used = await rows(
      db.from("backup_codes").update({ used_at: new Date().toISOString() })
        .eq("user_id", caller.id).eq("code_hash", await scramble(input.code.toLowerCase().replace(/\W/g, "")))
        .is("used_at", null).select("user_id"),
    );
    if (!used.length) throw new MiraError("wrong_code", "code");
    const { data, error } = await db.auth.admin.mfa.listFactors({ userId: caller.id });
    if (error) throw error;
    for (const factor of data.factors) await db.auth.admin.mfa.deleteFactor({ id: factor.id, userId: caller.id });
    return done;
  });
});

/** Looks without counting, so a person who types the right password is never counted. */
async function isOverTries({ db, address }: Context<"anyone">, who: string): Promise<boolean> {
  const key = await scramble(`wrong-password:${address}:${who}`);
  const recent = await rows(
    db.from("rate_hits").select("hits").eq("key", key).gt(
      "window_start",
      new Date(Date.now() - 15 * 60_000).toISOString(),
    ),
  );
  return recent.some((window) => window.hits >= WRONG_TRIES);
}
