import type { ActionName, Area, FunctionName, InputOf, OutputOf } from "./contract/api.ts";
import type { ErrorCode } from "./contract/error-codes.ts";
import { type Check, type Checked, MiraError, object, type Shape } from "./check.ts";
import { connect, type Database, maybe, scramble } from "./database.ts";
import { logAttack, looksLikeAttack } from "./attacks.ts";

export type Caller = {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  /** The row in user_accounts that chats and feedback belong to. Admins have none. */
  accountId: string | null;
  isSuperAdmin: boolean;
  areas: Area[];
  /** True once the code from the phone was entered in this sign-in. */
  provedByCode: boolean;
  /** Their own sign-in, for the few things Supabase only lets a person do themselves. */
  token: string;
};

/** Who may call a function. An area is one part of the admin pages. */
export type Access = "anyone" | "signed-in" | "user" | "admin" | "super-admin" | Area;
type CallerFor<A extends Access> = A extends "anyone" ? Caller | null
  : A extends "user" ? Caller & { accountId: string }
  : Caller;

export type Context<A extends Access> = {
  req: Request;
  db: Database;
  caller: CallerFor<A>;
  address: string;
};

const STATUS: Partial<Record<ErrorCode, number>> = {
  sign_in_needed: 401,
  wrong_login: 401,
  no_access: 403,
  code_needed: 403,
  guests_off: 403,
  sign_ups_paused: 403,
  robot_check_failed: 403,
  not_found: 404,
  changed_meanwhile: 409,
  too_many_tries: 429,
  daily_limit: 429,
  guest_limit: 429,
  mira_busy: 503,
  paused: 503,
  email_not_sent: 502,
  unknown: 500,
};

/** The site's address, without a slash at the end. */
export const siteUrl = (): string => (Deno.env.get("SITE_URL") || "http://localhost:5173").replace(/\/+$/, "");

/** Only Mira's own addresses may call. ALLOWED_ORIGINS adds more, such as a preview site. */
const allowedOrigins =
  (): string[] => [siteUrl(), ...(Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((o) => o.trim())];

export const corsFor = (req: Request): Record<string, string> => {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": allowedOrigins().includes(origin) ? origin : siteUrl(),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
};

const json = (req: Request, body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { ...corsFor(req), "Content-Type": "application/json" } });

const addressOf = (req: Request): string => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

const provedByCode = (token: string): boolean => {
  try {
    const body = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    return JSON.parse(atob(body)).aal === "aal2";
  } catch {
    return false;
  }
};

const findCaller = async (req: Request, db: Database): Promise<Caller | null> => {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  // Without a sign-in, the site sends its public key here instead.
  if (!token || token.startsWith("sb_")) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;

  // The role comes from the database, because people can change what their own sign-in says.
  const profile = await maybe(
    db.from("user")
      .select(
        "userID, user_email, user_name, role, user_accounts(user_account_id), admin!admin_userID_fkey1(super_admin, areas)",
      )
      .eq("userID", data.user.id)
      .maybeSingle(),
  );
  if (!profile) return null;
  const account = [profile.user_accounts].flat()[0];
  const admin = [profile.admin].flat()[0];
  return {
    id: profile.userID,
    email: profile.user_email,
    name: profile.user_name ?? "",
    role: profile.role === "admin" ? "admin" : "user",
    accountId: account?.user_account_id ?? null,
    isSuperAdmin: profile.role === "admin" && admin?.super_admin === "yes",
    areas: admin?.areas ?? [],
    provedByCode: provedByCode(token),
    token,
  };
};

const isAdminOnly = (access: Access): boolean => !["anyone", "signed-in", "user"].includes(access);

const mayEnter = (caller: Caller, access: Access): boolean => {
  if (access === "signed-in") return true;
  if (access === "user") return caller.role === "user" && caller.accountId !== null;
  if (caller.role !== "admin") return false;
  if (access === "admin" || caller.isSuperAdmin) return true;
  return access !== "super-admin" && caller.areas.some((area) => area === access);
};

const checkAccess = async (context: Context<"anyone">, access: Access, place: string): Promise<void> => {
  const { db, caller, address } = context;
  if (access === "anyone") return;
  if (!caller) throw new MiraError("sign_in_needed");
  if (!mayEnter(caller, access)) {
    if (caller.role === "user") {
      await logAttack(db, { kind: "no_permission", outcome: "refused", address, place, caller });
    }
    throw new MiraError("no_access");
  }
  if (isAdminOnly(access) && !caller.provedByCode) throw new MiraError("code_needed");
};

/** Room for someone clicking quickly through heavy pages, and for guests who share one Wi-Fi. */
const REQUESTS_PER_MINUTE = 180;

/** Throws once the same person or connection does something too often. */
export const limit = async (
  { db, caller, address }: Pick<Context<"anyone">, "db" | "caller" | "address">,
  what: string,
  { seconds, times, code = "too_many_tries", who }: { seconds: number; times: number; code?: ErrorCode; who?: string },
): Promise<void> => {
  const key = await scramble(`${what}:${who ?? caller?.id ?? address}`);
  const { data: allowed, error } = await db.rpc("allow_hit", { p_key: key, p_seconds: seconds, p_limit: times });
  if (error) throw error;
  if (allowed) return;
  if (what === "requests") {
    await logAttack(db, { kind: "too_many_requests", outcome: "slowed", address, place: what, caller });
  }
  throw new MiraError(code);
};

const isBlocked = async (db: Database, address: string): Promise<boolean> => {
  const row = await maybe(
    db.from("blocked_addresses").select("address").eq("address", address).gt("blocked_until", new Date().toISOString())
      .maybeSingle(),
  );
  return row !== null;
};

const answer = async (req: Request, run: () => Promise<unknown>): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req) });
  try {
    const result = await run();
    return result instanceof Response ? result : json(req, result);
  } catch (error) {
    if (error instanceof MiraError) {
      return json(req, { code: error.code, field: error.field }, STATUS[error.code] ?? 400);
    }
    // Names and codes only. What a person typed never goes to the logs.
    const { name, code, message } = (error ?? {}) as { name?: string; code?: string; message?: string };
    console.error("Request failed:", name ?? "", code ?? "", message ?? "");
    return json(req, { code: "unknown" satisfies ErrorCode }, 500);
  }
};

export const readRequest = async (req: Request): Promise<Record<string, unknown>> => {
  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new MiraError("not_valid");
  return body;
};

export const identify = async (req: Request, db: Database): Promise<Context<"anyone">> => ({
  req,
  db,
  address: addressOf(req),
  caller: await findCaller(req, db),
});

/** Everything that is the same for every request: who is asking, from where, and whether they may. */
export const enter = async <A extends Access>(req: Request, access: A, place: string): Promise<Context<A>> => {
  const context = await identify(req, connect());
  if (await isBlocked(context.db, context.address)) throw new MiraError("no_access");
  await limit(context, "requests", { seconds: 60, times: REQUESTS_PER_MINUTE });
  await checkAccess(context, access, place);
  return context as Context<A>;
};

export const serve = (run: (req: Request) => Promise<unknown>): void => {
  Deno.serve((req) => answer(req, () => run(req)));
};

type Handler<A extends Access, S extends Shape, Output> = {
  input: Check<Checked<S>>;
  access: Access;
  run: (context: Context<A> & { input: Checked<S> }) => Promise<Output>;
};

/** Serves one function with several actions. The contract decides what each one takes and gives back. */
export const serveActions = <F extends FunctionName, A extends Access>(
  name: F,
  access: A,
  build: (
    action: <N extends ActionName<F>, S extends Shape>(
      name: N,
      shape: S & { [K in keyof InputOf<F, N>]-?: Check<InputOf<F, N>[K]> },
      run: (context: Context<A> & { input: InputOf<F, N> }) => Promise<OutputOf<F, N>>,
      stricter?: Access,
    ) => void,
  ) => void,
): void => {
  const actions = new Map<string, Handler<A, Shape, unknown>>();
  build((action, shape, run, stricter = access) => {
    actions.set(action, {
      input: object(shape as Shape),
      access: stricter,
      run: run as Handler<A, Shape, unknown>["run"],
    });
  });

  serve(async (req) => {
    const { action, ...rest } = await readRequest(req);
    const handler = typeof action === "string" ? actions.get(action) : undefined;
    if (!handler) throw new MiraError("not_found");
    const context = await enter(req, access, name);
    if (handler.access !== access) await checkAccess({ ...context }, handler.access, `${name}/${action}`);
    const trick = looksLikeAttack(name, rest);
    if (trick) await logAttack(context.db, { ...trick, address: context.address, place: name, caller: context.caller });
    return handler.run({ ...context, input: handler.input(rest, "request") });
  });
};

export const done = { ok: true } as const;
