import { useEffect, useRef, useState } from "react";
import { ENV } from "@/shared/config";
import { useLanguage } from "@/shared/i18n";
import { useTheme } from "@/shared/theme";

type Turnstile = {
  render: (place: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let loading: Promise<Turnstile> | null = null;
const load = (): Promise<Turnstile> =>
  (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    script.onerror = () => {
      loading = null;
      reject(new Error("The robot check didn't load"));
    };
    document.head.append(script);
  }));

const Check = ({ siteKey }: { siteKey: string }) => {
  const place = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState("");
  const language = useLanguage();
  const theme = useTheme();
  useEffect(() => {
    let remove: (() => void) | undefined;
    let isGone = false;
    load()
      .then((turnstile) => {
        if (isGone || !place.current) return;
        const id = turnstile.render(place.current, {
          sitekey: siteKey,
          language,
          theme,
          appearance: "interaction-only",
          callback: setToken,
          "expired-callback": () => setToken(""),
        });
        remove = () => turnstile.remove(id);
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      isGone = true;
      remove?.();
    };
  }, [siteKey, language, theme]);
  return (
    <>
      <div ref={place} />
      <input type="hidden" name="robotToken" value={token} />
    </>
  );
};

/** Cloudflare's free check that a person is there. A token works once, so give it a new key after each try. */
export const RobotCheck = () => (ENV.robotCheckKey ? <Check siteKey={ENV.robotCheckKey} /> : null);
