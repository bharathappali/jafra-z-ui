/** Sticky top-N subsystems across windows (3-window hold). */

const HOLD = 3;
const history = new Map(); // id -> { rank, hold }

export function stickyTop(groups = [], n = 4) {
  const scored = groups
    .filter((g) => g && g.state && g.state !== 'ok' && g.state !== 'unavailable')
    .map((g, i) => ({
      g,
      score: (g.state === 'critical' ? 1000 : 100) + (g.vs_normal || 0) * 10 - i,
    }))
    .sort((a, b) => b.score - a.score);

  const next = [];
  const seen = new Set();

  for (const [id, h] of [...history.entries()]) {
    if (h.hold > 0) {
      const g = groups.find((x) => (x.id || x.name) === id);
      if (g) { next.push(g); seen.add(id); h.hold -= 1; }
      else history.delete(id);
    } else history.delete(id);
  }

  for (const { g } of scored) {
    if (next.length >= n) break;
    const id = g.id || g.name;
    if (seen.has(id)) continue;
    next.push(g);
    seen.add(id);
    history.set(id, { rank: next.length, hold: HOLD });
  }

  return next.slice(0, n);
}

export function rankReset() {
  history.clear();
}
