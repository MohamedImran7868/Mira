import { spawn } from "node:child_process";

export default async () => {
  const server = spawn("bash", [`${import.meta.dirname}/start.sh`], {
    stdio: ["ignore", "pipe", "inherit"],
    detached: true,
  });
  await new Promise<void>((resolve, reject) => {
    server.stdout.on("data", (text: Buffer) => text.includes("ready") && resolve());
    server.on("exit", () => reject(new Error("The server functions didn't start. Is the local Supabase running?")));
  });
  return () => {
    if (server.pid) process.kill(-server.pid);
  };
};
