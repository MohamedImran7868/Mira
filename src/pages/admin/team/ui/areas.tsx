import type { Area } from "@contract/api.ts";
import { defineTexts } from "@/shared/i18n";
import { Row, Rows, Switch } from "@/shared/ui";

const AREAS: Area[] = ["users", "feedback", "resources", "health"];

const useTexts = defineTexts("areas", {
  en: {
    users: "Users",
    users_what: "See the list and delete accounts",
    feedback: "Feedback",
    feedback_what: "Read, reply and see reported replies",
    resources: "Resources",
    resources_what: "Resources, helplines and chat starters",
    health: "Health",
    health_what: "See if everything is working",
    everything: "Everything",
    nothing: "Only the dashboard",
  },
  ms: {
    users: "Pengguna",
    users_what: "Lihat senarai dan padam akaun",
    feedback: "Maklum balas",
    feedback_what: "Baca, balas dan lihat jawapan yang dilaporkan",
    resources: "Sumber",
    resources_what: "Bahan, talian bantuan dan pembuka bicara",
    health: "Kesihatan sistem",
    health_what: "Lihat sama ada semuanya berfungsi",
    everything: "Semuanya",
    nothing: "Papan pemuka sahaja",
  },
});

/** Says in a few words what someone can open. */
export const useAreaSummary = (): ((areas: Area[], isSuperAdmin?: boolean) => string) => {
  const t = useTexts();
  return (areas, isSuperAdmin) => {
    if (isSuperAdmin) return t("everything");
    const names = AREAS.filter((area) => areas.includes(area)).map((area) => t(area));
    return names.join(", ") || t("nothing");
  };
};

type Props = { areas: Area[]; isBusy?: boolean; onChange: (areas: Area[]) => void };

export const AreaSwitches = ({ areas, isBusy, onChange }: Props) => {
  const t = useTexts();
  return (
    <Rows>
      {AREAS.map((area) => (
        <Row key={area} title={t(area)} note={t(`${area}_what`)}>
          <Switch
            checked={areas.includes(area)}
            disabled={isBusy}
            onChange={(event) =>
              onChange(event.target.checked ? [...areas, area] : areas.filter((other) => other !== area))
            }
          />
        </Row>
      ))}
    </Rows>
  );
};
