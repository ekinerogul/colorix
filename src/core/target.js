import { computeTileColorNorm } from "./color.js";
import { CHAPTER_META } from "./chapters.js";
import { generateLayout } from "./layout.js";

export function generateTargetGrid(rows, sMax, baseColorA, chapterId) {
  const meta = CHAPTER_META[chapterId];
  const hue = meta ? meta.hue : 0;
  const sides = meta ? meta.polygonSides : 3;

  const layout = generateLayout(sides, rows, 60);
  const grid = [];

  for (const pos of layout.positions) {
    const color = computeTileColorNorm(
      pos.normR,
      pos.normC,
      sMax,
      baseColorA,
      hue,
    );

    grid.push({
      color,
      normR: pos.normR,
      normC: pos.normC,
      targetIndex: pos.index,
      locked: false,
    });
  }

  return { grid, layout };
}
