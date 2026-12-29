import { defineTexts } from "@/shared/i18n";
import { Bars } from "./bars";

const useTexts = defineTexts("star-bars", {
  en: { ratings_one: "{{count}} rating", ratings_other: "{{count}} ratings" },
  ms: { ratings_other: "{{count}} penilaian" },
});

/** How many people gave each number of stars, from five down to one. */
export const StarBars = ({ stars }: { stars: number[] }) => {
  const t = useTexts();
  return (
    <Bars
      names="short"
      bars={stars.map((count, index) => ({ name: `${5 - index}★`, value: count, tip: t("ratings", { count }) }))}
    />
  );
};
