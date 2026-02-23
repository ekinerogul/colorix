import { CHAPTER_ORDER, CHAPTER_META } from "../core/chapters.js";

const SLICE_COUNT = 12;
const TWO_PI = Math.PI * 2;
const SLICE_ARC = TWO_PI / SLICE_COUNT;

const START_ANGLE = -Math.PI / 2;

export function drawPaletteWheel(ctx, canvas, unlockedChapters, hoverIndex) {
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const outerR = Math.min(cx, cy) * 0.78;
  const innerR = outerR * 0.32;

  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < SLICE_COUNT; i++) {
    const chapterId = CHAPTER_ORDER[i];
    const meta = CHAPTER_META[chapterId];
    const unlocked = unlockedChapters.includes(chapterId);
    const hovered = hoverIndex === i && unlocked;

    const startA = START_ANGLE + i * SLICE_ARC;
    const endA = startA + SLICE_ARC;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startA, endA);
    ctx.arc(cx, cy, innerR, endA, startA, true);
    ctx.closePath();

    if (unlocked) {
      ctx.fillStyle = hovered ? lighten(meta.wheelColor, 0.2) : meta.wheelColor;
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = meta.wheelColor;
      ctx.globalAlpha = 0.2;
    }
    ctx.fill();

    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (!unlocked) {
      const midA = startA + SLICE_ARC / 2;
      const midR = (outerR + innerR) / 2;
      const lx = cx + Math.cos(midA) * midR;
      const ly = cy + Math.sin(midA) * midR;

      ctx.font = `${Math.round(outerR * 0.09)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#fff";
      ctx.fillText("🔒", lx, ly);
      ctx.globalAlpha = 1;
    }
  }

  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 1, 0, TWO_PI);
  ctx.fillStyle = "#0a0a0a";
  ctx.fill();

  const unlockedCount = unlockedChapters.length;
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `${Math.round(outerR * 0.08)}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Unlocked: ${unlockedCount} / ${SLICE_COUNT}`,
    cx,
    cy - outerR * 0.04,
  );

  if (hoverIndex >= 0 && hoverIndex < SLICE_COUNT) {
    const hoveredId = CHAPTER_ORDER[hoverIndex];
    const hoveredMeta = CHAPTER_META[hoveredId];
    const unlocked = unlockedChapters.includes(hoveredId);
    ctx.fillStyle = unlocked
      ? "rgba(255,255,255,0.7)"
      : "rgba(255,255,255,0.3)";
    ctx.font = `${Math.round(outerR * 0.07)}px 'Segoe UI', system-ui, sans-serif`;
    ctx.fillText(hoveredMeta.displayName, cx, cy + outerR * 0.1);
  }
}

export function paletteHitTest(x, y, canvas, unlockedChapters) {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const outerR = Math.min(cx, cy) * 0.78;
  const innerR = outerR * 0.32;

  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < innerR || dist > outerR) {
    return { sliceIndex: -1, chapterId: null };
  }

  let angle = Math.atan2(dy, dx) - START_ANGLE;
  angle = ((angle % TWO_PI) + TWO_PI) % TWO_PI;

  const sliceIndex = Math.min(Math.floor(angle / SLICE_ARC), SLICE_COUNT - 1);
  const chapterId = CHAPTER_ORDER[sliceIndex];
  const unlocked = unlockedChapters.includes(chapterId);

  return {
    sliceIndex,
    chapterId: unlocked ? chapterId : null,
  };
}

function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  r = Math.min(255, Math.round(r + (255 - r) * amount));
  g = Math.min(255, Math.round(g + (255 - g) * amount));
  b = Math.min(255, Math.round(b + (255 - b) * amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
