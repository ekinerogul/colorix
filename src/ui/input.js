import { tilePolygons } from "./render.js";
import { recomputeProgress, autoLockCorrect } from "../core/api.js";

export function setupInput(canvas, getState, onSwap) {
  canvas.addEventListener("click", (e) => {
    const state = getState();
    if (state.phase !== "BIRTH") return;
    if (state.uiPhase !== "PLAY") return;

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const clickedIndex = hitTestPolygons(mx, my);
    if (clickedIndex === -1) return;

    handleTileClick(state, clickedIndex, onSwap);
  });
}

function hitTestPolygons(mx, my) {
  for (let i = tilePolygons.length - 1; i >= 0; i--) {
    const verts = tilePolygons[i];
    if (!verts) continue;
    if (pointInPolygon(mx, my, verts)) {
      return i;
    }
  }
  return -1;
}

function pointInPolygon(px, py, verts) {
  let inside = false;
  const n = verts.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = verts[i].x,
      yi = verts[i].y;
    const xj = verts[j].x,
      yj = verts[j].y;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function handleTileClick(state, clickedIndex, onSwap) {
  if (state.selectedIndex === null) {
    if (state.currentGrid[clickedIndex].locked) {
      showLockedFeedback();
      return;
    }
    state.selectedIndex = clickedIndex;
    onSwap(state);
    return;
  }

  if (state.selectedIndex === clickedIndex) {
    state.selectedIndex = null;
    onSwap(state);
    return;
  }

  const idxA = state.selectedIndex;
  const idxB = clickedIndex;

  if (state.currentGrid[idxA].locked || state.currentGrid[idxB].locked) {
    showLockedFeedback();
    state.selectedIndex = null;
    onSwap(state);
    return;
  }

  swapTiles(state, idxA, idxB);
  autoLockCorrect(state);
  state.movesCount++;
  state.selectedIndex = null;
  recomputeProgress(state);
  onSwap(state);
}

function swapTiles(state, a, b) {
  const grid = state.currentGrid;
  [grid[a], grid[b]] = [grid[b], grid[a]];
}

function showLockedFeedback() {
  const existing = document.querySelector(".locked-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = "locked-toast";
  toast.textContent = "This tile is locked";
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 1200);
}
