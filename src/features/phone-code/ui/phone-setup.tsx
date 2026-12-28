import qrcode from "qrcode-generator";
import { useEffect, useRef, useState } from "react";
import { callServer, useForm } from "@/shared/api";
import { enterPhoneCode, type PhoneSetup as Setup, startPhoneSetup } from "@/shared/auth";
import { type AppError, toAppError } from "@/shared/errors";
import { defineTexts } from "@/shared/i18n";
import { saveFile } from "@/shared/lib";
import { Button, Failure, Fields, Line, Loading, Text } from "@/shared/ui";
import { checkCode, CodeField } from "./code-field";
import styles from "./phone-setup.module.css";

const useTexts = defineTexts("phone-setup", {
  en: {
    getApp: "Get a free code app, such as Google Authenticator or 2FAS.",
    scan: "Scan this picture with it. On this phone already? Copy the key into the app instead.",
    picture: "Picture to scan with your code app",
    type: "Type the 6 numbers the app shows.",
    turnOn: "Turn on",
    keepCodes: "Keep these backup codes",
    why: "Each one gets you in once if you lose your phone. They aren't shown again.",
    download: "Save as a file",
    kept: "I've kept them",
    file: "Mira backup codes. Each works once.",
  },
  ms: {
    getApp: "Dapatkan aplikasi kod percuma, seperti Google Authenticator atau 2FAS.",
    scan: "Imbas gambar ini. Sedang guna telefon itu? Salin kunci ini ke dalam aplikasi.",
    picture: "Gambar untuk diimbas dengan aplikasi kod",
    type: "Taip 6 nombor yang ditunjukkan.",
    turnOn: "Hidupkan",
    keepCodes: "Simpan kod sandaran ini",
    why: "Setiap satu boleh digunakan sekali jika telefon anda hilang. Ia tidak ditunjukkan lagi.",
    download: "Simpan sebagai fail",
    kept: "Saya sudah simpan",
    file: "Kod sandaran Mira. Setiap satu berfungsi sekali.",
  },
});

const toPath = (link: string): { path: string; size: number } => {
  const code = qrcode(0, "M");
  code.addData(link);
  code.make();
  const size = code.getModuleCount();
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  }
  return { path, size };
};

const Picture = ({ link, name }: { link: string; name: string }) => {
  const { path, size } = toPath(link);
  return (
    <svg className={styles.picture} viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={name}>
      <path d={path} />
    </svg>
  );
};

/** The codes and a way to keep them. They are shown only once. */
export const BackupCodes = ({ codes, onDone }: { codes: string[]; onDone: () => void }) => {
  const t = useTexts();
  return (
    <Fields>
      <h2>{t("keepCodes")}</h2>
      <Text>{t("why")}</Text>
      <ul className={styles.codes}>
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <Line>
        <Button onClick={onDone}>{t("kept")}</Button>
        <Button
          variant="quiet"
          onClick={() => saveFile("mira-backup-codes.txt", [t("file"), "", ...codes].join("\r\n"), "text/plain")}
        >
          {t("download")}
        </Button>
      </Line>
    </Fields>
  );
};

/** Connects a code app, checks the first code, then hands out backup codes. */
export const PhoneSetup = ({ onDone }: { onDone: () => void }) => {
  const t = useTexts();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [problem, setProblem] = useState<AppError | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const hasStarted = useRef(false);

  useEffect(() => {
    // Starting twice would make the first picture useless.
    if (hasStarted.current) return;
    hasStarted.current = true;
    startPhoneSetup().then(setSetup, (error: unknown) => setProblem(toAppError(error)));
  }, []);

  const form = useForm(["code"], {
    check: checkCode,
    send: async ({ code }) => {
      await enterPhoneCode(code, setup?.factorId);
      setCodes((await callServer("me", "makeBackupCodes", {})).codes);
    },
  });
  if (codes) return <BackupCodes codes={codes} onDone={onDone} />;
  if (problem) return <Failure error={problem} />;
  if (!setup) return <Loading />;
  return (
    <form onSubmit={form.onSubmit} noValidate>
      <Fields>
        <ol className={styles.steps}>
          <li>{t("getApp")}</li>
          <li>
            {t("scan")}
            <div className={styles.scan}>
              <Picture link={setup.link} name={t("picture")} />
              <code>{setup.secret}</code>
            </div>
          </li>
          <li>{t("type")}</li>
        </ol>
        <CodeField error={form.errors.code} />
        <Failure error={form.failure} />
        <div>
          <Button type="submit" disabled={form.isSending}>
            {t("turnOn")}
          </Button>
        </div>
      </Fields>
    </form>
  );
};
