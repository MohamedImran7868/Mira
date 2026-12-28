import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.121.0";

export type Database = SupabaseClient;

export const env = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
};

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const secretKey = (): string => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  return keys ? JSON.parse(keys).default : env("SUPABASE_SERVICE_ROLE_KEY");
};

/** Skips row level security, so check the caller before using it. */
export const connect = (): Database => createClient(env("SUPABASE_URL"), secretKey(), options);

/** Has the same rights as a visitor to the site. */
export const connectAsVisitor = (): Database => {
  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  return createClient(env("SUPABASE_URL"), keys ? JSON.parse(keys).default : env("SUPABASE_ANON_KEY"), options);
};

type Result<T> = { data: T; error: unknown };

/** Gives back the rows, or throws so the request fails in one place. */
export const rows = async <T>(query: PromiseLike<Result<T>>): Promise<NonNullable<T>> => {
  const { data, error } = await query;
  if (error) throw error;
  return data as NonNullable<T>;
};

/** Like rows, for a query that may find nothing. */
export const maybe = async <T>(query: PromiseLike<Result<T>>): Promise<T | null> => {
  const { data, error } = await query;
  if (error) throw error;
  return data ?? null;
};

/** Search text can't carry the characters that mean something in a filter. */
export const searchable = (words: string): string => words.replace(/[,()"\\%*_:]/g, " ").trim();

/** Today's date in Malaysia. */
export const today = (): string => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);

const encoder = new TextEncoder();

/** A scrambled code that can't be turned back, used for connections, limits, links and guest replies. */
export const scramble = async (text: string): Promise<string> => {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretKey()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(text));
  return Array.from(new Uint8Array(signed), (byte) => byte.toString(16).padStart(2, "0")).join("");
};

export const randomCode = (bytes: number): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");
