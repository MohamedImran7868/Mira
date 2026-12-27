import {
  createPublicClient,
  HttpError,
  readBody,
  readEmail,
  readText,
  servePublic,
  siteUrl,
} from "../_shared/http.ts";

servePublic(async ({ req, db }) => {
  const body = await readBody(req);
  const email = readEmail(body.email);
  const password = readText(body.password, "Password");
  const student = (body.studentData ?? {}) as Record<string, unknown>;
  const name = readText(student.name, "Name");
  const studentNumber = readText(student.id, "Student ID", 10);

  // Signs up as a visitor, so that this client never holds the new session.
  const { data, error } = await createPublicClient().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${siteUrl()}/login`,
    },
  });
  if (error) throw new HttpError(400, error.message);
  // Supabase returns a made-up user when the email is already registered.
  if (!data.user?.identities?.length) {
    throw new HttpError(400, "This email is already registered");
  }
  const userId = data.user.id;

  try {
    const { error: userError } = await db.from("user").insert({
      userID: userId,
      user_name: name,
      user_email: email,
      role: "student",
      isProfile_set: "set",
    });
    if (userError) throw userError;

    const { data: created, error: studentError } = await db
      .from("students")
      .insert({ userID: userId, id: studentNumber, status: "active" })
      .select()
      .single();
    if (studentError) throw studentError;

    return {
      success: true,
      userid: userId,
      userName: name,
      studentId: created.studentid,
    };
  } catch (err) {
    // Without a profile the account can't be used, and its email stays taken.
    await db.auth.admin.deleteUser(userId);
    throw err;
  }
});
