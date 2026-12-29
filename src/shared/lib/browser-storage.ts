/** Private windows can refuse storage. Mira then forgets the choice and carries on. */
export const readStored = <T>(name: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null") as T | null;
  } catch {
    return null;
  }
};

export const store = (name: string, value: unknown): void => {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, JSON.stringify(value));
  } catch {
    // Nothing to do. See above.
  }
};
