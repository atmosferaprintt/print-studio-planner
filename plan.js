import {
  getItem,
  worldPlacement,
  corners,
  rotatePoint,
  diagnostics,
  clone,
  round,
  clamp,
  escapeHTML as esc,
  cm,
  sizeText,
  resizeKeepingCorner,
  partitionEnds,
  partitionFromLine,
} from "./model.js?v=20261209-5";
import { equipmentDrawing } from "./icons.js?v=20261209-5";
import { clearAround } from "./clearance.js?v=20261209-5";

function insidePoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j],
      b = poly[i];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

// Длины стен снаружи контура, в сантиметрах.
function wallDimensions(points, openings, k) {
  const nearSeg = (pt, a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      t = clamp(((pt.x - a.x) * dx + (pt.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(a.x + dx * t - pt.x, a.y + dy * t - pt.y) < 1;
  };
  return points
    .map((a, i) => {
      const b = points[(i + 1) % points.length],
        dx = b.x - a.x,
        dy = b.y - a.y,
        len = Math.hypot(dx, dy);
      if (len < 40) return "";
      let n = { x: dy / len, y: -dx / len };
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
      if (insidePoly(points, mx + n.x * 4, my + n.y * 4)) n = { x: -n.x, y: -n.y };
      const opening = (openings || []).some(
        (o) => nearSeg({ x: o.x1, y: o.y1 }, a, b) && nearSeg({ x: o.x2, y: o.y2 }, a, b),
      );
      const off = opening ? 82 : 44,
        A = { x: a.x + n.x * off, y: a.y + n.y * off },
        B = { x: b.x + n.x * off, y: b.y + n.y * off },
        vertical = Math.abs(dy) > Math.abs(dx),
        lx = mx + n.x * (off + 9 * k),
        ly = my + n.y * (off + 9 * k);
      return `<g class="wall-dim"><path class="wall-dim-ext" d="M${a.x + n.x * 10} ${a.y + n.y * 10}L${a.x + n.x * (off + 8)} ${a.y + n.y * (off + 8)}M${b.x + n.x * 10} ${b.y + n.y * 10}L${b.x + n.x * (off + 8)} ${b.y + n.y * (off + 8)}"/><path d="M${A.x} ${A.y}L${B.x} ${B.y}M${A.x - 6} ${A.y + 6}l12 -12M${B.x - 6} ${B.y + 6}l12 -12"/><text class="wall-dim-label" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" style="font-size:${11.5 * k}px"${vertical ? ` transform="rotate(-90 ${lx} ${ly})"` : ""}>${Math.round(len)}</text></g>`;
    })
    .join("");
}

// Выбранный предмет: расстояния до стен и соседей и квадратики для изменения размера.
function fixtureOverlay(f, k) {
  if (!["partition", "door"].includes(f.kind)) return "";
  const rot = f.rotation || 0,
    cx = f.x + f.width / 2,
    cy = f.y + f.depth / 2,
    n = rotatePoint(0, -1, rot),
    off = f.depth / 2 + 9 * k,
    lx = cx + n.x * off,
    ly = cy + n.y * off,
    // Подпись вдоль перегородки, но никогда вверх ногами.
    norm = ((rot % 360) + 360) % 360,
    angle = norm > 90 && norm <= 270 ? norm - 180 : norm > 270 ? norm - 360 : norm;
  let out = `<text class="guide-label" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" style="font-size:${11.5 * k}px" transform="rotate(${angle} ${lx} ${ly})">${Math.round(f.width)}</text>`;
  if (!f.locked) {
    const q = rotatePoint(f.width / 2, 0, rot),
      hx = cx + q.x,
      hy = cy + q.y,
      hs = 10 * k;
    out += `<g class="resize-handle handle-e" data-handle="e" data-for="${esc(f.id)}"><title>Потяните, чтобы изменить длину</title><circle cx="${hx}" cy="${hy}" r="${hs * 1.7}" fill="transparent"/><rect x="${hx - hs / 2}" y="${hy - hs / 2}" width="${hs}" height="${hs}" rx="${hs * 0.25}" transform="rotate(${rot} ${hx} ${hy})"/></g>`;
  }
  return { under: "", over: `<g class="selection-overlay">${out}</g>` };
}

// Рисуемая перегородка: контур, длина, точки на концах.
function draftOverlay(draft, k) {
  if (!draft) return "";
  const f = partitionFromLine(draft.a, draft.b),
    cs = corners(f),
    len = Math.round(f.width),
    mx = (draft.a.x + draft.b.x) / 2,
    my = (draft.a.y + draft.b.y) / 2,
    n = rotatePoint(0, -1, f.rotation),
    lx = mx + n.x * (f.depth / 2 + 12 * k),
    ly = my + n.y * (f.depth / 2 + 12 * k);
  return `<g class="draft"><polygon class="draft-partition" points="${cs.map((c) => `${c.x},${c.y}`).join(" ")}"/><circle cx="${draft.a.x}" cy="${draft.a.y}" r="${3.5 * k}"/><circle cx="${draft.b.x}" cy="${draft.b.y}" r="${3.5 * k}"/>${len > 10 ? `<text class="draft-label" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central" style="font-size:${13 * k}px">${len} см</text>` : ""}</g>`;
}

function selectionOverlay(state, selectedId, k) {
  const fx = state.fixtures.find((x) => x.id === selectedId);
  if (fx) return fixtureOverlay(fx, k);
  const p = state.placements.find((x) => x.id === selectedId);
  if (!p || p.parentId) return "";
  const item = getItem(state, p),
    r = worldPlacement(state, p);
  if (!item || !r) return { under: "", over: "" };
  let under = "",
    out = "";
  for (const s of clearAround(state, p)) {
    if (s.dist === null || s.dist < 1 || s.dist > 900) continue;
    // Подпись предмета стоит под ним, поэтому цифру нижней линии уводим ближе к соседу.
    const t = s.n.y > 0.7 ? 0.74 : 0.5,
      mx = s.from.x + (s.to.x - s.from.x) * t,
      my = s.from.y + (s.to.y - s.from.y) * t,
      vertical = Math.abs(s.n.y) > Math.abs(s.n.x),
      lx = mx + (vertical ? 5 * k : 0),
      ly = my + (vertical ? 0 : -8 * k),
      tick = 5 * k;
    under += `<g class="guide"><path d="M${s.from.x} ${s.from.y}L${s.to.x} ${s.to.y}M${s.to.x - s.n.y * tick} ${s.to.y + s.n.x * tick}L${s.to.x + s.n.y * tick} ${s.to.y - s.n.x * tick}"/></g>`;
    out += `<text class="guide-label" x="${lx}" y="${ly}" text-anchor="${vertical ? "start" : "middle"}" dominant-baseline="central" style="font-size:${11.5 * k}px">${Math.round(s.dist)}</text>`;
  }
  if (!p.locked) {
    const cx = r.x + r.width / 2,
      cy = r.y + r.depth / 2,
      hs = 10 * k;
    for (const [key, u, v] of [
      ["e", r.width / 2, 0],
      ["s", 0, r.depth / 2],
      ["se", r.width / 2, r.depth / 2],
    ]) {
      const q = rotatePoint(u, v, r.rotation || 0),
        hx = cx + q.x,
        hy = cy + q.y;
      out += `<g class="resize-handle handle-${key}" data-handle="${key}" data-for="${esc(p.id)}"><title>Потяните, чтобы изменить ${key === "e" ? "ширину" : key === "s" ? "глубину" : "размер"}</title><circle cx="${hx}" cy="${hy}" r="${hs * 1.7}" fill="transparent"/><rect x="${hx - hs / 2}" y="${hy - hs / 2}" width="${hs}" height="${hs}" rx="${hs * 0.25}" transform="rotate(${r.rotation || 0} ${hx} ${hy})"/></g>`;
    }
  }
  return { under: `<g class="selection-guides">${under}</g>`, over: `<g class="selection-overlay">${out}</g>` };
}
function dimension(x1, y1, x2, y2, label, estimated = false) {
  return `<g class="dimension ${estimated ? "estimated" : ""}"><path d="M${x1} ${y1}L${x2} ${y2}"/><path d="M${x1 - 4} ${y1 - 4}l8 8M${x2 - 4} ${y2 - 4}l8 8"/><text class="dimension-label" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 9}" text-anchor="middle"${x1 === x2 ? ` transform="rotate(-90 ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 9})"` : ""}>${esc(label)}</text></g>`;
}
export function planSVG(state, selected, options = {}) {
  const r = state.room,
    w = r.width,
    h = r.length,
    zoom = options.zoom || 1;
  const dims = options.dims !== false,
    margin = dims ? 270 : 180,
    k = 1 / (options.unitPx || 0.52),
    sizeFont = 10 * k,
    nameFont = 11 * k,
    fits = (text, along, across, fs) => text.length * fs * 0.6 <= along * 0.92 && fs * 1.15 <= across;
  const vw = (w + margin) / zoom,
    vh = (h + margin - 10) / zoom,
    vx = (w - vw) / 2 + (options.panX || 0),
    vy = (h - vh) / 2 + (options.panY || 0);
  const points = r.outline || [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const contour = points.map((p) => `${p.x},${p.y}`).join(" "),
    bad = new Set(diagnostics(state).map((x) => x.id));
  const zones = (r.zones || [])
    .map(
      (z) =>
        `<g><rect x="${z.x}" y="${z.y}" width="${z.width}" height="${z.depth}" fill="${z.color}"/><text x="${z.labelX}" y="${z.labelY}" text-anchor="middle" class="zone-label" style="font-size:${11 * k}px">${esc(z.name)}</text></g>`,
    )
    .join("");
  const fixtures = state.fixtures
    .map((f) => {
      let drawing;
      if (f.kind === "door")
        // Белая полоса проёма прячет перегородку под дверью.
        drawing = `<rect x="0" y="-1" width="${f.width}" height="${f.depth + 2}" fill="#fff"/><path d="M0 0v${f.width}A${f.width} ${f.width} 0 0 0 ${f.width} 0" fill="none" stroke="#9b8590" stroke-width="2" stroke-dasharray="6 4"/><path d="M0 0v${f.width}" stroke="#745665" stroke-width="4"/>`;
      else
        drawing = `<rect width="${f.width}" height="${f.depth}" rx="${f.kind === "partition" ? 0 : 2}" fill="${f.kind === "partition" ? "#826477" : f.kind === "radiator" ? "#e7ded0" : "#b8bdc2"}" stroke="${f.kind === "partition" ? "#745665" : "#9ba4ad"}"/>${f.kind === "radiator" ? Array.from({ length: Math.floor(Math.max(f.width, f.depth) / 8) }, (_, i) => (f.width > f.depth ? `<path d="M${i * 8 + 4} 2v${f.depth - 4}" stroke="#baa77f"/>` : `<path d="M2 ${i * 8 + 4}h${f.width - 4}" stroke="#baa77f"/>`)).join("") : f.kind === "pipes" ? `<circle cx="${f.width * 0.35}" cy="${f.depth * 0.3}" r="5" fill="#fafafa" stroke="#8ea5b6"/><circle cx="${f.width * 0.65}" cy="${f.depth * 0.65}" r="4" fill="#fafafa" stroke="#8ea5b6"/>` : ""}`;
      return `<g class="fixture ${selected === f.id ? "selected" : ""}" data-fixture="${esc(f.id)}" transform="translate(${f.x + f.width / 2} ${f.y + f.depth / 2}) rotate(${f.rotation || 0}) translate(${-f.width / 2} ${-f.depth / 2})"><title>${esc(f.name)}</title><rect class="outline" x="-3" y="-3" width="${f.width + 6}" height="${f.depth + 6}" fill="transparent" stroke="transparent"/>${drawing}</g>`;
    })
    .join("");
  const placements = [...state.placements]
    .sort((a, b) => Number(!!a.parentId) - Number(!!b.parentId))
    .map((p) => {
      const item = getItem(state, p),
        g = worldPlacement(state, p);
      if (!item || !g) return "";
      const cc = corners(g),
        labelX = g.x + item.width / 2,
        labelY = item.labelInside ? g.y + item.depth / 2 : Math.max(...cc.map((c) => c.y)) + 4 * k + nameFont;
      const angle = item.labelInside ? (g.rotation + (item.depth > item.width ? 90 : 0)) % 180 || 0 : 0;
      const shown = !p.parentId && !item.hideLabel && item.kind !== "chair",
        size = sizeText(item.width, item.depth),
        name = esc(item.shortName || (item.name.length > 23 ? item.name.slice(0, 21) + "…" : item.name));
      let label = shown
        ? `<text class="object-label" text-anchor="middle" x="${labelX}" y="${labelY}"${item.labelInside ? ` dominant-baseline="central" transform="rotate(${angle === 90 ? -90 : angle} ${labelX} ${labelY})" style="font-size:${nameFont}px;paint-order:stroke;stroke:#fff;stroke-width:6;stroke-linejoin:round"` : ` style="font-size:${nameFont}px"`}>${name}</text>`
        : "";
      if (item.labelInside)
        label += label.replace(";paint-order:stroke;stroke:#fff;stroke-width:6;stroke-linejoin:round", "");
      if (dims && !p.parentId) {
        const style = ` style="font-size:${sizeFont}px"`;
        if (shown && !item.labelInside)
          label += `<text class="size-label" text-anchor="middle" x="${labelX}" y="${labelY + 3 + sizeFont}"${style}>${size}</text>`;
        else if (shown) {
          // Длинная подпись внутри: размер второй строкой.
          label += `<text class="size-label" text-anchor="middle" dominant-baseline="central" x="${labelX}" y="${labelY + nameFont * 1.25}"${style} transform="rotate(${angle === 90 ? -90 : angle} ${labelX} ${labelY})">${size}</text>`;
        } else {
          const sx = g.x + item.width / 2,
            sy = g.y + item.depth / 2,
            upright = (item.depth > item.width * 1.2) !== (Math.round((g.rotation || 0) / 90) % 2 === 1),
            wv = Math.round((g.rotation || 0) / 90) % 2 ? item.depth : item.width,
            hv = Math.round((g.rotation || 0) / 90) % 2 ? item.width : item.depth;
          if (fits(size, upright ? hv : wv, upright ? wv : hv, sizeFont) || selected === p.id)
            label += `<text class="size-label inside" text-anchor="middle" dominant-baseline="central" x="${sx}" y="${sy}"${style}${upright ? ` transform="rotate(-90 ${sx} ${sy})"` : ""}>${size}</text>`;
        }
      }
      return `<g class="plan-object ${selected === p.id ? "selected" : ""} ${p.locked ? "locked" : ""} ${bad.has(p.id) ? "collision" : ""}" data-placement="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(item.name)}: ${cm(g.x)}, ${cm(g.y)} см"><title>${esc(item.name)} · ${cm(item.width)} × ${cm(item.depth)} см${p.parentId ? " · на столе" : ""}</title><g transform="translate(${g.x + item.width / 2} ${g.y + item.depth / 2}) rotate(${g.rotation}) translate(${-item.width / 2} ${-item.depth / 2})"><rect class="outline" x="-3" y="-3" width="${item.width + 6}" height="${item.depth + 6}" rx="5" fill="transparent" stroke="transparent" stroke-width="2"/>${equipmentDrawing(item.kind, item.width, item.depth)}</g>${label}</g>`;
    })
    .join("");
  const openings = r.outline
    ? (r.openings || [])
        .map((o) =>
          o.kind === "window"
            ? `<path d="M${o.x1} ${o.y1}L${o.x2} ${o.y2}" stroke="#fff" stroke-width="14"/><path d="M${o.x1} ${o.y1 - 4}H${o.x2}M${o.x1} ${o.y1 + 4}H${o.x2}" fill="none" stroke="#8facbd" stroke-width="3"/><text x="${(o.x1 + o.x2) / 2}" y="${o.y1 + 44}" text-anchor="middle" class="opening-label">Окно · радиатор</text>`
            : `<path d="M${o.x1} ${o.y1}L${o.x2} ${o.y2}" stroke="#fff" stroke-width="15"/><path d="M${o.x1} ${o.y1}l-47 30M${o.x2} ${o.y2}l-47 -30" fill="none" stroke="#61717a" stroke-width="3"/><text x="${o.x1 - 28}" y="${(o.y1 + o.y2) / 2 + 7}" text-anchor="end" class="opening-label">Вход</text>`,
        )
        .join("")
    : (() => {
        const doorX = w - r.pipesDepth - r.pier - r.mainDoor;
        return `<path d="M${doorX} ${h}h${r.mainDoor}M0 ${r.sideWall}v${r.sideDoor}" stroke="#fff" stroke-width="12"/><text x="${doorX + r.mainDoor / 2}" y="${h + 36}" text-anchor="middle" class="opening-label">Вход</text>`;
      })();
  const sel = selectionOverlay(state, selected, k) || { under: "", over: "" };
  return `<svg class="floorplan" viewBox="${vx} ${vy} ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg" aria-label="Г-образный план помещения. Мебель и оборудование можно перемещать." role="img"><defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#cfd8da" stroke-width=".45"/></pattern><clipPath id="room-clip"><polygon points="${contour}"/></clipPath></defs><polygon points="${contour}" fill="#fff"/><g clip-path="url(#room-clip)">${zones}${options.grid !== false ? `<rect width="${w}" height="${h}" fill="url(#grid)"/>` : ""}</g><polygon class="wall" points="${contour}"/>${dims ? wallDimensions(points, r.outline ? r.openings : [], k) : ""}${openings}${fixtures}${sel.under}${placements}${sel.over}${draftOverlay(options.draft, k)}</svg>`;
}

export class PlanController {
  constructor(container, getState, getSelected, onSelect, onCommit, onLive, options, hooks = {}) {
    Object.assign(this, { container, getState, getSelected, onSelect, onCommit, onLive, options, hooks });
    this.drag = null;
    this.down = this.pointerDown.bind(this);
    this.move = this.pointerMove.bind(this);
    this.up = this.pointerUp.bind(this);
    container.addEventListener("pointerdown", this.down);
    container.addEventListener("pointermove", this.move);
    container.addEventListener("pointerup", this.up);
    container.addEventListener("pointercancel", this.up);
  }
  destroy() {
    this.container.removeEventListener("pointerdown", this.down);
    this.container.removeEventListener("pointermove", this.move);
    this.container.removeEventListener("pointerup", this.up);
    this.container.removeEventListener("pointercancel", this.up);
  }
  point(event) {
    const svg = this.container.querySelector("svg");
    if (!svg) return { x: 0, y: 0 };
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  // Привязка точки при рисовании: концы перегородок и углы стен, затем углы 45°, затем стены, затем сетка 5 см.
  snap(q, anchor) {
    const state = this.getState(),
      o = this.options(),
      k = 1 / (o.unitPx || 0.52),
      tol = 14 * k,
      poly = state.room.outline || [
        { x: 0, y: 0 },
        { x: state.room.width, y: 0 },
        { x: state.room.width, y: state.room.length },
        { x: 0, y: state.room.length },
      ],
      targets = [...poly];
    for (const f of state.fixtures) if (f.kind === "partition") targets.push(...partitionEnds(f));
    let best = null,
      bd = tol;
    for (const t of targets) {
      const d = Math.hypot(t.x - q.x, t.y - q.y);
      if (d < bd) [best, bd] = [t, d];
    }
    if (best) return { x: round(best.x), y: round(best.y) };
    const edges = poly.map((a, i) => [a, poly[(i + 1) % poly.length]]);
    const toEdge = (p) => {
      for (const [a, b] of edges) {
        const dx = b.x - a.x,
          dy = b.y - a.y,
          t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1),
          c = { x: a.x + dx * t, y: a.y + dy * t };
        if (Math.hypot(c.x - p.x, c.y - p.y) < tol) return { a, b, c };
      }
      return null;
    };
    if (anchor) {
      const dx = q.x - anchor.x,
        dy = q.y - anchor.y,
        len = Math.hypot(dx, dy),
        ang = Math.atan2(dy, dx),
        near = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
      if (len > 0 && Math.abs(ang - near) < (8 * Math.PI) / 180) {
        const ux = Math.cos(near),
          uy = Math.sin(near),
          L = o.snap ? Math.round(len / 5) * 5 : len,
          c = { x: anchor.x + ux * L, y: anchor.y + uy * L },
          hit = toEdge(c);
        if (hit) {
          // Доводим ровную перегородку точно до стены.
          const ex = hit.b.x - hit.a.x,
            ey = hit.b.y - hit.a.y,
            den = ux * ey - uy * ex;
          if (Math.abs(den) > 1e-6) {
            const t = ((hit.a.x - anchor.x) * ey - (hit.a.y - anchor.y) * ex) / den;
            if (t > 0) return { x: round(anchor.x + ux * t), y: round(anchor.y + uy * t) };
          }
        }
        return { x: round(c.x), y: round(c.y) };
      }
    }
    const hit = toEdge(q);
    if (hit) return { x: round(hit.c.x), y: round(hit.c.y) };
    const step = o.snap ? 5 : 1;
    return { x: Math.round(q.x / step) * step, y: Math.round(q.y / step) * step };
  }
  pointerDown(e) {
    if (e.button !== 0) return;
    const tool = this.options().tool;
    if (tool === "partition") {
      e.preventDefault();
      const a = this.snap(this.point(e), null);
      this.drag = { mode: "draw", a, b: a };
      this.container.setPointerCapture(e.pointerId);
      this.hooks.onDraft?.({ a, b: a });
      return;
    }
    if (tool === "door") {
      e.preventDefault();
      this.hooks.onPlaceDoor?.(this.snap(this.point(e), null));
      return;
    }
    const hEl = e.target.closest("[data-handle]");
    if (hEl) {
      const state = this.getState(),
        p = state.placements.find((x) => x.id === hEl.dataset.for),
        f = !p && state.fixtures.find((x) => x.id === hEl.dataset.for),
        target = p || f,
        item = p ? getItem(state, p) : f;
      if (!target || !item || target.locked) return;
      e.preventDefault();
      this.drag = {
        mode: "resize",
        fixture: !!f,
        handle: hEl.dataset.handle,
        id: target.id,
        w0: item.width,
        d0: item.depth,
        x0: target.x,
        y0: target.y,
        before: clone(state),
        moved: false,
      };
      this.container.setPointerCapture(e.pointerId);
      return;
    }
    const pEl = e.target.closest("[data-placement]"),
      fEl = e.target.closest("[data-fixture]");
    const id = pEl?.dataset.placement || fEl?.dataset.fixture;
    if (!id) {
      this.onSelect(null);
      return;
    }
    e.preventDefault();
    this.onSelect(id);
    const state = this.getState(),
      obj = pEl ? state.placements.find((x) => x.id === id) : state.fixtures.find((x) => x.id === id);
    if (!obj || obj.locked) return;
    const start = this.point(e);
    this.drag = { id, fixture: !!fEl, start, x: obj.x, y: obj.y, before: clone(state), moved: false };
    this.container.setPointerCapture(e.pointerId);
  }
  // Изменение размера за квадратик: противоположный угол остаётся на месте.
  resizeMove(e) {
    const d = this.drag,
      state = this.getState(),
      p = (d.fixture ? state.fixtures : state.placements).find((x) => x.id === d.id),
      item = p && (d.fixture ? p : getItem(state, p));
    if (!p || !item) return;
    const rot = p.rotation || 0,
      a = rotatePoint(-d.w0 / 2, -d.d0 / 2, rot),
      anchor = { x: d.x0 + d.w0 / 2 + a.x, y: d.y0 + d.d0 / 2 + a.y },
      q = this.point(e),
      loc = rotatePoint(q.x - anchor.x, q.y - anchor.y, -rot),
      step = this.options().snap ? 5 : 1,
      fit = (v) => clamp(Math.round(v / step) * step, 10, 2000),
      nw = d.handle.includes("e") ? fit(loc.x) : d.w0,
      nd = d.handle.includes("s") ? fit(loc.y) : d.d0;
    if (nw === item.width && nd === item.depth) return;
    const pos = resizeKeepingCorner({ x: d.x0, y: d.y0, rotation: rot }, d.w0, d.d0, nw, nd);
    item.width = nw;
    item.depth = nd;
    p.x = pos.x;
    p.y = pos.y;
    d.moved = true;
    this.onLive();
  }
  pointerMove(e) {
    if (!this.drag) return;
    e.preventDefault();
    if (this.drag.mode === "resize") {
      this.resizeMove(e);
      return;
    }
    if (this.drag.mode === "draw") {
      this.drag.b = this.snap(this.point(e), this.drag.a);
      this.hooks.onDraft?.({ a: this.drag.a, b: this.drag.b });
      return;
    }
    const state = this.getState(),
      d = this.drag,
      obj = (d.fixture ? state.fixtures : state.placements).find((x) => x.id === d.id);
    if (!obj) return;
    const q = this.point(e);
    let dx = q.x - d.start.x,
      dy = q.y - d.start.y;
    if (obj.parentId) {
      const par = state.placements.find((x) => x.id === obj.parentId),
        pi = par && getItem(state, par),
        item = getItem(state, obj);
      const move = rotatePoint(dx, dy, -(par?.rotation || 0));
      dx = move.x;
      dy = move.y;
      obj.x = round(clamp(d.x + dx, 0, Math.max(0, (pi?.width || 0) - item.width)));
      obj.y = round(clamp(d.y + dy, 0, Math.max(0, (pi?.depth || 0) - item.depth)));
    } else {
      const step = this.options().snap ? 5 : 0.1;
      obj.x = round(Math.round((d.x + dx) / step) * step);
      obj.y = round(Math.round((d.y + dy) / step) * step);
    }
    d.moved ||= Math.abs(dx) + Math.abs(dy) > 0.5;
    this.onLive();
  }
  pointerUp() {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    if (d.mode === "draw") {
      this.hooks.onDraft?.(null);
      if (Math.hypot(d.b.x - d.a.x, d.b.y - d.a.y) >= 10) this.hooks.onCreatePartition?.(d.a, d.b);
      return;
    }
    if (d.moved) this.onCommit(d.before);
  }
}
