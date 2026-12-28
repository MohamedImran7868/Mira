import type { ReactNode } from "react";
import type { AppError } from "@/shared/errors";
import { useCommonTexts } from "@/shared/i18n";
import { Button } from "../button";
import { Failure } from "../failure";
import { Dialog } from "./dialog";

type Props = {
  title: string;
  children?: ReactNode;
  action: string;
  isBusy?: boolean;
  error?: AppError | null;
  onConfirm: () => void;
  onClose: () => void;
};

/** Asks once before something that can't be taken back. */
export const ConfirmDialog = ({ title, children, action, isBusy, error, onConfirm, onClose }: Props) => {
  const t = useCommonTexts();
  return (
    <Dialog
      title={title}
      onClose={onClose}
      closeLabel={t("cancel")}
      actions={
        <Button onClick={onConfirm} disabled={isBusy}>
          {action}
        </Button>
      }
    >
      {children}
      <Failure error={error} />
    </Dialog>
  );
};
