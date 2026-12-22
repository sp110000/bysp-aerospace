const Balance = (() => {
  const axes = ["x", "y", "z"];
  function valid(s) {
    return (
      !!s &&
      Number.isFinite(s.width) &&
      s.width >= 10 &&
      s.width <= 50000 &&
      Array.isArray(s.parts) &&
      s.parts.length <= 200 &&
      s.parts.every(
        (r) =>
          r &&
          typeof r.name === "string" &&
          r.name.trim().length > 0 &&
          r.name.length <= 80 &&
          Number.isFinite(r.g) &&
          r.g > 0 &&
          r.g <= 1e6 &&
          axes.every((k) => Number.isFinite(r[k]) && Math.abs(r[k]) <= 50000),
      )
    );
  }
  function solve(s, bounds) {
    if (!valid(s)) throw Error("Medidas o masas inválidas");
    const factor = s.width / (bounds[3] - bounds[0]),
      size = axes.map((_, i) => (bounds[i + 3] - bounds[i]) * factor);
    const total = s.parts.reduce((v, r) => v + r.g, 0);
    const center = total
      ? axes.map((k) => s.parts.reduce((v, r) => v + r.g * r[k], 0) / total)
      : null;
    const outside = s.parts.flatMap((r, j) =>
      axes.some((k, i) => Math.abs(r[k]) > size[i] / 2 + 1e-7) ? [j] : [],
    );
    return { size, total, center, outside };
  }
  return { valid, solve, axes };
})();
if (typeof module === "object") module.exports = Balance;
