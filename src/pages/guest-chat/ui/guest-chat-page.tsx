import { useGuestChat } from "@/features/chat-messages";
import { useSiteState } from "@/shared/api";
import { GuestConsent } from "./guest-consent";
import { GuestTalk } from "./guest-talk";
import { GuestsPaused } from "./guests-paused";

export const GuestChatPage = () => {
  const { agreed, lines } = useGuestChat();
  const { guestsOn, protectedUntil } = useSiteState();
  if (!lines.length && (!guestsOn || protectedUntil)) return <GuestsPaused />;
  return agreed ? <GuestTalk /> : <GuestConsent />;
};
