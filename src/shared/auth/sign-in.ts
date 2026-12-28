import { authClient, callServer } from "@/shared/api";
import { AppError } from "@/shared/errors";

type Tokens = { accessToken: string; refreshToken: string };

export const startSession = async ({ accessToken, refreshToken }: Tokens): Promise<void> => {
  const { error } = await authClient.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) throw new AppError("unknown");
};

export const signIn = async (email: string, password: string, robotToken?: string): Promise<void> => {
  await startSession(await callServer("account", "signIn", { email, password, robotToken }));
};

/** Signs out on this device only. */
export const signOut = async (): Promise<void> => {
  await authClient.signOut({ scope: "local" });
};
