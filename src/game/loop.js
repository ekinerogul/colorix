import {
  CHAPTERS,
  recomputeProgress,
  isSolved,
  computeCarryColor,
  createStage,
  lerpHex,
  hash32,
  autoLockCorrect,
} from "../core/api.js";
import { CHAPTER_META } from "../core/chapters.js";
import { render, showInterlude, showPurify } from "../ui/render.js";
import { recordRun } from "../services/scoreService.js";
import { saveProgress } from "../services/profileService.js";

const HOLD_MS = 350;
const FORM_MS = 2400;
const SETTLE_MS = 450;
const TOTAL_MS = HOLD_MS + FORM_MS + SETTLE_MS;

function easeInOutSine(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

export function startGame(state, ctx, canvas, hudEl, containerEl, onChapterComplete) {
  loadStage(state, 0);
  resizeCanvas(canvas, state);

  const redraw = () => render(state, ctx, canvas, hudEl);
  redraw();

  function triggerSolve() {
    if (state.phase !== "BIRTH" || state.uiPhase !== "PLAY") return;
    state.currentGrid = state.targetGrid.map((t) => ({ ...t }));
    state.selectedIndex = null;
    recomputeProgress(state);
    redraw();
    onStageSolved(state, ctx, canvas, hudEl, containerEl, redraw, onChapterComplete);
  }

  function triggerRestart() {
    if (state.phase !== "BIRTH" || state.uiPhase !== "PLAY") return;
    loadStage(state, state.stageIndex);
    resizeCanvas(canvas, state);
    redraw();
  }

  const onSwap = function onSwap(st) {
    redraw();

    if (
      st.phase === "BIRTH" &&
      st.uiPhase === "PLAY" &&
      isSolved(st.currentGrid)
    ) {
      onStageSolved(st, ctx, canvas, hudEl, containerEl, redraw, onChapterComplete);
    }
  };

  return { onSwap, triggerSolve, triggerRestart, redraw };
}

function getChapter(state) {
  return CHAPTERS[state.chapterId];
}

function loadStage(state, stageIndex) {
  const chapter = getChapter(state);
  const stageCfg = chapter.stages[stageIndex];
  state.stageIndex = stageIndex;
  state.rows = stageCfg.rows;

  const result = createStage({
    chapterId: state.chapterId,
    stageIndex,
    rows: stageCfg.rows,
    sMax: stageCfg.sMax,
    baseColorA: state.carryColor,
    baseSeed: state.baseSeed,
  });

  state.targetGrid = result.targetGrid;
  state.currentGrid = result.currentGrid;
  state.layout = result.layout;
  state.seedUsed = result.meta.seedUsed;
  state.selectedIndex = null;
  state.movesCount = 0;
  state.stageStartMs = performance.now();
  state._completing = false;
  autoLockCorrect(state);
  recomputeProgress(state);
}

function onStageSolved(state, ctx, canvas, hudEl, containerEl, redraw, onChapterComplete) {
  if (state._completing) return;
  state._completing = true;

  const nextCarryColor = computeCarryColor(state.targetGrid);
  const chapter = getChapter(state);
  const nextStageIndex = state.stageIndex + 1;

  const durationMs = Math.round(performance.now() - state.stageStartMs);
  const gridSnapshot = state.currentGrid.map((t) => t.targetIndex).join(",");
  const finalGridHash = hash32(gridSnapshot);

  recordRun({
    chapterId: state.chapterId,
    stageIndex: state.stageIndex,
    rows: state.rows,
    seedUsed: state.seedUsed,
    movesCount: state.movesCount,
    durationMs,
    carryColorComputed: nextCarryColor,
    finalSolved: true,
    finalGridHash,
  });

  saveProgress({
    chapterId: state.chapterId,
    stageIndex: state.stageIndex,
    carryColor: nextCarryColor,
    movesCount: state.movesCount,
    durationMs,
  });

  if (nextStageIndex < chapter.stages.length) {
    startTransition(
      state,
      ctx,
      canvas,
      hudEl,
      nextStageIndex,
      nextCarryColor,
      redraw,
    );
  } else {
    state.carryColor = nextCarryColor;
    const meta = CHAPTER_META[state.chapterId];
    setTimeout(() => {
      state.phase = "INTERLUDE";
      canvas.style.display = "none";
      hudEl.style.display = "none";

      showInterlude(containerEl, meta, () => {
        state.phase = "PURIFY";
        showPurify(containerEl, meta.hue, () => {
          containerEl.innerHTML = "";
          canvas.style.display = "";
          hudEl.style.display = "";
          state.phase = "BIRTH";

          if (onChapterComplete) {
            onChapterComplete(state.chapterId);
          }
        });
      });
    }, 400);
  }
}

function startTransition(
  state,
  ctx,
  canvas,
  hudEl,
  nextStageIndex,
  nextCarryColor,
  redraw,
) {
  const prevCarryColor = state.carryColor;
  const chapter = getChapter(state);
  const nextCfg = chapter.stages[nextStageIndex];

  const nextResult = createStage({
    chapterId: state.chapterId,
    stageIndex: nextStageIndex,
    rows: nextCfg.rows,
    sMax: nextCfg.sMax,
    baseColorA: nextCarryColor,
    baseSeed: state.baseSeed,
  });

  state.uiPhase = "TRANSITION";
  state.transition = {
    startMs: performance.now(),
    phase: "HOLD",
    nextSMax: nextCfg.sMax,
    nextCurrentGrid: nextResult.currentGrid,
    nextLayout: nextResult.layout,
    oldGrid: state.currentGrid.slice(),
    oldLayout: state.layout,
    formT: 0,
    settleT: 0,
    interpCarry: prevCarryColor,
  };

  function tick(now) {
    const tr = state.transition;
    if (!tr) return;

    const elapsed = now - tr.startMs;

    if (elapsed < HOLD_MS) {
      tr.phase = "HOLD";
      tr.formT = 0;
      tr.settleT = 0;
      tr.interpCarry = prevCarryColor;
    } else if (elapsed < HOLD_MS + FORM_MS) {
      tr.phase = "FORM";
      const raw = (elapsed - HOLD_MS) / FORM_MS;
      tr.formT = easeInOutSine(Math.min(raw, 1));
      tr.settleT = 0;
      tr.interpCarry = lerpHex(prevCarryColor, nextCarryColor, tr.formT);

      if (raw < 0.02) {
        resizeCanvas(canvas, { layout: nextResult.layout });
      }
    } else {
      tr.phase = "SETTLE";
      tr.formT = 1;
      const raw = (elapsed - HOLD_MS - FORM_MS) / SETTLE_MS;
      tr.settleT = easeInOutSine(Math.min(raw, 1));
      tr.interpCarry = nextCarryColor;
    }

    render(state, ctx, canvas, hudEl);

    if (elapsed < TOTAL_MS) {
      requestAnimationFrame(tick);
    } else {
      state.carryColor = nextCarryColor;
      state.stageIndex = nextStageIndex;
      state.rows = nextCfg.rows;
      state.targetGrid = nextResult.targetGrid;
      state.currentGrid = nextResult.currentGrid;
      state.layout = nextResult.layout;
      state.seedUsed = nextResult.meta.seedUsed;
      state.selectedIndex = null;
      state.transition = null;
      state.uiPhase = "PLAY";
      state.movesCount = 0;
      state.stageStartMs = performance.now();
      state._completing = false;
      autoLockCorrect(state);
      recomputeProgress(state);
      resizeCanvas(canvas, state);
      redraw();
    }
  }

  requestAnimationFrame(tick);
}

export function resizeCanvas(canvas, state) {
  const dim = state.layout ? state.layout.canvasSize : 400;
  canvas.width = dim;
  canvas.height = dim;
}
