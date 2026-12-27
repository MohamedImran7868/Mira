import {
  createPublicClient,
  readBody,
  readEmail,
  servePublic,
  siteUrl,
} from "../_shared/http.ts";

servePublic(async ({ req }) => {
  const { email } = await readBody(req);
  const { error } = await createPublicClient().auth.resend({
    type: "signup",
    email: readEmail(email),
    options: { emailRedirectTo: `${siteUrl()}/login` },
  });
  // Logged only, so the reply doesn't show whether the email has an account.
  if (error) console.error(error);
  return { success: true };
});
