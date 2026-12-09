// Traced from the supplied blue unit. Coordinates are schematic centimetres.
const scale = 100 / 53.2;
const point = ([x, y]) => ({ x: +(scale * (x - 35)).toFixed(2), y: +(scale * (y - 36)).toFixed(2) });
export function createRoom78() {
  return {
    shape: "polygon",
    width: 986.84,
    length: 1159.77,
    height: null,
    area: 78.85,
    outline: [
      [35, 47],
      [268, 47],
      [268, 36],
      [560, 36],
      [560, 653],
      [248, 653],
      [248, 368],
      [229, 368],
      [229, 209],
      [35, 209],
    ].map(point),
    openings: [
      { id: "entrance", kind: "entrance", x1: 0, y1: 67.67, x2: 0, y2: 186.09 },
      { id: "window", kind: "window", x1: 445.49, y1: 1159.77, x2: 894.74, y2: 1159.77 },
    ],
    zones: [
      {
        id: "visitors",
        name: "Клиентская зона",
        x: 20,
        y: 30,
        width: 320,
        depth: 270,
        color: "#f2eee8",
        labelX: 170,
        labelY: 267,
      },
    ],
    notes:
      "Голубое помещение №2, 78,85 м² по исходному плану. Контур перенесён с изображения. Кухня и санузел у стояков со стороны входа; кладовка справа по разметке. Границы внутренних помещений предварительные.",
  };
}
export function createFixtures78() {
  const fixture = (id, name, x, y, width, depth, kind = "partition", extra = {}) => ({
    id,
    name,
    x,
    y,
    width,
    depth,
    kind,
    rotation: 0,
    locked: true,
    estimated: true,
    ...extra,
  });
  const columns = [
    [222, 0, 47, 47],
    [222, 322, 47, 46],
    [222, 614, 47, 60],
    [523, 332, 51, 25],
    [554, 9, 20, 323],
    [554, 356, 20, 318],
  ].map(([x, y, w, h], i) => {
    const p = point([x, y]);
    return fixture(
      "column-" + i,
      "Колонна / выступ",
      p.x,
      p.y,
      +(w * scale).toFixed(2),
      +(h * scale).toFixed(2),
      "column",
    );
  });
  return [
    ...columns,
    fixture("pipes", "Стояки", 371, 507, 20, 29, "pipes"),
    fixture("radiator", "Радиатор под окном", 610, 1139, 180, 13, "radiator"),
    // Перегородки ученица рисует сама (09.12.2026).
  ];
}
