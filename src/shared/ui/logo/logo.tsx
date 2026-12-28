/** The drawing itself, on a 64 by 64 grid, for pictures that build on it. Its colours can be set from outside. */
export const LogoShape = () => (
  <>
    <g fill="var(--logo-crown, var(--scene-crown))">
      <path d="M27 63c2.500-5 2.500-10 2-17h6c-.5 7-.5 12 2 17-3.500-1-6.500-1-10 0z" />
      <path
        fill="var(--logo-sprout, var(--scene-sprout))"
        d="M35.500 60.500c1-5.500 6-8.500 13.500-7.500-1.500 6-7 8.500-13.500 7.500z"
      />
      <circle cx="25" cy="12.5" r="8.5" />
      <circle cx="39" cy="12.5" r="8.5" />
      <circle cx="15.5" cy="18" r="8.5" />
      <circle cx="48.5" cy="18" r="8.5" />
      <circle cx="10.5" cy="28" r="8" />
      <circle cx="53.5" cy="28" r="8" />
      <circle cx="13.5" cy="38" r="8" />
      <circle cx="50.5" cy="38" r="8" />
      <circle cx="23" cy="42.5" r="8" />
      <circle cx="41" cy="42.5" r="8" />
      <circle cx="22" cy="28" r="15" />
      <circle cx="42" cy="28" r="15" />
      <path d="M24 8h16v40H24z" />
    </g>
    <g
      fill="none"
      stroke="var(--logo-fold, var(--scene-fold))"
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M32 8v38" />
      <g>
        <path d="M26 11c-1 5-4 6.500-8.500 6" />
        <path d="M7.500 27c4-3.500 9-3 11 .5 1.500 3-1 6-4 5" />
        <path d="M26.500 21.500c-3.500.5-4 4-1.500 6 3 2.500 2.500 6.500-1 7.500-4 1-5 4-3.500 7" />
      </g>
      <g transform="matrix(-1 0 0 1 64 0)">
        <path d="M26 11c-1 5-4 6.500-8.500 6" />
        <path d="M7.500 27c4-3.500 9-3 11 .5 1.500 3-1 6-4 5" />
        <path d="M26.500 21.500c-3.500.5-4 4-1.500 6 3 2.500 2.500 6.500-1 7.500-4 1-5 4-3.500 7" />
      </g>
    </g>
  </>
);

export const Logo = ({ size = 42 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <LogoShape />
  </svg>
);
