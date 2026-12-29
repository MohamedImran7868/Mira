import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ActionName, FunctionName, InputOf, OutputOf, SiteState } from "@contract/api.ts";
import { BUILT_IN_HELPLINES } from "@contract/helplines.ts";
import type { AppError } from "@/shared/errors";
import { callServer } from "./call-server";

/** Reads something from the server and keeps it for a while. */
export const serverQuery = <F extends FunctionName, A extends ActionName<F>>(
  name: F,
  action: A,
  input: InputOf<F, A>,
) =>
  queryOptions<OutputOf<F, A>, AppError>({
    queryKey: [name, action, input],
    queryFn: () => callServer(name, action, input),
  });

export const useServer = <F extends FunctionName, A extends ActionName<F>>(name: F, action: A, input: InputOf<F, A>) =>
  useQuery(serverQuery(name, action, input));

type ChangeOptions<Output, Input> = {
  /** What to read again afterwards: a function, or one action of it. */
  refresh?: [FunctionName, string?][];
  onDone?: (output: Output, input: Input) => void;
};

/** Changes something on the server, then reads what it touched again. */
export const useChange = <F extends FunctionName, A extends ActionName<F>>(
  name: F,
  action: A,
  { refresh = [], onDone }: ChangeOptions<OutputOf<F, A>, InputOf<F, A>> = {},
) => {
  const client = useQueryClient();
  return useMutation<OutputOf<F, A>, AppError, InputOf<F, A>>({
    mutationFn: (input) => callServer(name, action, input),
    onSuccess: async (output, input) => {
      onDone?.(output, input);
      await Promise.all(refresh.map((queryKey) => client.invalidateQueries({ queryKey })));
    },
  });
};

/** What the site shows before the server answers, and when it can't. Help is always there. */
const FALLBACK: SiteState = {
  guestsOn: true,
  guestDaily: 10,
  userDaily: 40,
  paused: false,
  protectedUntil: null,
  notice: { en: "", ms: "" },
  festivals: [],
  festiveOn: true,
  helplines: BUILT_IN_HELPLINES,
  starters: [],
};

export const useSiteState = (): SiteState => {
  const { data } = useQuery({ ...serverQuery("site", "state", {}), staleTime: 5 * 60_000 });
  return data ?? FALLBACK;
};
