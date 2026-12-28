// Sets day or night and the language before the page draws, so it never flashes in the wrong one.
(() => {
  const root = document.documentElement;
  try {
    const { look } = JSON.parse(localStorage.getItem("mira-preferences")) ?? {};
    const isNight = look === "night" || (look !== "day" && matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = isNight ? "dark" : "light";
    const language = JSON.parse(localStorage.getItem("mira-language"));
    if (language === "ms") root.lang = "ms";
  } catch {
    // Nothing is stored, or it can't be read. The page then follows the device.
  }
})();
