const RUNS_KEY = "cg_runs";
const MAX_RUNS = 500;

export function recordRun(run) {
  let runs = [];
  try {
    runs = JSON.parse(localStorage.getItem(RUNS_KEY) || "[]");
  } catch (_) {}
  runs.push({ ...run, timestamp: Date.now() });
  if (runs.length > MAX_RUNS) runs = runs.slice(-MAX_RUNS);
  localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
}

