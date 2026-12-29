import { cn } from "@/shared/lib";
import styles from "./form-scene.module.css";

/** A small flower. Every scene stands on the ground at y=296 of a 300 by 320 drawing. */
export const Flower = ({ x, isPink }: { x: number; isPink?: boolean }) => (
  <g transform={`translate(${x} 296)`}>
    <path className={styles.stem} d="M0 0V-15M0-5q-6-1-8-6M0-7q6-1 8-6" />
    <circle cy="-19" r="5.5" fill={isPink ? "#F09AAE" : "#F2C66D"} />
    <circle cy="-19" r="2" fill="#FFF3D6" />
  </g>
);

const WINDOWS = [
  { x: 92, y: 218 },
  { x: 206, y: 218 },
];

/** A cottage: the window lights up with the first answer, the door opens with the last. */
export const Cottage = () => (
  <>
    <path className={styles.lane} d="M150 296C150 306 96 306 84 326H196C186 308 178 306 178 296z" />
    <g className={styles.smoke}>
      <circle cx="214" cy="92" r="7" />
      <circle cx="214" cy="92" r="9" />
      <circle cx="214" cy="92" r="11" />
    </g>
    <path fill="var(--set-roof-dark)" d="M202 104h24v50h-24z" />
    <path fill="var(--set-wall)" d="M74 178h176v118H74z" />
    <path fill="var(--set-roof)" d="M56 186 150 100q12-10 24 0l94 86q6 8-6 8H62q-12 0-6-8z" />
    <path fill="#0000001c" d="M74 194h176v9H74z" />
    <path className={styles.inside} d="M140 296v-54a24 24 0 0 1 48 0v54z" />
    <clipPath id="doorway">
      <path d="M143 294v-52a21 21 0 0 1 42 0v52z" />
    </clipPath>
    <g clipPath="url(#doorway)">
      <g className={styles.door}>
        <path fill="var(--set-roof-dark)" d="M140 296v-54a24 24 0 0 1 48 0v54z" />
        <path fill="none" stroke="#0000002b" strokeWidth="2" d="M156 221v75M172 221v75" />
        <circle cx="180" cy="262" r="3.2" fill="#F2C66D" />
      </g>
    </g>
    <path fill="none" stroke="var(--set-trim)" strokeWidth="5" d="M140 296v-54a24 24 0 0 1 48 0v54" />
    {WINDOWS.map(({ x, y }) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <rect className={styles.pane} width="32" height="36" rx="5" />
        <g fill="none" stroke="var(--set-trim)" strokeWidth="4">
          <rect width="32" height="36" rx="5" />
          <path d="M16 0v36M0 18h32" />
        </g>
        <path fill="var(--set-roof-dark)" d="M-4 38h40v8H-4z" />
      </g>
    ))}
    <circle className={styles.pane} cx="162" cy="150" r="13" />
    <circle cx="162" cy="150" r="13" fill="none" stroke="var(--set-trim)" strokeWidth="4" />
    <Flower x={58} isPink />
    <Flower x={268} />
    <Flower x={284} isPink />
  </>
);

const CROWN = [
  { x: 150, y: 118, r: 46, leaf: 2, from: 0 },
  { x: 108, y: 140, r: 34, leaf: 1, from: 0 },
  { x: 194, y: 138, r: 36, leaf: 3, from: 0 },
  { x: 84, y: 112, r: 30, leaf: 2, from: 1 },
  { x: 214, y: 104, r: 32, leaf: 1, from: 1 },
  { x: 122, y: 82, r: 38, leaf: 3, from: 2 },
  { x: 180, y: 78, r: 36, leaf: 1, from: 2 },
  { x: 150, y: 52, r: 32, leaf: 2, from: 3 },
];
const BLOSSOMS = [
  [100, 118],
  [150, 84],
  [196, 112],
  [130, 142],
  [176, 48],
  [212, 92],
];
const GROWS = ["", styles.growsFirst, styles.growsSecond, styles.growsThird];

/** A young tree that grows with each answer and ends up in bloom. */
export const YoungTree = () => (
  <>
    <path
      className={styles.picket}
      d="M12 296v-34l7-8 7 8v34M46 296v-34l7-8 7 8v34M246 296v-34l7-8 7 8v34M280 296v-34l7-8 7 8v34M0 272h68M0 286h68M236 272h64M236 286h64"
    />
    <g className={styles.young}>
      <path
        fill="var(--set-bark)"
        d="M140 298q6-40 3-88-1-22-16-40l7-5q13 14 17 30 6-30 22-44l7 5q-15 24-16 52-2 52 6 90z"
      />
      {CROWN.map(({ x, y, r, leaf, from }) => (
        <circle
          key={`${x}-${y}`}
          className={cn(GROWS[from])}
          style={{ transformOrigin: `${x}px ${y + r * 0.7}px` }}
          cx={x}
          cy={y}
          r={r}
          fill={`var(--set-leaf-${leaf})`}
        />
      ))}
      <g className={styles.growsThird} style={{ transformOrigin: "150px 120px" }}>
        {BLOSSOMS.map(([x, y]) => (
          <g key={x}>
            <circle cx={x} cy={y} r="5.5" fill="#F7B7C4" />
            <circle cx={x} cy={y} r="2" fill="#FFF3D6" />
          </g>
        ))}
      </g>
    </g>
    <path fill="var(--set-soil)" d="M96 298q56-22 116 0z" />
    <path fill="var(--set-tin)" d="M222 262h38v32a4 4 0 0 1-4 4h-30a4 4 0 0 1-4-4z" />
    <path
      fill="none"
      stroke="var(--set-tin)"
      strokeWidth="5"
      strokeLinecap="round"
      d="M224 284 204 266M258 266q18-2 16 12-2 10-14 10"
    />
    <path fill="var(--set-tin-dark)" d="M196 260l14 0-4 12zM222 262h38v6h-38z" />
    <Flower x={78} />
  </>
);

/** A letterbox: the flag goes up with the email, and the letter flies off when it is sent. */
export const Letterbox = () => (
  <>
    <path fill="var(--set-bark)" d="M158 200h16v98h-16z" />
    <path fill="var(--set-roof-dark)" d="M94 158a34 34 0 0 1 34-34h82a34 34 0 0 1 34 34v52H94z" />
    <path fill="var(--set-roof)" d="M94 158a34 34 0 0 1 68 0v52H94z" />
    <path fill="#0000002b" d="M110 160h36v7h-36z" />
    <g className={styles.letter}>
      <path fill="#FFFDF6" d="M104 134h48v34h-48z" />
      <path
        fill="none"
        stroke="#B9C6D6"
        strokeWidth="2.5"
        strokeLinejoin="round"
        d="M104 134l24 19 24-19M104 134h48v34h-48z"
      />
    </g>
    <path fill="var(--set-roof)" d="M94 168h68v42H94z" />
    <circle cx="128" cy="186" r="6" fill="#F2C66D" />
    <path fill="#F2C66D" d="M125 188h6l2 12h-10z" />
    <g className={styles.flag}>
      <path fill="var(--set-trim)" d="M214 156h6v-46h-6z" />
      <path fill="#E0654F" d="M214 110h30v20h-30z" />
    </g>
    <circle cx="217" cy="158" r="5" fill="var(--set-trim)" />
    <path className={styles.trail} d="M150 120C170 60 220 70 290 20" />
    <Flower x={134} isPink />
    <Flower x={196} />
    <Flower x={212} isPink />
  </>
);

const WORDS = [
  { x: 104, lines: [40, 24], fill: "#fff" },
  { x: 150, lines: [28, 38], fill: "var(--set-leaf-1)" },
  { x: 122, lines: [36, 18], fill: "#fff" },
];

/** A bench and a lamp. The words drift up and are gone, like a guest chat. */
export const Bench = () => (
  <>
    <path fill="var(--set-trim)" d="M243 296V132h7v164zM232 296h29v-7h-29zM226 126h41l-7-14h-27z" />
    <circle className={styles.halo} cx="246" cy="148" r="52" />
    <path fill="var(--set-lit)" d="M231 126h31l-5 32h-21z" />
    <path
      fill="var(--set-bark)"
      d="M72 226h136v9H72zM72 241h136v9H72zM66 262h148v10H66zM80 226h8v70h-8zM192 226h8v70h-8z"
    />
    {WORDS.map(({ x, lines: [first, second], fill }, index) => (
      <g key={x} className={styles.word} style={{ animationDelay: `${-index * 3}s` }}>
        <path
          fill={fill}
          d={`M${x} 186h52a11 11 0 0 1 11 11v14a11 11 0 0 1-11 11h-34l-11 10v-10h-7a11 11 0 0 1-11-11v-14a11 11 0 0 1 11-11z`}
        />
        <path
          stroke="#17263B55"
          strokeWidth="4"
          strokeLinecap="round"
          d={`M${x + 3} 199h${first}M${x + 3} 209h${second}`}
        />
      </g>
    ))}
    <Flower x={52} />
    <Flower x={226} isPink />
  </>
);

/** A phone with a lock. A light comes on for each number, and the lock closes when all six are there. */
export const Phone = ({ typed }: { typed: number }) => (
  <>
    <path className={styles.waves} d="M88 108a58 58 0 0 0 0 78M66 90a86 86 0 0 0 0 114" />
    <g transform="rotate(4 178 296)">
      <rect x="112" y="44" width="132" height="254" rx="24" fill="var(--set-roof-dark)" />
      <rect x="121" y="53" width="114" height="236" rx="16" fill="var(--set-wall)" />
      <rect x="160" y="60" width="36" height="7" rx="3.5" fill="var(--set-roof-dark)" />
      <g className={styles.shield}>
        <path
          fill="var(--set-leaf-2)"
          d="M178 92c16 13 32 16 44 16 2 52-14 82-44 98-30-16-46-46-44-98 12 0 28-3 44-16z"
        />
        <path fill="var(--set-leaf-1)" d="M178 92c16 13 32 16 44 16 2 52-14 82-44 98z" opacity="0.45" />
        <path
          className={styles.shackle}
          fill="none"
          stroke="var(--set-trim)"
          strokeWidth="7"
          d="M165 150v-11a13 13 0 0 1 26 0v11"
        />
        <rect x="156" y="148" width="44" height="34" rx="8" fill="var(--set-trim)" />
        <path fill="var(--set-roof-dark)" d="M178 157a5 5 0 0 1 3 9v7h-6v-7a5 5 0 0 1 3-9z" />
      </g>
      {Array.from({ length: 6 }, (_, index) => (
        <rect
          key={index}
          className={cn(styles.digit, index < typed && styles.isTyped)}
          x={132 + index * 15.6}
          y="230"
          width="12"
          height="18"
          rx="4"
        />
      ))}
      <rect x="150" y="264" width="56" height="8" rx="4" fill="var(--set-tin)" opacity="0.6" />
    </g>
    <Flower x={96} isPink />
    <Flower x={264} />
    <Flower x={280} isPink />
  </>
);
