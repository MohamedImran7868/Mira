import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  ActionName,
  FunctionName,
  InputOf,
  OutputOf,
  TalkEvent,
  TalkInput,
} from "../../supabase/functions/_shared/contract/api";
import { LEGAL_VERSION } from "../../supabase/functions/_shared/contract/limits";

export const SERVER = "http://127.0.0.1:54330";
const status = execFileSync("npx", ["supabase", "status", "-o", "env"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
});
const setting = (name: string): string => status.match(new RegExp(`^${name}="(.*)"$`, "m"))?.[1] ?? "";
export const PUBLIC_KEY = setting("PUBLISHABLE_KEY");
const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const PASSWORD = "a quiet lake at dusk";
/** The database itself, for setting up and for looking at what was saved. */
export const database = createClient(SERVER, setting("SECRET_KEY"), options);

export type Refusal = { code: string; field?: string };
export type Person = { id: string; email: string; client: SupabaseClient; token: string; address: string };

/** Every person comes from an address of their own, so their limits don't touch each other. */
export const newAddress = (): string =>
  `10.${Array.from({ length: 3 }, () => Math.floor(Math.random() * 250) + 1).join(".")}`;

const post = (name: string, body: unknown, { token = PUBLIC_KEY, address = newAddress() }: Partial<Person> = {}) =>
  fetch(`${SERVER}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "x-forwarded-for": address,
      Origin: "http://localhost:5173",
    },
    body: JSON.stringify(body),
  });

/** Calls an action as someone. Gives back the result, or the refusal. */
export const call = async <F extends FunctionName, A extends ActionName<F>>(
  who: Partial<Person> | undefined,
  name: F,
  action: A,
  input: InputOf<F, A>,
): Promise<OutputOf<F, A>> => {
  const response = await post(name, { action, ...(input as object) }, who);
  const body = await response.json();
  if (!response.ok) throw body as Refusal;
  return body;
};

/** The code a call was refused with. Fails when it wasn't refused. */
export const refusalOf = async (request: Promise<unknown>): Promise<string> => {
  try {
    await request;
  } catch (refusal) {
    return (refusal as Refusal).code;
  }
  throw new Error("It was allowed");
};

export const talk = async (who: Partial<Person>, input: Partial<TalkInput>) => {
  const response = await post("talk", { clientId: randomUUID(), language: "en", ...input }, who);
  const lines = (await response.text())
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  if (!response.ok) return { text: "", refused: lines[0].code as string, chat: undefined, done: undefined };
  const events = lines as TalkEvent[];
  const find = <T extends TalkEvent["type"]>(type: T) =>
    events.find((event): event is Extract<TalkEvent, { type: T }> => event.type === type);
  return {
    text: events.map((event) => (event.type === "text" ? event.text : "")).join(""),
    chat: find("chat")?.chat,
    done: find("done"),
    refused: find("error")?.code as string | undefined,
  };
};

const signIn = async (id: string, email: string): Promise<Person> => {
  const client = createClient(SERVER, PUBLIC_KEY, options);
  const { data, error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return { id, email, client, token: data.session.access_token, address: newAddress() };
};

const newEmail = (name: string): string => `${name}-${randomUUID().slice(0, 8)}@example.com`;

export const newUser = async (name = "aina"): Promise<Person> => {
  const email = newEmail(name);
  const { data, error } = await database.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  const profile = await database.rpc("create_profile", {
    p_user: data.user.id,
    p_name: name,
    p_email: email,
    p_language: "en",
    p_version: LEGAL_VERSION,
    p_guess_mood: false,
    p_preferences: {},
  });
  if (profile.error) throw profile.error;
  return signIn(data.user.id, email);
};

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** What an authenticator app would show right now. */
export const phoneCode = (secret: string): string => {
  const bits = [...secret].map((letter) => BASE32.indexOf(letter).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(time).digest();
  const start = (hash.at(-1) ?? 0) & 15;
  return String((hash.readUInt32BE(start) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};

/** Sets up the code from the phone and gives back a sign-in that has passed it. */
export const enterCode = async (person: Person): Promise<Person> => {
  const { mfa } = person.client.auth;
  const factor = await mfa.enroll({ factorType: "totp", friendlyName: randomUUID() });
  if (factor.error) throw factor.error;
  const { data, error } = await mfa.challengeAndVerify({
    factorId: factor.data.id,
    code: phoneCode(factor.data.totp.secret),
  });
  if (error) throw error;
  return { ...person, token: data.access_token };
};

export const newAdmin = async ({
  name = "farid",
  areas = [],
  isSuper = false,
}: { name?: string; areas?: string[]; isSuper?: boolean } = {}): Promise<Person> => {
  const email = newEmail(name);
  const { data, error } = await database.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  await database.from("user").insert({ userID: data.user.id, user_name: name, user_email: email, role: "admin" });
  await database.from("admin").insert({ userID: data.user.id, areas, super_admin: isSuper ? "yes" : "no" });
  return signIn(data.user.id, email);
};
