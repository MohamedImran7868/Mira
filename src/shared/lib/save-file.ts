/** Hands a file to the browser's downloads. */
export const saveFile = (name: string, content: BlobPart, type: string): void => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

/** A cell that starts with one of these would run as a formula when the file is opened. */
const FORMULA = /^[=+\-@\t\r]/;

export const toCsv = (rows: (string | number)[][]): string => {
  const cell = (value: string | number) => {
    const text = typeof value === "string" && FORMULA.test(value) ? `'${value}` : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  // The mark at the start makes Excel read Bahasa Melayu and names correctly.
  return `\ufeff${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
};
