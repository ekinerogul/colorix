import { computeTileColorNorm, clamp, lerp } from "../core/api.js";
import { CHAPTER_META } from "../core/chapters.js";

const TILE_SIZE = 60;
const TWO_PI = Math.PI * 2;

export let tilePolygons = [];

function polyVertices(cx, cy, radius, sides, startAngle) {
  const verts = [];
  const step = TWO_PI / sides;
  for (let k = 0; k < sides; k++) {
    const a = startAngle + k * step;
    verts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return verts;
}

function getStartAngle(sides, isUp) {
  if (sides === 3) return isUp ? -Math.PI / 2 : Math.PI / 2;
  if (sides % 2 === 0) return -Math.PI / 2 + Math.PI / sides;
  return -Math.PI / 2;
}

function getPolyRadius() {
  return (TILE_SIZE / 2) * 0.88;
}

function tracePoly(ctx, verts) {
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
}

function drawContainer(ctx, layout, centerX, centerY, chapterHue) {
  if (!layout || !layout.containerVerts || layout.containerVerts.length === 0)
    return;
  const verts = layout.containerVerts;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(centerX + verts[0].x, centerY + verts[0].y);
  for (let i = 1; i < verts.length; i++) {
    ctx.lineTo(centerX + verts[i].x, centerY + verts[i].y);
  }
  ctx.closePath();
  ctx.strokeStyle = `hsla(${chapterHue}, 40%, 40%, 0.2)`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function render(state, ctx, canvas, hudEl) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const { phase, uiPhase } = state;
  const sides = state.polygonSides || 3;
  const chapterHue =
    (CHAPTER_META[state.chapterId] && CHAPTER_META[state.chapterId].hue) || 0;

  if (phase === "BIRTH") {
    if (uiPhase === "TRANSITION" && state.transition) {
      renderTransition(state, ctx, canvas, sides, chapterHue);
      renderHUD(state, hudEl);
    } else if (uiPhase === "PLAY" || uiPhase === "INTRO") {
      drawContainer(
        ctx,
        state.layout,
        canvas.width / 2,
        canvas.height / 2,
        chapterHue,
      );
      renderGrid(
        state.currentGrid,
        state.layout,
        state.selectedIndex,
        ctx,
        canvas,
        0,
        1,
        sides,
        chapterHue,
      );
      renderHUD(state, hudEl);
    }
  }
}

function renderGrid(
  grid,
  layout,
  selectedIndex,
  ctx,
  canvas,
  yOffset,
  alpha,
  sides,
  chapterHue,
) {
  tilePolygons = [];
  ctx.save();
  ctx.globalAlpha = alpha;

  const radius = getPolyRadius();
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2 + yOffset;

  for (let i = 0; i < grid.length; i++) {
    const pos = layout.positions[i];
    if (!pos) continue;

    const cx = centerX + pos.cx;
    const cy = centerY + pos.cy;
    const startAngle = getStartAngle(sides, pos.isUp);
    const verts = polyVertices(cx, cy, radius, sides, startAngle);
    tilePolygons[i] = verts;

    const cell = grid[i];
    const isSelected = selectedIndex === i;
    drawPolyTile(ctx, verts, cell.color, isSelected, cell.locked, 1);
  }

  ctx.restore();
}

function drawPolyTile(ctx, verts, color, selected, locked, alpha) {
  ctx.save();
  ctx.globalAlpha = (ctx.globalAlpha || 1) * alpha;

  if (locked) {
    tracePoly(ctx, verts);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    tracePoly(ctx, verts);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;

    ctx.restore();
    return;
  }

  if (selected) {
    tracePoly(ctx, verts);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  tracePoly(ctx, verts);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function renderTransition(state, ctx, canvas, sides, chapterHue) {
  const tr = state.transition;
  const radius = getPolyRadius();
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;

  if (tr.phase === "HOLD") {
    drawContainer(ctx, tr.oldLayout, centerX, centerY, chapterHue);
    renderGrid(
      tr.oldGrid,
      tr.oldLayout,
      null,
      ctx,
      canvas,
      0,
      1,
      sides,
      chapterHue,
    );
    return;
  }

  const { nextCurrentGrid, nextSMax, formT, settleT, interpCarry, nextLayout } =
    tr;
  const eased = formT;

  const oldAlpha = lerp(1.0, 0.0, eased);
  const newAlpha = lerp(0.0, 1.0, eased);
  const oldYOffset = lerp(0, -14, eased);
  const newYOffset = lerp(22, 0, eased);
  const settleYOffset = tr.phase === "SETTLE" ? 0 : newYOffset;

  if (oldAlpha > 0.01 && tr.oldLayout) {
    ctx.save();
    ctx.globalAlpha = oldAlpha;
    drawContainer(ctx, tr.oldLayout, centerX, centerY + oldYOffset, chapterHue);
    for (let i = 0; i < tr.oldGrid.length; i++) {
      const pos = tr.oldLayout.positions[i];
      if (!pos) continue;
      const cx = centerX + pos.cx;
      const cy = centerY + oldYOffset + pos.cy;
      const startAngle = getStartAngle(sides, pos.isUp);
      const verts = polyVertices(cx, cy, radius, sides, startAngle);
      const cell = tr.oldGrid[i];
      drawPolyTile(ctx, verts, cell.color, false, cell.locked, 1);
    }
    ctx.restore();
  }

  if (newAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = newAlpha;
    drawContainer(
      ctx,
      nextLayout,
      centerX,
      centerY + settleYOffset,
      chapterHue,
    );
    ctx.restore();
  }

  const totalTiles = nextCurrentGrid.length;
  const revealedCount =
    tr.phase === "SETTLE" ? totalTiles : Math.floor(eased * totalTiles);

  tilePolygons = [];

  for (let i = 0; i < totalTiles; i++) {
    if (i >= revealedCount) continue;

    const pos = nextLayout.positions[i];
    if (!pos) continue;

    const cx = centerX + pos.cx;
    const cy = centerY + settleYOffset + pos.cy;
    const startAngle = getStartAngle(sides, pos.isUp);
    const verts = polyVertices(cx, cy, radius, sides, startAngle);
    tilePolygons[i] = verts;

    const cell = nextCurrentGrid[i];
    const chapterMeta = CHAPTER_META[state.chapterId];
    const color = computeTileColorNorm(
      cell.normR,
      cell.normC,
      nextSMax,
      interpCarry,
      chapterHue,
    );

    const revealProgress = clamp(eased * totalTiles - i, 0, 1);
    const tileAlpha = smoothstep(revealProgress) * newAlpha;
    const finalAlpha =
      tr.phase === "SETTLE" ? lerp(newAlpha, 1, settleT) : tileAlpha;

    drawPolyTile(ctx, verts, color, false, cell.locked, finalAlpha);
  }
}

function renderHUD(state, hudEl) {
  if (!hudEl) return;
  const { progress, misplacedCount, uiPhase, chapterId } = state;

  if (uiPhase === "TRANSITION") {
    hudEl.innerHTML = "";
    return;
  }

  const meta = CHAPTER_META[chapterId];
  const shapeName = meta ? meta.shapeName : "";
  const tileCount = state.currentGrid ? state.currentGrid.length : 0;
  const pct = Math.round(progress * 100);
  hudEl.innerHTML =
    `<span>${shapeName} · ${tileCount} tiles</span>` +
    `<span>Progress: ${pct}%</span>` +
    `<span>Misplaced: ${misplacedCount}</span>`;
}

export function showInterlude(containerEl, meta, onContinue) {
  const { displayName, shapeName, hue } = meta;
  const bgColor = `hsl(${hue}, 100%, 50%)`;
  containerEl.innerHTML = `
    <div class="interlude-screen" style="background: ${bgColor}">
      <div class="interlude-content">
        <p>The ${displayName.toLowerCase()} has reached its fullest depth.</p>
        <p>Every ${shapeName.toLowerCase()} found its place.</p>
        <p>Now the color must return to where it began.</p>
        <button class="continue-btn">Continue</button>
      </div>
    </div>
  `;
  containerEl
    .querySelector(".continue-btn")
    .addEventListener("click", onContinue, { once: true });
}

export function showPurify(containerEl, hue, onComplete) {
  const bgColor = `hsl(${hue}, 100%, 50%)`;
  containerEl.innerHTML = `
    <div class="purify-screen" style="background-color: ${bgColor}">
      <div class="purify-text">Purifying...</div>
    </div>
  `;

  const screen = containerEl.querySelector(".purify-screen");
  let completed = false;

  function complete() {
    if (completed) return;
    completed = true;
    onComplete();
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      screen.style.backgroundColor = "#000";
    });
  });

  screen.addEventListener("transitionend", complete, { once: true });
  setTimeout(complete, 4000);
}
