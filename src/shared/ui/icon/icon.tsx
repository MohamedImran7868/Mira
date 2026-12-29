import type { ReactNode } from "react";

/** Line drawings on a 24 by 24 grid. */
const SHAPES = {
  helpful: (
    <path d="M7 11v9H4v-9zM7 11l4-7c1.7 0 2.6 1.2 2.3 2.8L12.8 10H18c1.5 0 2.4 1.2 2 2.6l-1.7 5.8c-.3 1-1.1 1.6-2.1 1.6H7" />
  ),
  unhelpful: (
    <path d="M17 13V4h3v9zM17 13l-4 7c-1.7 0-2.6-1.2-2.3-2.8l.5-3.2H6c-1.5 0-2.4-1.2-2-2.6l1.7-5.8C6 4.6 6.8 4 7.8 4H17" />
  ),
  keep: <path d="M6 4h12v16l-6-4.5L6 20z" />,
  flag: <path d="M5 21V4M5 5c5-3 8 3 14 0v9c-6 3-9-3-14 0" />,
  exit: <path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8M10 12h11M17.5 8.5 21 12l-3.5 3.5" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  cross: <path d="m6 6 12 12M18 6 6 18" />,
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="3" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  talk: <path d="M4 5h16v11H10l-5 4v-4H4zM8.5 9.5h7M8.5 12.5h4" />,
  wind: <path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7" />,
  night: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  day: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </>
  ),
  friends: (
    <>
      <circle cx="8.5" cy="8" r="3.2" />
      <circle cx="16.5" cy="9.5" r="2.6" />
      <path d="M2.5 20c0-4 2.6-6.5 6-6.5s6 2.5 6 6.500M15.500 14.700c3.300-.6 6 1.600 6 5.300" />
    </>
  ),
  snow: (
    <path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3 11l4-1-1-4M21 13l-4 1 1 4M3 13l4 1-1 4M21 11l-4-1 1-4" />
  ),
  sparkle: (
    <path
      fill="currentColor"
      stroke="none"
      d="M10 3c.8 5 2.500 6.700 7.500 7.500C12.500 11.300 10.800 13 10 18c-.8-5-2.500-6.700-7.500-7.500C7.500 9.700 9.200 8 10 3zM18.500 14c.4 2.400 1.100 3.100 3.500 3.500-2.400.4-3.100 1.100-3.500 3.500-.4-2.400-1.100-3.100-3.500-3.500 2.400-.4 3.100-1.100 3.500-3.500z"
    />
  ),
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof SHAPES;

export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {SHAPES[name]}
  </svg>
);
