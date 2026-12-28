import type { Invitation, TeamMember } from "@contract/api.ts";
import { Chart, ChartLogo, tip } from "@/features/console";
import { defineTexts } from "@/shared/i18n";
import styles from "./admin-team-page.module.css";

const useTexts = defineTexts("team-orbit", {
  en: {
    label: "The team around Mira. The list below has everyone.",
    super: "Super admin",
    admin: "Admin",
    active: "active today",
    waiting: "Waiting to accept",
  },
  ms: {
    label: "Pasukan di sekeliling Mira. Senarai di bawah memuatkan semua orang.",
    super: "Pentadbir utama",
    admin: "Pentadbir",
    active: "aktif hari ini",
    waiting: "Belum menerima",
  },
});

const INNER = 92;
const OUTER = 138;
/** More than this would overlap. The rest are in the list. */
const MOST = 9;

type Person = { key: string; name: string; about: string; ring: number; colour: string | null };

const shorten = (name: string): string => (name.length > 14 ? `${name.slice(0, 13)}…` : name);

/** Super admins on the inner ring, admins and invitations on the outer one. */
export const TeamOrbit = ({ members, invitations }: { members: TeamMember[]; invitations: Invitation[] }) => {
  const t = useTexts();
  const people: Person[] = [
    ...members.map((member) => ({
      key: member.id,
      name: member.name || member.email,
      about: [t(member.isSuperAdmin ? "super" : "admin"), member.activeToday && t("active")].filter(Boolean).join(", "),
      ring: member.isSuperAdmin ? INNER : OUTER,
      colour: member.isSuperAdmin ? "var(--scene-sprout)" : "var(--chart-user)",
    })),
    ...invitations
      .filter(({ status }) => status === "waiting")
      .map(({ id, email }) => ({ key: id, name: email, about: t("waiting"), ring: OUTER, colour: null })),
  ].slice(0, MOST);
  return (
    <Chart>
      <svg viewBox="-190 -172 380 356" role="group" aria-label={t("label")}>
        {[INNER, OUTER].map((ring, index) => (
          <circle key={ring} className={styles.ring} r={ring} style={{ animationDuration: `${60 + index * 40}s` }} />
        ))}
        <ChartLogo size={92} />
        {people.map(({ key, name, about, ring, colour }, index) => {
          const angle = ((index / people.length) * 360 - 150) * (Math.PI / 180);
          const x = ring * Math.cos(angle);
          const y = ring * Math.sin(angle);
          return (
            <g
              key={key}
              className={styles.person}
              style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${250 + index * 120}ms` }}
              role="img"
              aria-label={`${name}: ${about}`}
              {...tip(name, about)}
            >
              <circle
                className={colour ? styles.member : styles.invited}
                cx={x}
                cy={y}
                r="23"
                fill={colour ?? undefined}
                color={colour ?? undefined}
              />
              <text className={colour ? styles.letter : styles.invitedLetter} x={x} y={y + 7} textAnchor="middle">
                {name.charAt(0).toUpperCase()}
              </text>
              <text className={styles.name} x={x} y={y + 42} textAnchor="middle">
                {shorten(name)}
              </text>
            </g>
          );
        })}
      </svg>
    </Chart>
  );
};
