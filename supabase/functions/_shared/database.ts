import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.121.0";
import type { Page } from "./contract/api.ts";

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

const publicKey = (): string => {
  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  return keys ? JSON.parse(keys).default : env("SUPABASE_ANON_KEY");
};

/** Has the same rights as a visitor to the site. */
export const connectAsVisitor = (): Database => createClient(env("SUPABASE_URL"), publicKey(), options);

/**
 * Changes a password as the person themselves. They stay signed in here and are signed out everywhere else.
 * Changing it with the secret key would sign them out here too.
 */
export const changeOwnPassword = async (token: string, password: string): Promise<void> => {
  const response = await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, {
    method: "PUT",
    headers: { apikey: publicKey(), Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (response.ok) return;
  const { error_code: code } = await response.json();
  if (code === "same_password") return;
  throw new Error(`The password couldn't be changed: ${code}`);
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

export const PAGE_SIZE = 10;

type Counted<Row> = PromiseLike<{ data: Row[] | null; count: number | null; error: unknown }>;

/** One page of a longer list. The query has to ask for an exact count. */
export const readPage = async <Row, Item>(
  query: { range: (from: number, to: number) => Counted<Row> },
  page: number,
  toItem: (row: Row) => Item,
): Promise<Page<Item>> => {
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  // Asking for a page past the end is an empty page, not a failure.
  if (error && (error as { code?: string }).code !== "PGRST103") throw error;
  return { items: (data ?? []).map(toItem), total: count ?? 0, page, pageSize: PAGE_SIZE };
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
