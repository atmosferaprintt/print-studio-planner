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
} from "./model.js?v=20261208";
import { equipmentDrawing } from "./icons.js?v=20261208";
function dimension(x1, y1, x2, y2, label, estimated = false) {
  return `<g class="dimension ${estimated ? "estimated" : ""}"><path d="M${x1} ${y1}L${x2} ${y2}"/><path d="M${x1 - 4} ${y1 - 4}l8 8M${x2 - 4} ${y2 - 4}l8 8"/><text class="dimension-label" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 9}" text-anchor="middle"${x1 === x2 ? ` transform="rotate(-90 ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 9})"` : ""}>${esc(label)}</text></g>`;
}
export function planSVG(state, selected, options = {}) {
  const r = state.room,
    w = r.width,
    h = r.length,
    zoom = options.zoom || 1;
  const vw = (w + 180) / zoom,
    vh = (h + 170) / zoom,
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
        `<g><rect x="${z.x}" y="${z.y}" width="${z.width}" height="${z.depth}" fill="${z.color}"/><text x="${z.labelX}" y="${z.labelY}" text-anchor="middle" class="zone-label">${esc(z.name)}</text></g>`,
    )
    .join("");
  const fixtures = state.fixtures
    .map((f) => {
      let drawing;
      if (f.kind === "door")
        drawing = `<path d="M0 0v${f.width}A${f.width} ${f.width} 0 0 0 ${f.width} 0" fill="none" stroke="#9b8590" stroke-width="2" stroke-dasharray="6 4"/><path d="M0 0v${f.width}" stroke="#745665" stroke-width="4"/>`;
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
        labelY = item.labelInside ? g.y + item.depth / 2 : Math.max(...cc.map((c) => c.y)) + 24;
      const angle = item.labelInside ? (g.rotation + (item.depth > item.width ? 90 : 0)) % 180 || 0 : 0;
      let label =
        !p.parentId && !item.hideLabel && item.kind !== "chair"
          ? `<text class="object-label" text-anchor="middle" x="${labelX}" y="${labelY}"${item.labelInside ? ` dominant-baseline="central" transform="rotate(${angle === 90 ? -90 : angle} ${labelX} ${labelY})" style="paint-order:stroke;stroke:#fff;stroke-width:6;stroke-linejoin:round"` : ""}>${esc(item.shortName || (item.name.length > 23 ? item.name.slice(0, 21) + "…" : item.name))}</text>`
          : "";
      if (item.labelInside)
        label += label.replace(
          ' style="paint-order:stroke;stroke:#fff;stroke-width:6;stroke-linejoin:round"',
          "",
        );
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
  return `<svg class="floorplan" viewBox="${vx} ${vy} ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg" aria-label="Г-образный план помещения. Мебель и оборудование можно перемещать." role="img"><defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#cfd8da" stroke-width=".45"/></pattern><clipPath id="room-clip"><polygon points="${contour}"/></clipPath></defs><polygon points="${contour}" fill="#fff"/><g clip-path="url(#room-clip)">${zones}${options.grid !== false ? `<rect width="${w}" height="${h}" fill="url(#grid)"/>` : ""}</g><polygon class="wall" points="${contour}"/>${openings}${fixtures}${placements}</svg>`;
}

export class PlanController {
  constructor(container, getState, getSelected, onSelect, onCommit, onLive, options) {
    Object.assign(this, { container, getState, getSelected, onSelect, onCommit, onLive, options });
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
  pointerDown(e) {
    if (e.button !== 0) return;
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
  pointerMove(e) {
    if (!this.drag) return;
    e.preventDefault();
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
    if (d.moved) this.onCommit(d.before);
  }
}
