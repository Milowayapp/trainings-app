export const TARGET = 12;

// Vorschlag nach einer Einheit: Gewicht erhöhen (bzw. Unterstützung senken), sobald 12 erreicht sind.
export function nextWeight(ex, sets, rule = "one") {
  const done = sets.filter(s => s.done);
  if (!done.length) return { weight: ex.weight, up: false };
  // Maßgeblich ist das zuletzt höchste Gewicht (bei Unterstützung: das niedrigste)
  const used = (ex.type === "a" ? Math.min : Math.max)(...done.map(s => s.w));
  const atUsed = done.filter(s => s.w === used);
  const hit = rule === "all"
    ? done.length >= 3 && done.every(s => s.r >= TARGET && s.w === used)
    : atUsed.some(s => s.r >= TARGET);
  if (!hit) return { weight: used, up: false };
  const w = ex.type === "a" ? Math.max(0, used - ex.step) : used + ex.step;
  return { weight: Math.round(w * 100) / 100, up: true };
}

export function due(ex, rule = "one") {
  if (ex.max == null) return false;
  return rule === "all" ? ex.min >= TARGET : ex.max >= TARGET;
}
