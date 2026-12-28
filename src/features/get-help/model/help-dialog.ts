import { createStore } from "@/shared/lib";

const isOpen = createStore(false);
export const useHelpOpen = isOpen.use;
export const openHelp = (): void => isOpen.set(true);
export const closeHelp = (): void => isOpen.set(false);
