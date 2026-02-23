import { shuffleWithSeed, stageSeed } from "./rng.js";
import { generateTargetGrid } from "./target.js";

export function createStage({
  chapterId,
  stageIndex,
  rows,
  sMax,
  baseColorA,
  baseSeed,
}) {
  const seed = stageSeed(baseSeed, chapterId, stageIndex, rows);

  const { grid: targetGrid, layout } = generateTargetGrid(
    rows,
    sMax,
    baseColorA,
    chapterId,
  );
  const currentGrid = targetGrid.map((cell) => ({ ...cell }));

  const lightIndex = 0;

  let darkIndex = 0;
  let maxBWeight = -1;
  for (let i = 0; i < targetGrid.length; i++) {
    const { normR, normC } = targetGrid[i];
    const bWeight = normR * (1 - normC);
    if (bWeight > maxBWeight) {
      maxBWeight = bWeight;
      darkIndex = i;
    }
  }

  currentGrid[lightIndex] = { ...currentGrid[lightIndex], locked: true };
  targetGrid[lightIndex] = { ...targetGrid[lightIndex], locked: true };
  if (darkIndex !== lightIndex) {
    currentGrid[darkIndex] = { ...currentGrid[darkIndex], locked: true };
    targetGrid[darkIndex] = { ...targetGrid[darkIndex], locked: true };
  }

  const scrambleIndices = [];
  for (let i = 0; i < currentGrid.length; i++) {
    if (i !== lightIndex && i !== darkIndex) scrambleIndices.push(i);
  }

  const toShuffle = scrambleIndices.map((i) => currentGrid[i]);
  const shuffled = shuffleWithSeed(toShuffle, seed);

  for (let k = 0; k < scrambleIndices.length; k++) {
    currentGrid[scrambleIndices[k]] = {
      ...shuffled[k],
      locked: false,
    };
  }

  return {
    targetGrid,
    currentGrid,
    layout,
    meta: {
      seedUsed: seed,
    },
  };
}
