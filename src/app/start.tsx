import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect } from "react";
import { signOut, usePerson, useSession } from "@/shared/auth";
import { AppError } from "@/shared/errors";
import { readPreferences, showPreferences } from "@/shared/preferences";

/** A session that ended elsewhere, for example after a password change, ends here too. */
const onError = (error: unknown): void => {
  if (error instanceof AppError && error.code === "sign_in_needed") void signOut();
};

/** Trying again helps when the connection dropped. It doesn't when the server said no. */
const CAN_PASS: AppError["code"][] = ["offline", "timed_out", "unknown"];

const client = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (tries, error) => tries < 2 && error instanceof AppError && CAN_PASS.includes(error.code),
    },
  },
});

/** The choices saved with the account win on every device. A guest's choices stay in the browser. */
const FollowThePerson = ({ children }: { children: ReactNode }) => {
  const session = useSession();
  const { me } = usePerson();
  useEffect(() => showPreferences(readPreferences()), []);
  useEffect(() => {
    if (me) showPreferences(me.preferences);
  }, [me]);
  // What one person loaded must never show to the next one on the same device.
  useEffect(() => {
    if (session.state === "out") client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "site" });
  }, [session.state]);
  return children;
};

export const Providers = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>
    <FollowThePerson>{children}</FollowThePerson>
  </QueryClientProvider>
);
