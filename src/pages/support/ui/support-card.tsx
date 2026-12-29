import { useState } from "react";
import type { SupportCard } from "@contract/api.ts";
import { callServer, LIMITS, useForm, useServer } from "@/shared/api";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { telLink } from "@/shared/lib";
import {
  Button,
  ButtonAnchor,
  ButtonLink,
  Dialog,
  Failure,
  FieldPair,
  Fields,
  Line,
  Loaded,
  TextArea,
  TextField,
  toast,
} from "@/shared/ui";
import styles from "./support-page.module.css";

const useTexts = defineTexts("support-card", {
  en: {
    title: "My support card",
    about: "Made by you, for a hard day. Only you can see it.",
    guest:
      "Your own list for a hard day: what helps, who to call, and a note from you. Saving one needs a free account.",
    empty: "Your own list for a hard day: what helps, who to call, and a note from you.",
    make: "Make my card",
    helps: "What helps me",
    avoid: "What to avoid",
    lines: "One on each line, up to {{count}}",
    who: "Who I can call",
    phone: "Their number",
    note: "A note from me",
  },
  ms: {
    title: "Kad sokongan saya",
    about: "Dibuat oleh anda untuk hari yang sukar. Hanya anda boleh melihatnya.",
    guest:
      "Senarai anda sendiri untuk hari yang sukar: apa yang membantu, siapa untuk dihubungi, dan nota daripada anda. Menyimpannya memerlukan akaun percuma.",
    empty:
      "Senarai anda sendiri untuk hari yang sukar: apa yang membantu, siapa untuk dihubungi, dan nota daripada anda.",
    make: "Buat kad saya",
    helps: "Yang membantu saya",
    avoid: "Yang perlu dielakkan",
    lines: "Satu pada setiap baris, hingga {{count}}",
    who: "Siapa boleh saya hubungi",
    phone: "Nombor mereka",
    note: "Nota daripada saya",
  },
});

const FIELDS = ["helps", "avoid", "who", "phone", "note"] as const;

const toLines = (text: string): string[] =>
  text
    .split("\n")
    .map((line) => line.trim().slice(0, LIMITS.cardLine))
    .filter(Boolean)
    .slice(0, LIMITS.cardLines);

const EditCard = ({ card, onClose, onSaved }: { card: SupportCard; onClose: () => void; onSaved: () => void }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const form = useForm(FIELDS, {
    send: async ({ helps, avoid, who, phone, note }) => {
      await callServer("keepsakes", "saveCard", { helps: toLines(helps), avoid: toLines(avoid), who, phone, note });
      onSaved();
      onClose();
      toast(common("saved"));
    },
  });
  const linesHint = t("lines", { count: LIMITS.cardLines });
  return (
    <Dialog title={t("title")} onClose={onClose}>
      <form onSubmit={form.onSubmit} noValidate>
        <Fields>
          <TextArea label={t("helps")} hint={linesHint} name="helps" defaultValue={card.helps.join("\n")} />
          <TextArea label={t("avoid")} hint={linesHint} name="avoid" defaultValue={card.avoid.join("\n")} />
          <FieldPair>
            <TextField
              label={t("who")}
              name="who"
              autoComplete="off"
              maxLength={LIMITS.name}
              defaultValue={card.who}
              error={form.errors.who}
            />
            <TextField
              label={t("phone")}
              name="phone"
              type="tel"
              autoComplete="off"
              maxLength={LIMITS.phone}
              defaultValue={card.phone}
              error={form.errors.phone}
            />
          </FieldPair>
          <TextArea
            label={t("note")}
            name="note"
            maxLength={LIMITS.cardNote}
            defaultValue={card.note}
            error={form.errors.note}
          />
          <Failure error={form.failure} />
          <div>
            <Button type="submit" isBusy={form.isSending}>
              {common("save")}
            </Button>
          </div>
        </Fields>
      </form>
    </Dialog>
  );
};

const List = ({ title, items }: { title: string; items: string[] }) =>
  items.length > 0 && (
    <div>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );

const MyCard = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const query = useServer("keepsakes", "card", {});
  const [isEditing, setIsEditing] = useState(false);
  return (
    <Loaded query={query}>
      {(card) => {
        const isEmpty = !(card.helps.length || card.avoid.length || card.who || card.note);
        return (
          <>
            <Line isSpread>
              <div>
                <h2>{t("title")}</h2>
                <p>{t(isEmpty ? "empty" : "about")}</p>
              </div>
              <Button variant={isEmpty ? "main" : "quiet"} onClick={() => setIsEditing(true)}>
                {isEmpty ? t("make") : common("edit")}
              </Button>
            </Line>
            {!isEmpty && (
              <div className={styles.parts}>
                <List title={t("helps")} items={card.helps} />
                <List title={t("avoid")} items={card.avoid} />
                {card.who && (
                  <div>
                    <h3>{t("who")}</h3>
                    <p>{card.who}</p>
                    {card.phone && (
                      <ButtonAnchor variant="quiet" href={telLink(card.phone)}>
                        {common("call")}
                      </ButtonAnchor>
                    )}
                  </div>
                )}
                {card.note && (
                  <div>
                    <h3>{t("note")}</h3>
                    <p>{card.note}</p>
                  </div>
                )}
              </div>
            )}
            {isEditing && (
              <EditCard card={card} onClose={() => setIsEditing(false)} onSaved={() => void query.refetch()} />
            )}
          </>
        );
      }}
    </Loaded>
  );
};

export const SupportCardPart = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { me } = usePerson();
  if (me?.role === "admin" || me?.needsConsent) return null;
  return (
    <section className={styles.card}>
      {me ? (
        <MyCard />
      ) : (
        <Line isSpread>
          <div>
            <h2>{t("title")}</h2>
            <p>{t("guest")}</p>
          </div>
          <ButtonLink viewTransition to={PATHS.register}>
            {common("createAccount")}
          </ButtonLink>
        </Line>
      )}
    </section>
  );
};
