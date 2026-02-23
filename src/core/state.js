import { CHAPTER_ORDER, CHAPTER_META } from "./chapters.js";

const DEFAULT_STAGES = [
  { rows: 3, sMax: 100 },
  { rows: 6, sMax: 100 },
  { rows: 9, sMax: 100 },
];

export const CHAPTERS = {};
for (const id of CHAPTER_ORDER) {
  CHAPTERS[id] = {
    stages: DEFAULT_STAGES.map((s) => ({ ...s })),
  };
}

function computeMisplaced(currentGrid) {
  const total = currentGrid.length;
  let misplaced = 0;
  for (let i = 0; i < total; i++) {
    if (currentGrid[i].targetIndex !== i) {
      misplaced++;
    }
  }
  return {
    misplacedCount: misplaced,
    progress: total > 0 ? 1 - misplaced / total : 1,
  };
}

export function isSolved(currentGrid) {
  for (let i = 0; i < currentGrid.length; i++) {
    if (currentGrid[i].targetIndex !== i) return false;
  }
  return true;
}

export function computeCarryColor(targetGrid) {
  let maxT = -1;
  let color = "#ffffff";
  for (const tile of targetGrid) {
    if (tile.normR > maxT) {
      maxT = tile.normR;
      color = tile.color;
    }
  }
  return color;
}

export function createInitialState(chapterId = "red", baseSeed = 12345) {
  const chapter = CHAPTERS[chapterId];
  const meta = CHAPTER_META[chapterId];
  return {
    chapterId,
    baseSeed,
    stageIndex: 0,
    rows: chapter.stages[0].rows,
    polygonSides: meta.polygonSides,
    targetGrid: [],
    currentGrid: [],
    layout: null,
    carryColor: "#ffffff",
    seedUsed: null,
    misplacedCount: 0,
    progress: 0,
    movesCount: 0,
    stageStartMs: 0,

    phase: "BIRTH",
    uiPhase: "INTRO",
    selectedIndex: null,
    transition: null,
    appScreen: "INTRO",
    _completing: false,
  };
}

export function recomputeProgress(state) {
  const { misplacedCount, progress } = computeMisplaced(state.currentGrid);
  state.misplacedCount = misplacedCount;
  state.progress = progress;
}

export function autoLockCorrect(state) {
  const grid = state.currentGrid;
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i].locked && grid[i].targetIndex === i) {
      grid[i] = { ...grid[i], locked: true };
    }
  }
}
