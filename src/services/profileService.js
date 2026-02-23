import { getBaseSeed } from "./seedService.js";
import { getNextChapter } from "../core/chapters.js";

const PROFILE_KEY = "cg_profile";

function generateUserId() {
  return "u_" + Math.random().toString(36).slice(2, 10);
}

function defaultProfile() {
  return {
    userId: generateUserId(),
    baseSeed: getBaseSeed(),
    unlockedChapters: ["red"],
    completedChapters: {},
    completedStages: {},
    bestScores: {},
    carryColors: {},
    lastPlayed: null,
  };
}

function normalizeProfile(p) {
  const d = defaultProfile();
  const out = { ...d, ...(p && typeof p === "object" ? p : {}) };

  out.unlockedChapters = Array.isArray(out.unlockedChapters)
    ? out.unlockedChapters
    : ["red"];

  out.completedChapters =
    out.completedChapters && typeof out.completedChapters === "object"
      ? out.completedChapters
      : {};

  out.completedStages =
    out.completedStages && typeof out.completedStages === "object"
      ? out.completedStages
      : {};

  out.bestScores =
    out.bestScores && typeof out.bestScores === "object" ? out.bestScores : {};

  out.carryColors =
    out.carryColors && typeof out.carryColors === "object"
      ? out.carryColors
      : {};

  if (!out.userId) out.userId = d.userId;
  if (!Number.isFinite(out.baseSeed)) out.baseSeed = d.baseSeed;

  return out;
}

export function loadProfile() {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      const profile = normalizeProfile(parsed);
      saveProfile(profile);
      return profile;
    } catch (_) {}
  }
  const profile = defaultProfile();
  saveProfile(profile);
  return profile;
}

export function saveProfile(profile) {
  profile.lastPlayed = Date.now();
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function saveProgress({
  chapterId,
  stageIndex,
  carryColor,
  movesCount,
  durationMs,
}) {
  const profile = normalizeProfile(loadProfile());

  const key = `${chapterId}:${stageIndex}`;
  profile.completedStages[key] = true;
  profile.carryColors[chapterId] = carryColor;

  const prev = profile.bestScores[key];
  if (
    !prev ||
    movesCount < prev.movesCount ||
    (movesCount === prev.movesCount && durationMs < prev.durationMs)
  ) {
    profile.bestScores[key] = { movesCount, durationMs };
  }

  saveProfile(profile);
}

export function markChapterComplete(chapterId) {
  const profile = normalizeProfile(loadProfile());
  profile.completedChapters[chapterId] = true;

  const next = getNextChapter(chapterId);
  if (next && !profile.unlockedChapters.includes(next)) {
    profile.unlockedChapters.push(next);
  }

  saveProfile(profile);
  return profile;
}
