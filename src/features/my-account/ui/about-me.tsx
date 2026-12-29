import { type ReactNode, useState } from "react";
import { callServer, findEmpty, LIMITS, useForm } from "@/shared/api";
import { useMe, useRefreshMe } from "@/shared/auth";
import { AppError } from "@/shared/errors";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Failure, Group, PlainRow, Row, rowControl, SaveBar, Text, toast } from "@/shared/ui";
import styles from "./about-me.module.css";

const useTexts = defineTexts("about-me", {
  en: {
    title: "About you",
    helpUser: "Your email is fixed after sign-up.",
    helpAdmin: "Other admins see your name and contact.",
    name: "Name",
    email: "Email",
    contact: "Contact",
    contactHint: "Phone or email",
  },
  ms: {
    title: "Tentang anda",
    helpUser: "E-mel anda tidak boleh ditukar selepas mendaftar.",
    helpAdmin: "Pentadbir lain melihat nama dan maklumat hubungan anda.",
    name: "Nama",
    email: "E-mel",
    contact: "Hubungan",
    contactHint: "Telefon atau e-mel",
  },
});

const FORM = "about-me";

/** Puts the page's groups around the form, so the save bar can sit below all of them. */
export const AboutMe = ({ children }: { children: (about: ReactNode) => ReactNode }) => {
  const t = useTexts();
  const common = useCommonTexts();
  const me = useMe();
  const refresh = useRefreshMe();
  const isAdmin = me.role === "admin";
  const saved = { name: me.name, contact: me.contact };
  const [typed, setTyped] = useState(saved);
  const form = useForm(["name", "contact"], {
    check: (values) => findEmpty(values, ["name"]),
    send: async ({ name, contact }) => {
      await callServer("me", "save", { name, ...(isAdmin ? { contact } : {}) });
      await refresh();
      toast(common("saved"));
    },
  });
  const isChanged = typed.name !== saved.name || typed.contact !== saved.contact;
  const about = (
    <Group isStacked title={t("title")} help={t(isAdmin ? "helpAdmin" : "helpUser")}>
      <Row title={t("name")}>
        <input
          form={FORM}
          name="name"
          autoComplete="given-name"
          className={cn(styles.typed, rowControl)}
          maxLength={LIMITS.name}
          value={typed.name}
          aria-invalid={form.errors.name ? true : undefined}
          onChange={(event) => setTyped({ ...typed, name: event.target.value })}
        />
      </Row>
      {isAdmin && (
        <Row title={t("contact")}>
          <input
            form={FORM}
            name="contact"
            className={cn(styles.typed, rowControl)}
            placeholder={t("contactHint")}
            maxLength={LIMITS.contact}
            value={typed.contact}
            aria-invalid={form.errors.contact ? true : undefined}
            onChange={(event) => setTyped({ ...typed, contact: event.target.value })}
          />
        </Row>
      )}
      <PlainRow title={t("email")}>
        <Text as="span" look="muted">
          {me.email}
        </Text>
      </PlainRow>
    </Group>
  );
  const wrong = form.errors.name ?? form.errors.contact;
  return (
    <>
      {children(about)}
      <form id={FORM} className={styles.save} onSubmit={form.onSubmit} noValidate>
        <Failure error={wrong ? new AppError(wrong) : form.failure} />
        <SaveBar isShown={isChanged} isSaving={form.isSending} onUndo={() => setTyped(saved)} />
      </form>
    </>
  );
};
