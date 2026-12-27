import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2.121.0";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

/** An error whose message is safe to show to the caller. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export type Caller = {
  id: string;
  email: string;
  name: string;
  role: "student" | "admin";
  studentId: string | null;
  adminId: string | null;
  isSuperAdmin: boolean;
};

type Access = "signed-in" | "student" | "admin" | "super-admin";

const env = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false },
};

/** Bypasses row level security, so check the caller before using it. */
const createAdminClient = (): SupabaseClient =>
  createClient(
    env("SUPABASE_URL"),
    JSON.parse(env("SUPABASE_SECRET_KEYS")).default,
    clientOptions,
  );

/** Has the same rights as a visitor to the website. */
export const createPublicClient = (): SupabaseClient =>
  createClient(
    env("SUPABASE_URL"),
    JSON.parse(env("SUPABASE_PUBLISHABLE_KEYS")).default,
    clientOptions,
  );

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const getCaller = async (
  req: Request,
  db: SupabaseClient,
): Promise<Caller> => {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "Please sign in");

  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Please sign in");

  // The role comes from the database. Users can edit their own auth metadata.
  const { data: profile, error: profileError } = await db
    .from("user")
    .select(
      "userID, user_email, user_name, role, students(studentid), admin(adminid, super_admin)",
    )
    .eq("userID", data.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile) throw new HttpError(403, "Profile not found");

  const student = [profile.students].flat()[0];
  const admin = [profile.admin].flat()[0];
  return {
    id: profile.userID,
    email: profile.user_email,
    name: profile.user_name ?? "",
    role: profile.role,
    studentId: student?.studentid ?? null,
    adminId: admin?.adminid ?? null,
    isSuperAdmin: profile.role === "admin" && admin?.super_admin === "yes",
  };
};

const isAllowed = (caller: Caller, access: Access): boolean => {
  switch (access) {
    case "signed-in":
      return true;
    case "student":
      return caller.role === "student" && caller.studentId !== null;
    case "admin":
      return caller.role === "admin";
    case "super-admin":
      return caller.isSuperAdmin;
  }
};

const respond = async (
  req: Request,
  run: () => Promise<Response | unknown>,
): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const result = await run();
    return result instanceof Response ? result : json(result);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
};

/** Serves a function that only the given kind of signed-in user can call. */
export const serveFor = (
  access: Access,
  handler: (
    context: { req: Request; db: SupabaseClient; caller: Caller },
  ) => Promise<unknown>,
): void => {
  Deno.serve((req) =>
    respond(req, async () => {
      const db = createAdminClient();
      const caller = await getCaller(req, db);
      if (!isAllowed(caller, access)) {
        throw new HttpError(403, "You don't have access to this");
      }
      return handler({ req, db, caller });
    })
  );
};

/** Serves a function that anyone can call, signed in or not. */
export const servePublic = (
  handler: (context: { req: Request; db: SupabaseClient }) => Promise<unknown>,
): void => {
  Deno.serve((req) =>
    respond(req, () => handler({ req, db: createAdminClient() }))
  );
};

/** Answers for a function the website no longer uses. */
export const serveRetired = (): void => {
  Deno.serve((req) =>
    respond(req, () =>
      Promise.reject(new HttpError(410, "This function is no longer used")))
  );
};

export const readBody = async (
  req: Request,
): Promise<Record<string, unknown>> => {
  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "The request body must be a JSON object");
  }
  return body;
};

export const readText = (
  value: unknown,
  label: string,
  maxLength = 200,
): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, `${label} is required`);
  }
  if (value.length > maxLength) throw new HttpError(400, `${label} is too long`);
  return value;
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const readId = (value: unknown, label: string): string => {
  if (typeof value !== "string" || !UUID.test(value)) {
    throw new HttpError(400, `${label} is not valid`);
  }
  return value;
};

export const readEmail = (value: unknown): string => {
  const email = readText(value, "Email", 254).trim().toLowerCase();
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) {
    throw new HttpError(400, "Email is not valid");
  }
  return email;
};

export const readChoice = <T extends string>(
  value: unknown,
  choices: readonly T[],
  label: string,
): T => {
  const choice = choices.find((option) => option === value);
  if (!choice) throw new HttpError(400, `${label} is not valid`);
  return choice;
};

export const readPage = (value: unknown): number =>
  Math.max(1, Math.floor(Number(value)) || 1);

/** The website's address, without a slash at the end. */
export const siteUrl = (): string =>
  (Deno.env.get("SITE_URL") || "http://localhost:5173").replace(/\/+$/, "");
