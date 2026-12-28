import type { Preferences } from "@contract/api.ts";
import { toAppError, useErrorText } from "@/shared/errors";
import { readPreferences, savePreferences, showPreferences } from "@/shared/preferences";
import { toast } from "@/shared/ui";

/** Saves a choice at once. When the server says no, the switch goes back and a line says why. */
export const useChoice = () => {
  const errorText = useErrorText();
  return async (change: Partial<Preferences>): Promise<void> => {
    const before = readPreferences();
    try {
      await savePreferences(change);
    } catch (error) {
      showPreferences(before);
      toast(errorText(toAppError(error).code));
    }
  };
};
