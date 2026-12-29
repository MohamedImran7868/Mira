import type { Reminder } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { useMe, useRefreshMe } from "@/shared/auth";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { addDays, formatDay } from "@/shared/lib";
import { Chip, ChipGroup, Failure, FreeRow, Group, Line, Row, rowControl, Select, Switch } from "@/shared/ui";

const useTexts = defineTexts("reminder", {
  en: {
    title: "Reminders",
    help: "A gentle nudge at a time you choose.",
    send: "Send me a reminder",
    note: "By email. It never mentions your chats or how you feel.",
    notYet: "Mira can't send email yet, so reminders start once it can.",
    at: "At",
    what: "To do what",
    mood: "to note my mood",
    journal: "to write in my journal",
    breathe: "to take a slow breath",
    days: "Days",
  },
  ms: {
    title: "Peringatan",
    help: "Ingatan lembut pada masa pilihan anda.",
    send: "Hantar peringatan kepada saya",
    note: "Melalui e-mel. Ia tidak pernah menyebut sembang atau perasaan anda.",
    notYet: "Mira belum boleh menghantar e-mel, jadi peringatan bermula apabila ia boleh.",
    at: "Pada",
    what: "Untuk apa",
    mood: "untuk mencatat perasaan",
    journal: "untuk menulis jurnal",
    breathe: "untuk menarik nafas perlahan",
    days: "Hari",
  },
});

const MONDAY = "2026-01-05";
const WEEK = [1, 2, 3, 4, 5, 6, 7];

export const ReminderGroup = () => {
  const t = useTexts();
  const language = useLanguage();
  const { reminder: saved, emailWorks } = useMe();
  const refresh = useRefreshMe();
  const save = useChange("me", "saveReminder", { onDone: () => void refresh() });
  // What was just chosen shows at once. When saving fails, the saved one comes back.
  const reminder = save.isError ? saved : (save.variables ?? saved);
  const change = (next: Partial<Reminder>) => save.mutate({ ...reminder, ...next });
  const toggleDay = (day: number) =>
    change({
      days: reminder.days.includes(day) ? reminder.days.filter((each) => each !== day) : [...reminder.days, day],
    });
  return (
    <Group isStacked title={t("title")} help={t("help")}>
      <Row title={t("send")} note={t(emailWorks ? "note" : "notYet")}>
        <Switch checked={reminder.isOn} onChange={(event) => change({ isOn: event.target.checked })} />
      </Row>
      {reminder.isOn && (
        <FreeRow>
          <Line>
            <input
              type="time"
              className={rowControl}
              aria-label={t("at")}
              defaultValue={reminder.at}
              onBlur={(event) => {
                if (event.target.value && event.target.value !== reminder.at) change({ at: event.target.value });
              }}
            />
            <Select
              className={rowControl}
              aria-label={t("what")}
              value={reminder.purpose}
              options={(["mood", "journal", "breathe"] as const).map((value) => ({ value, label: t(value) }))}
              onChoose={(purpose) => change({ purpose })}
            />
            <ChipGroup label={t("days")}>
              {WEEK.map((day) => (
                <Chip key={day} isOn={reminder.days.includes(day)} onClick={() => toggleDay(day)}>
                  {formatDay(addDays(MONDAY, day - 1), language, { weekday: "short" })}
                </Chip>
              ))}
            </ChipGroup>
          </Line>
        </FreeRow>
      )}
      <Failure error={save.error} />
    </Group>
  );
};
