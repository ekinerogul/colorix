const SEED_KEY = "cg_baseSeed";

export function getBaseSeed() {
  let raw = localStorage.getItem(SEED_KEY);
  if (!raw) {
    raw = String(Math.floor(Math.random() * 0x7fffffff));
    localStorage.setItem(SEED_KEY, raw);
  }
  return parseInt(raw, 10);
}
