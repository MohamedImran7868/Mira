type Point = { x: number; y: number };

/** Splits a line where a value is missing, so a gap is never drawn as if it were known. */
export const splitAtGaps = (points: (Point | null)[]): Point[][] => {
  const parts: Point[][] = [[]];
  for (const point of points) {
    if (point) parts[parts.length - 1].push(point);
    else if (parts[parts.length - 1].length) parts.push([]);
  }
  return parts.filter((part) => part.length > 0);
};

export const linePath = (points: Point[]): string =>
  points.map(({ x, y }, index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export const areaPath = (points: Point[], floor: number): string =>
  `${linePath(points)}V${floor.toFixed(1)}H${points[0].x.toFixed(1)}z`;

/** A round number at or above the highest value, so the marks on the side are easy to read. */
export const roundUp = (highest: number): number => {
  if (highest <= 4) return 4;
  const size = 10 ** Math.floor(Math.log10(highest));
  const step = [1, 2, 4, 5, 10].find((times) => times * size >= highest) ?? 10;
  return step * size;
};
