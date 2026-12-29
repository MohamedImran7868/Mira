import qrcode from "qrcode-generator";
import { useEffect, useRef, useState } from "react";
import { callServer, useForm } from "@/shared/api";
import { enterPhoneCode, type PhoneSetup as Setup, startPhoneSetup } from "@/shared/auth";
import { type AppError, toAppError } from "@/shared/errors";
import { defineTexts } from "@/shared/i18n";
import { saveFile } from "@/shared/lib";
import { Button, Failure, Fields, Icon, Line, Loading, Text, toast } from "@/shared/ui";
import { checkCode, CodeField } from "./code-field";
import styles from "./phone-setup.module.css";

const useTexts = defineTexts("phone-setup", {
  en: {
    getApp: "Get a free code app",
    apps: "Google Authenticator, 2FAS and similar apps all work.",
    scan: "Scan this picture with the app",
    picture: "Picture to scan with your code app",
    noScan: "Can't scan it?",
    type: "Type this key into the app instead.",
    copy: "Copy the key",
    copyCodes: "Copy",
    copied: "Copied",
    notCopied: "Your browser didn't allow copying",
    enter: "Type the 6 numbers it shows",
    turnOn: "Turn on",
    keepCodes: "Keep these backup codes",
    why: "Each one gets you in once if you lose your phone. They aren't shown again.",
    download: "Save as a file",
    kept: "I've kept them",
    file: "Mira backup codes. Each works once.",
  },
  ms: {
    getApp: "Dapatkan aplikasi kod percuma",
    apps: "Google Authenticator, 2FAS dan aplikasi serupa semuanya boleh.",
    scan: "Imbas gambar ini dengan aplikasi itu",
    picture: "Gambar untuk diimbas dengan aplikasi kod",
    noScan: "Tidak dapat imbas?",
    type: "Taip kunci ini ke dalam aplikasi.",
    copy: "Salin kunci",
    copyCodes: "Salin",
    copied: "Disalin",
    notCopied: "Pelayar anda tidak membenarkan salinan",
    enter: "Taip 6 nombor yang ditunjukkan",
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

/** Copies something and says so. */
const useCopy = () => {
  const t = useTexts();
  return (text: string) =>
    navigator.clipboard.writeText(text).then(
      () => toast(t("copied")),
      () => toast(t("notCopied")),
    );
};

const Picture = ({ link, name }: { link: string; name: string }) => {
  const { path, size } = toPath(link);
  return (
    <svg className={styles.picture} viewBox={`-6 -6 ${size + 12} ${size + 12}`} role="img" aria-label={name}>
      <path className={styles.dots} d={path} />
      {[0, 90, 180, 270].map((turn) => (
        <path
          key={turn}
          className={styles.corner}
          transform={`rotate(${turn} ${size / 2} ${size / 2})`}
          d="M-3.500 6V.500a4 4 0 0 1 4-4H6"
        />
      ))}
    </svg>
  );
};

/** The codes and a way to keep them. They are shown only once. */
export const BackupCodes = ({ codes, onDone }: { codes: string[]; onDone: () => void }) => {
  const t = useTexts();
  const copy = useCopy();
  return (
    <Fields>
      <h2>{t("keepCodes")}</h2>
      <Text>{t("why")}</Text>
      <ul className={styles.codes}>
        {codes.map((code, index) => (
          <li key={code} style={{ animationDelay: `${index * 0.05}s` }}>
            {code}
          </li>
        ))}
      </ul>
      <Line isSpread>
        <Button onClick={onDone}>{t("kept")}</Button>
        <Line>
          <Button
            variant="quiet"
            onClick={() => saveFile("mira-backup-codes.txt", [t("file"), "", ...codes].join("\r\n"), "text/plain")}
          >
            {t("download")}
          </Button>
          <Button variant="plain" onClick={() => void copy(codes.join("\n"))}>
            {t("copyCodes")}
          </Button>
        </Line>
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
  const copy = useCopy();

  const start = () => {
    setProblem(null);
    startPhoneSetup().then(setSetup, (error: unknown) => setProblem(toAppError(error)));
  };
  useEffect(() => {
    // Starting twice would make the first picture useless.
    if (hasStarted.current) return;
    hasStarted.current = true;
    start();
  }, []);

  const form = useForm(["code"], {
    check: checkCode,
    send: async ({ code }) => {
      await enterPhoneCode(code, setup?.factorId);
      setCodes((await callServer("me", "makeBackupCodes", {})).codes);
    },
  });
  if (codes) return <BackupCodes codes={codes} onDone={onDone} />;
  if (problem) return <Failure error={problem} onRetry={start} />;
  if (!setup) return <Loading />;
  return (
    <form onSubmit={form.onSubmit} noValidate>
      <ol className={styles.steps}>
        <li>
          <h2>{t("getApp")}</h2>
          <Text look="small">{t("apps")}</Text>
        </li>
        <li>
          <h2>{t("scan")}</h2>
          <div className={styles.scan}>
            <Picture link={setup.link} name={t("picture")} />
            <div className={styles.key}>
              <strong>{t("noScan")}</strong>
              <Text look="small">{t("type")}</Text>
              <code>
                {setup.secret.match(/.{1,4}/g)?.map((part, index) => (
                  <span key={index}>{part}</span>
                ))}
              </code>
              <Button variant="quiet" onClick={() => void copy(setup.secret)}>
                <Icon name="copy" size={18} />
                {t("copy")}
              </Button>
            </div>
          </div>
        </li>
        <li>
          <h2>{t("enter")}</h2>
          <div className={styles.enter}>
            <Fields>
              <CodeField error={form.errors.code} isBusy={form.isSending} />
              <Failure error={form.failure} />
              <div>
                <Button type="submit" isBusy={form.isSending}>
                  {t("turnOn")}
                </Button>
              </div>
            </Fields>
          </div>
        </li>
      </ol>
    </form>
  );
};
