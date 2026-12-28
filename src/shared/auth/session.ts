import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authClient, type Me, serverQuery } from "@/shared/api";
import type { AppError } from "@/shared/errors";
import { createStore } from "@/shared/lib";

type Session = { state: "checking" } | { state: "out" } | { state: "in"; userId: string };

const session = createStore<Session>({ state: "checking" });

const remember = (userId: string | undefined): void => {
  const known = session.get();
  if (!userId) session.set({ state: "out" });
  else if (known.state !== "in" || known.userId !== userId) session.set({ state: "in", userId });
};

authClient.onAuthStateChange((_event, current) => remember(current?.user.id));

export const useSession = session.use;
export const isSignedIn = (): boolean => session.get().state === "in";

type Person =
  | { state: "checking"; me: null }
  | { state: "guest"; me: null }
  | { state: "failed"; me: null; error: AppError; retry: () => void }
  | { state: "ready"; me: Me };

const meQuery = serverQuery("me", "get", {});

/** Who is using the site right now. */
export const usePerson = (): Person => {
  const current = useSession();
  const { data, error, refetch } = useQuery({
    ...meQuery,
    enabled: current.state === "in",
    staleTime: 60_000,
  });
  if (current.state === "out") return { state: "guest", me: null };
  if (current.state === "checking") return { state: "checking", me: null };
  if (data?.id === current.userId) return { state: "ready", me: data };
  if (error) return { state: "failed", me: null, error, retry: () => void refetch() };
  return { state: "checking", me: null };
};

/** For pages that only open once someone is signed in. */
export const useMe = (): Me => {
  const { me } = usePerson();
  if (!me) throw new Error("This part needs a signed-in person");
  return me;
};

export const useRefreshMe = (): (() => Promise<void>) => {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: meQuery.queryKey });
};
