// Расстояния от выбранного предмета до ближайших стен и соседей, в сантиметрах.
import { getItem, worldPlacement, corners } from "./model.js?v=20261209-7";

const RAY_CAP = 2000;

function polygonOf(room) {
  return (
    room.outline || [
      { x: 0, y: 0 },
      { x: room.width, y: 0 },
      { x: room.width, y: room.length },
      { x: 0, y: room.length },
    ]
  );
}

// Стороны прямоугольника с внешними нормалями: верх, право, низ, лево (в собственных осях предмета).
export function sidesOf(rect) {
  const c = corners(rect),
    a = ((rect.rotation || 0) * Math.PI) / 180,
    rot = (x, y) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });
  return [
    { key: "top", a: c[0], b: c[1], n: rot(0, -1), len: rect.width },
    { key: "right", a: c[1], b: c[2], n: rot(1, 0), len: rect.depth },
    { key: "bottom", a: c[2], b: c[3], n: rot(0, 1), len: rect.width },
    { key: "left", a: c[3], b: c[0], n: rot(-1, 0), len: rect.depth },
  ];
}

function rectSegments(rect) {
  const c = corners(rect);
  return c.map((p, i) => ({ a: p, b: c[(i + 1) % 4] }));
}

function obstacleSegments(state, exclude) {
  const segs = [],
    poly = polygonOf(state.room);
  poly.forEach((p, i) => segs.push({ a: p, b: poly[(i + 1) % poly.length] }));
  for (const f of state.fixtures || [])
    if (f.kind !== "door")
      segs.push(...rectSegments({ x: f.x, y: f.y, width: f.width, depth: f.depth, rotation: f.rotation || 0 }));
  for (const p of state.placements) {
    if (p.parentId || exclude.has(p.id)) continue;
    const r = worldPlacement(state, p);
    if (r) segs.push(...rectSegments(r));
  }
  return segs;
}

function ray(o, d, segs) {
  let best = RAY_CAP;
  for (const s of segs) {
    const ex = s.b.x - s.a.x,
      ey = s.b.y - s.a.y,
      den = d.x * ey - d.y * ex;
    if (Math.abs(den) < 1e-9) continue;
    const wx = s.a.x - o.x,
      wy = s.a.y - o.y,
      t = (wx * ey - wy * ex) / den,
      u = (wx * d.y - wy * d.x) / den;
    if (t > 0.01 && u >= -1e-6 && u <= 1 + 1e-6 && t < best) best = t;
  }
  return best;
}

// Для каждой стороны: сколько свободно до ближайшего препятствия и откуда куда вести размерную линию.
export function clearAround(state, placement) {
  const item = getItem(state, placement),
    rect = worldPlacement(state, placement);
  if (!item || !rect) return [];
  const own = new Set([placement.id, ...state.placements.filter((x) => x.parentId === placement.id).map((x) => x.id)]);
  const segs = obstacleSegments(state, own);
  return sidesOf(rect).map((s) => {
    const from = { x: (s.a.x + s.b.x) / 2 + s.n.x * 0.5, y: (s.a.y + s.b.y) / 2 + s.n.y * 0.5 },
      t = ray(from, s.n, segs);
    return {
      ...s,
      dist: t >= RAY_CAP ? null : Math.max(0, t + 0.5),
      from,
      to: { x: from.x + s.n.x * t, y: from.y + s.n.y * t },
    };
  });
}
