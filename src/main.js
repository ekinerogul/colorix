import { createInitialState } from "./core/state.js";
import { CHAPTER_META, isLastChapter } from "./core/chapters.js";
import { setupInput } from "./ui/input.js";
import { startGame } from "./game/loop.js";
import { loadProfile, markChapterComplete } from "./services/profileService.js";
import { drawPaletteWheel, paletteHitTest } from "./ui/palette.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const hudEl = document.getElementById("hud");
const containerEl = document.getElementById("overlay");
const introEl = document.getElementById("intro");
const startBtn = document.getElementById("start-btn");
const paletteCanvas = document.getElementById("palette-canvas");
const paletteCtx = paletteCanvas.getContext("2d");
const cycleCompleteEl = document.getElementById("cycle-complete");
const cycleCompleteTextEl = document.getElementById("cycle-complete-text");
const epilogueEl = document.getElementById("epilogue");
const appEl = document.getElementById("app");

let profile = loadProfile();
let state = createInitialState("red", profile.baseSeed);

let gameRefs = null;

setupInput(
  canvas,
  () => state,
  (st) => {
    if (gameRefs) gameRefs.onSwap(st);
  },
);

let paletteHoverIndex = -1;

function showScreen(screen) {
  state.appScreen = screen;

  introEl.classList.add("hidden");
  paletteCanvas.classList.remove("visible");
  appEl.classList.remove("visible");
  cycleCompleteEl.classList.remove("visible");
  epilogueEl.classList.remove("visible");
  hudEl.innerHTML = "";

  switch (screen) {
    case "INTRO":
      introEl.classList.remove("hidden");
      break;

    case "PALETTE":
      sizePaletteCanvas();
      paletteCanvas.classList.add("visible");
      drawPalette();
      break;

    case "CHAPTER":
      appEl.classList.add("visible");
      break;

    case "CYCLE_COMPLETE":
      cycleCompleteEl.classList.add("visible");
      break;

    case "EPILOGUE":
      epilogueEl.classList.add("visible");
      break;
  }
}

function sizePaletteCanvas() {
  const dim = Math.min(window.innerWidth, window.innerHeight, 520);
  paletteCanvas.width = dim;
  paletteCanvas.height = dim;
}

function drawPalette() {
  drawPaletteWheel(
    paletteCtx,
    paletteCanvas,
    profile.unlockedChapters,
    paletteHoverIndex,
  );
}

paletteCanvas.addEventListener("mousemove", (e) => {
  if (state.appScreen !== "PALETTE") return;
  const rect = paletteCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (paletteCanvas.width / rect.width);
  const y = (e.clientY - rect.top) * (paletteCanvas.height / rect.height);
  const { sliceIndex } = paletteHitTest(
    x,
    y,
    paletteCanvas,
    profile.unlockedChapters,
  );
  if (sliceIndex !== paletteHoverIndex) {
    paletteHoverIndex = sliceIndex;
    drawPalette();
  }
});

paletteCanvas.addEventListener("mouseleave", () => {
  if (paletteHoverIndex !== -1) {
    paletteHoverIndex = -1;
    drawPalette();
  }
});

paletteCanvas.addEventListener("click", (e) => {
  if (state.appScreen !== "PALETTE") return;
  const rect = paletteCanvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (paletteCanvas.width / rect.width);
  const y = (e.clientY - rect.top) * (paletteCanvas.height / rect.height);
  const { chapterId } = paletteHitTest(
    x,
    y,
    paletteCanvas,
    profile.unlockedChapters,
  );
  if (chapterId) {
    enterChapter(chapterId);
  }
});

function enterChapter(chapterId) {
  const newState = createInitialState(chapterId, profile.baseSeed);
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, newState);
  state.appScreen = "CHAPTER";
  state.uiPhase = "PLAY";
  state.phase = "BIRTH";

  showScreen("CHAPTER");

  gameRefs = startGame(
    state,
    ctx,
    canvas,
    hudEl,
    containerEl,
    onChapterComplete,
  );
  gameRefs.redraw();
}

function onChapterComplete(chapterId) {
  profile = markChapterComplete(chapterId);

  if (isLastChapter(chapterId)) {
    showScreen("EPILOGUE");
  } else {
    const meta = CHAPTER_META[chapterId];
    const displayName = meta ? meta.displayName : chapterId;
    cycleCompleteTextEl.textContent = `${displayName} cycle complete.`;
    showScreen("CYCLE_COMPLETE");
  }
}

cycleCompleteEl.addEventListener("click", () => {
  if (state.appScreen !== "CYCLE_COMPLETE") return;
  showScreen("PALETTE");
});

epilogueEl.addEventListener("click", () => {
  if (state.appScreen !== "EPILOGUE") return;
  showScreen("PALETTE");
});

startBtn.addEventListener("click", () => {
  introEl.classList.add("fade-out");
  introEl.addEventListener("transitionend", () => {
    showScreen("PALETTE");
  }, { once: true });
});

if (import.meta.env.DEV) {
  let showTarget = false;

  document.addEventListener("keydown", (e) => {
    if (state.appScreen !== "CHAPTER" || !gameRefs) return;

    if (e.key === "n" || e.key === "N") {
      gameRefs.triggerSolve();
    }

    if (e.key === "r" || e.key === "R") {
      gameRefs.triggerRestart();
    }

    if (e.key === "t" || e.key === "T") {
      if (state.phase !== "BIRTH" || state.uiPhase !== "PLAY") return;
      showTarget = !showTarget;
      if (showTarget) {
        state._savedCurrentGrid = state.currentGrid;
        state.currentGrid = state.targetGrid.map((t) => ({ ...t }));
      } else {
        state.currentGrid = state._savedCurrentGrid;
        delete state._savedCurrentGrid;
      }
      gameRefs.redraw();
    }
  });
}

showScreen("INTRO");
