import { useRef, useState } from "react";
import { callServer, useChange } from "@/shared/api";
import { useMe, useRefreshMe } from "@/shared/auth";
import { ENV } from "@/shared/config";
import { type AppError, toAppError } from "@/shared/errors";
import { defineTexts } from "@/shared/i18n";
import { Avatar, Button, Failure, HillBand, Line, Title } from "@/shared/ui";
import { shrinkPicture } from "../lib/shrink-picture";
import styles from "./person-band.module.css";

const useTexts = defineTexts("person-band", {
  en: { change: "Change picture", remove: "Remove picture" },
  ms: { change: "Tukar gambar", remove: "Buang gambar" },
});

/** The top of someone's own page: their picture, name and one line about them. */
export const PersonBand = ({ about }: { about: string }) => {
  const t = useTexts();
  const { name, picture } = useMe();
  const refresh = useRefreshMe();
  const chooser = useRef<HTMLInputElement>(null);
  const [failure, setFailure] = useState<AppError | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const remove = useChange("me", "removePicture", { onDone: () => void refresh() });

  const save = async (file: File | undefined) => {
    if (!file) return;
    setIsSaving(true);
    setFailure(null);
    try {
      await callServer("me", "savePicture", { webp: await shrinkPicture(file) });
      await refresh();
    } catch (error) {
      setFailure(toAppError(error));
    } finally {
      setIsSaving(false);
    }
  };
  return (
    <HillBand>
      <div className={styles.person}>
        <Avatar isBig name={name} picture={picture && ENV.supabaseUrl + picture} />
        <div>
          <Title>{name}</Title>
          <p>{about}</p>
          <Line>
            <input
              ref={chooser}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                void save(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <Button variant="plain" disabled={isSaving} onClick={() => chooser.current?.click()}>
              {t("change")}
            </Button>
            {picture && (
              <Button variant="plain" disabled={remove.isPending} onClick={() => remove.mutate({})}>
                {t("remove")}
              </Button>
            )}
          </Line>
          <Failure error={failure ?? remove.error} />
        </div>
      </div>
    </HillBand>
  );
};
