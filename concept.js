// Visual styling only. Never modify project geometry or the manufacturing bundle.
function conceptScene(design, family, finish) {
  const [shell, trim, glow] = [
    ["#dce6f2", "#207df4", "#65efff"],
    ["#53647a", "#19d7c8", "#b1fff2"],
    ["#ced1d7", "#f36527", "#ffd491"],
    ["#f4f7fb", "#d41429", "#8ba7bc"],
  ][finish];
  const co = finish === 3;
  const dark = "#384a62",
    glass = "#132940",
    wing = family === 2 || family === 5,
    heli = family === 1;
  const colors = wing
    ? [dark, shell, shell, dark, shell, trim, dark, dark]
    : heli
      ? [shell, dark, dark, trim]
      : [dark, shell, dark, dark, trim];
  const objects = design.items
    .filter((obj) => !heli || obj.id !== "01")
    .map((obj) => {
      let color = colors[Number(obj.id) - 1] || dark;
      if (obj.id === "buy") {
        color =
          {
            "#db9653": trim,
            "#f4a853": trim,
            "#d9ecff": shell,
            "#deeaff": shell,
            "#4fafff": "#526886",
            "#8097b7": "#465770",
            "#91c1ed": "#51647a",
            "#4caaff": "#465770",
          }[obj.color] || dark;
      }
      const stripe = wing
        ? ["02", "03"].includes(obj.id)
        : !heli && obj.id === "02";
      return {
        ...obj,
        color,
        alloy: co && (stripe || obj.id === "04"),
        ink:
          co && wing && stripe
            ? Colombia.wing(obj.id === "02" ? -1 : 1)
            : co && stripe
              ? Colombia.arm(obj)
              : null,
        metal: true,
        stripe: stripe ? trim : null,
        wing,
      };
    });
  // Interpolated facets for the illustration in the concept view.
  const [width, length, base, high, sides] = {
    1: [29, 80, 8, 26, 12],
    2: [26, 85, 11, 31, 10],
    5: [31, 82, 12, 32, 8],
    3: [52, 63, 8, 40, 6],
    4: [56, 65, 8, 40, 8],
    6: [60, 62, 8, 39, 12],
    8: [62, 64, 8, 41, 16],
  }[family];
  const groups = new Map();
  function surface(c, ...faces) {
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(...faces);
  }
  const stations =
    heli || wing
      ? [
          [-1, 0.14, 0.2],
          [-0.89, 0.65, 0.76],
          [-0.66, 0.91, 1],
          [-0.61, 0.94, 1.03],
          [-0.14, 1, 1.04],
          [0.08, 0.97, 0.96],
          [0.15, 0.95, 0.91],
          [0.57, 0.66, 0.64],
          [1, 0.18, 0.22],
        ]
      : [
          [-1, 0.26, 0.27],
          [-0.89, 0.61, 0.58],
          [-0.63, 0.84, 0.83],
          [-0.58, 0.86, 0.9],
          [-0.31, 0.97, 1.07],
          [0.28, 1, 1.08],
          [0.34, 0.97, 1.04],
          [0.73, 0.77, 0.77],
          [1, 0.35, 0.25],
        ];
  const rings = stations.map(([y, w, h]) =>
    Array.from({ length: sides }, (_, j) => {
      const a = ((j - 0.5) * Math.PI * 2) / sides;
      return [
        width * w * Math.cos(a),
        length * y,
        base + high * h * Math.sin(a),
      ];
    }),
  );
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i],
      B = rings[i + 1];
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides,
        up = Math.sin((j * 2 * Math.PI) / sides),
        side = Math.abs(Math.cos((j * 2 * Math.PI) / sides));
      let c = up < -0.1 ? dark : shell;
      if (i < 3) c = up < -0.1 ? dark : glass;
      if (i === 1 && side > 0.48 && up >= -0.01) c = glow;
      if (i === 2 && up >= -0.01) c = trim;
      if (i === 3 && up > 0.4) c = glass;
      if (i >= 4 && side > 0.95) c = i === 5 ? glow : dark;
      if (i >= 4 && side < 0.32 && up > 0.4) c = trim;
      if (i === 7 && up > 0.2) c = dark;
      if (co && i >= 4 && up > 0.25) c = shell;
      if (co && i >= 4 && side > 0.6 && up < 0.65) c = trim;
      if (co && heli && i >= 4 && side > 0.6 && up >= -0.1) c = "#dae0ea";
      surface(c, [A[j], B[j], B[k]], [A[j], B[k], A[k]]);
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    const A = rings[0],
      B = rings.at(-1);
    surface(glass, [A[0], A[j], A[j + 1]], [B[0], B[j + 1], B[j]]);
  }
  for (const [color, f] of groups)
    objects.push({
      color,
      f,
      explode: 0,
      metal: true,
      ink:
        co && heli && color === "#dae0ea"
          ? Colombia.side()
          : co && !heli && color === shell
            ? Colombia.core(width, length)
            : null,
      alloy: co && color === dark,
    });
  return objects;
}
