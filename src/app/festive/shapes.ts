import type { FestivalKind } from "@contract/api.ts";

type Brush = CanvasRenderingContext2D;
type Draw = (brush: Brush, time: number) => void;
const TURN = Math.PI * 2;

const fill = (brush: Brush, color: string, trace: () => void): void => {
  brush.fillStyle = color;
  brush.beginPath();
  trace();
  brush.fill();
};

const star = (brush: Brush, color: string, size: number) =>
  fill(brush, color, () => {
    for (let i = 0; i < 8; i++) {
      const angle = (i * TURN) / 8;
      const reach = i % 2 ? size * 0.28 : size;
      brush.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
  });

const moon = (brush: Brush, color: string, size: number) =>
  fill(brush, color, () => {
    brush.arc(0, 0, size, 0.65, TURN - 0.65);
    brush.arc(size * 0.42, 0, size * 0.72, TURN - 0.95, 0.95, true);
  });

const petal = (brush: Brush, color: string) =>
  fill(brush, color, () => {
    brush.moveTo(0, -9);
    brush.bezierCurveTo(8, -6, 7, 6, 0, 9);
    brush.bezierCurveTo(-7, 6, -8, -6, 0, -9);
  });

/** A woven rice packet. */
const weave = (brush: Brush, size: number) => {
  brush.save();
  brush.rotate(TURN / 8);
  fill(brush, "#5FA05A", () => brush.roundRect(-size, -size, 2 * size, 2 * size, size * 0.18));
  const cell = size / 2;
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) {
      if ((i + k) % 2) fill(brush, "#A9D07E", () => brush.rect(-size + i * cell, -size + k * cell, cell, cell));
    }
  }
  brush.restore();
};

/** What falls, and how often each kind is picked. Snow is a plain dot. */
export const FALLING: Record<FestivalKind, { draw: Draw | "snow"; share: number }[]> = {
  christmas: [{ draw: "snow", share: 1 }],
  cny: [
    { draw: (brush) => petal(brush, "#F09AAE"), share: 0.75 },
    { draw: (brush) => petal(brush, "#E8B04A"), share: 0.25 },
  ],
  fitri: [
    { draw: (brush) => star(brush, "#E8B04A", 8), share: 0.65 },
    { draw: (brush) => weave(brush, 8), share: 0.35 },
  ],
  adha: [
    { draw: (brush) => star(brush, "#E8B04A", 7), share: 0.75 },
    { draw: (brush) => moon(brush, "#E8B04A", 9), share: 0.25 },
  ],
  deepavali: [
    { draw: (brush) => petal(brush, "#F0A02E"), share: 0.55 },
    { draw: (brush) => petal(brush, "#E8662E"), share: 0.45 },
  ],
};

const glow = (brush: Brush, color: string, size: number, y = 0) => {
  const light = brush.createRadialGradient(0, y, 1, 0, y, size);
  light.addColorStop(0, `${color}70`);
  light.addColorStop(1, `${color}00`);
  brush.fillStyle = light;
  brush.beginPath();
  brush.arc(0, y, size, 0, TURN);
  brush.fill();
};

const lantern: Draw = (brush, time) => {
  glow(brush, "#FFB45C", 56, 24);
  fill(brush, "#D8A23A", () => brush.roundRect(-10, 0, 20, 6, 2));
  fill(brush, "#D6382F", () => brush.ellipse(0, 25, 25, 20, 0, 0, TURN));
  brush.strokeStyle = "#F0705E";
  brush.lineWidth = 1.6;
  for (const width of [8, 17]) {
    brush.beginPath();
    brush.ellipse(0, 25, width, 20, 0, 0, TURN);
    brush.stroke();
  }
  fill(brush, "#D8A23A", () => brush.roundRect(-10, 44, 20, 6, 2));
  brush.strokeStyle = "#D6382F";
  brush.lineWidth = 2;
  for (const x of [-5, 0, 5]) {
    brush.beginPath();
    brush.moveTo(x, 50);
    brush.quadraticCurveTo(x + Math.sin(time + x) * 2, 60, x + Math.sin(time) * 3, 68);
    brush.stroke();
  }
};

const ketupat: Draw = (brush, time) => {
  brush.translate(0, 19);
  weave(brush, 17);
  brush.strokeStyle = "#5FA05A";
  brush.lineWidth = 3;
  brush.lineCap = "round";
  for (const side of [-1, 1]) {
    brush.beginPath();
    brush.moveTo(side * 3, 22);
    brush.quadraticCurveTo(side * 10, 34, side * (7 + Math.sin(time + side) * 2), 46);
    brush.stroke();
  }
};

const flame = (brush: Brush, time: number, y: number) => {
  glow(brush, "#FFB13D", 34, y);
  const tall = 1 + Math.sin(time * 7) * 0.08;
  fill(brush, "#FFB13D", () => {
    brush.moveTo(0, y - 13 * tall);
    brush.bezierCurveTo(8, y - 3, 6, y + 6, 0, y + 6);
    brush.bezierCurveTo(-6, y + 6, -8, y - 3, 0, y - 13 * tall);
  });
  fill(brush, "#FFF0C2", () => brush.ellipse(0, y + 1, 2.4, 4, 0, 0, TURN));
};

const oilLamp: Draw = (brush, time) => {
  flame(brush, time, 12);
  fill(brush, "#B98A3C", () => brush.roundRect(-4, 17, 8, 6, 1));
  fill(brush, "#D8A85A", () => brush.roundRect(-13, 22, 26, 22, 5));
  fill(brush, "#B98A3C", () => brush.rect(-13, 30, 26, 3));
};

const clayLamp: Draw = (brush, time) => {
  flame(brush, time, 15);
  fill(brush, "#C4532D", () => {
    brush.moveTo(-24, 20);
    brush.quadraticCurveTo(0, 30, 24, 20);
    brush.quadraticCurveTo(18, 42, 0, 42);
    brush.quadraticCurveTo(-18, 42, -24, 20);
  });
  for (const x of [-12, 0, 12]) fill(brush, "#F6C35A", () => brush.arc(x, 32 - Math.abs(x) * 0.12, 2.4, 0, TURN));
};

const garland: Draw = (brush) => {
  for (let i = 0; i < 4; i++) {
    const y = 7 + i * 15;
    for (let k = 0; k < 8; k++) {
      const angle = (k * TURN) / 8;
      fill(brush, i % 2 ? "#F0A02E" : "#E8662E", () =>
        brush.arc(Math.cos(angle) * 6, y + Math.sin(angle) * 6, 4, 0, TURN),
      );
    }
    fill(brush, i % 2 ? "#F6C35A" : "#F0A02E", () => brush.arc(0, y, 5, 0, TURN));
  }
};

const crescent: Draw = (brush) => {
  glow(brush, "#E8B04A", 46, 20);
  brush.save();
  brush.translate(0, 20);
  brush.rotate(-0.5);
  moon(brush, "#E8B04A", 20);
  brush.restore();
  brush.translate(9, 19);
  star(brush, "#E8B04A", 7);
};

const bigStar: Draw = (brush) => {
  brush.translate(0, 12);
  star(brush, "#E8B04A", 13);
};

const bauble =
  (color: string): Draw =>
  (brush) => {
    fill(brush, "#D8A85A", () => brush.rect(-4, 0, 8, 6));
    fill(brush, color, () => brush.arc(0, 20, 15, 0, TURN));
    brush.globalAlpha *= 0.45;
    fill(brush, "#fff", () => brush.ellipse(-5, 14, 3, 5, 0.6, 0, TURN));
  };

/** What hangs from the header, from left to right. A phone shows the first one. */
export const HANGING: Record<FestivalKind, Draw[]> = {
  cny: [lantern, lantern, lantern],
  fitri: [ketupat, oilLamp, ketupat, oilLamp],
  adha: [crescent, bigStar, crescent],
  deepavali: [clayLamp, garland, clayLamp, garland],
  christmas: [bauble("#C8443C"), bauble("#3D8A62"), bauble("#E0A93E"), bauble("#C8443C")],
};
