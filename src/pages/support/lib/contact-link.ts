import { telLink } from "@/shared/lib";

/** What an admin typed can be a website, an email or a phone number. Anything else stays plain text. */
export const contactLink = (contact: string): string | null => {
  const text = contact.trim();
  if (/^https:\/\/\S+$/i.test(text)) return text;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) && /[a-z]/i.test(text)) return `https://${text}`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return `mailto:${text}`;
  if (/^[+\d][\d\s()-]{2,}$/.test(text)) return telLink(text);
  return null;
};
