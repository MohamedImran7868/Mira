import styles from "./pip.module.css";

/** Pip's own colours stay the same by day and by night. */
export const PipDrawing = () => (
  <svg viewBox="0 0 68 72" aria-hidden="true" className={styles.drawing}>
    <ellipse data-part="shadow" cx="34" cy="69" rx="19" ry="2.6" fill="#0b203a" opacity=".18" />
    <g data-part="back">
      <g data-part="book" opacity="0">
        <path data-part="cover" fill="#2F5486" stroke="#2F5486" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M0-5.500V6.500" stroke="#7FA3D6" strokeWidth="1.4" strokeLinecap="round" />
        <path data-part="pages" fill="#FFFDF6" stroke="#C9D6DD" strokeWidth=".6" />
        <path data-part="turning" fill="#FFFDF6" stroke="#C9D6DD" strokeWidth=".7" strokeLinejoin="round" />
      </g>
    </g>
    <ellipse data-part="footLeft" cx="26" cy="66.5" rx="6" ry="3.6" fill="#4E8F7A" />
    <ellipse data-part="footRight" cx="42" cy="66.5" rx="6" ry="3.6" fill="#4E8F7A" />
    <g data-part="all">
      <path d="M34 24c15 0 21 12 21 23 0 13-8 20-21 20s-21-7-21-20c0-11 6-23 21-23z" fill="#8CC3AE" />
      <ellipse data-part="belly" cx="34" cy="53" rx="13.5" ry="11.5" fill="#DDF3E4" />
      <g data-part="hair">
        <g fill="#3E689E">
          <circle cx="23" cy="23" r="8" />
          <circle cx="45" cy="23" r="8" />
          <circle cx="29" cy="17" r="8.5" />
          <circle cx="39" cy="17" r="8.5" />
          <circle cx="34" cy="24" r="9" />
        </g>
        <path
          fill="none"
          stroke="#DDF3E4"
          strokeWidth="2"
          strokeLinecap="round"
          d="M34 11v14M27 15c0 4-3 4-5 4M41 15c0 4 3 4 5 4M27.500 23c-2 0-3 1.500-2.500 3M40.500 23c2 0 3 1.500 2.500 3"
        />
        <g data-part="leaf">
          <path d="M34 10C33 3 38-1 46 0c0 7-5 11-12 10z" fill="#5E9F88" />
        </g>
      </g>
      <g data-part="face">
        <g data-part="eyes" fill="#17263B">
          <circle cx="26" cy="42" r="4.6" />
          <circle cx="42" cy="42" r="4.6" />
          <g data-part="look" fill="#fff">
            <circle cx="27" cy="40.6" r="1.6" />
            <circle cx="43" cy="40.6" r="1.6" />
          </g>
        </g>
        <path
          data-part="shut"
          opacity="0"
          d="M22 42q4 3.500 8 0M38 42q4 3.500 8 0"
          fill="none"
          stroke="#17263B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g fill="#F2A98F" opacity=".75">
          <ellipse cx="20.5" cy="48.5" rx="3.2" ry="2" />
          <ellipse cx="47.5" cy="48.5" rx="3.2" ry="2" />
        </g>
        <path data-part="mouth" stroke="#17263B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
    <g data-part="front" fill="none" stroke="#6FB29A" strokeWidth="5.5" strokeLinecap="round">
      <path data-part="armLeft" />
      <path data-part="armRight" />
    </g>
    {[0, 1].map((index) => (
      <g key={index} data-part="snore" opacity="0" className={styles.snore}>
        <text>z</text>
      </g>
    ))}
  </svg>
);
