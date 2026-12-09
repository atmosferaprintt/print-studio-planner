const paths = {
  plan: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  budget: "M5 3h14v18l-3-2-4 2-4-2-3 2V3zM8 7h8M8 11h8M8 15h4",
  printer: "M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7zM17 11h1",
  contacts:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M13 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  ruler: "M3 15 15 3l6 6L9 21zM8 10l3 3M12 6l3 3M4 14l3 3",
  spark: "m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z",
  plus: "M12 5v14M5 12h14",
  wall: "M3 10h18v4H3zM8 10v4M14 10v4",
  door: "M5 21V3h10v18M3 21h18M12 12h.01M15 5l4 2v14",
  minus: "M5 12h14",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M6 18 18 6",
  share:
    "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 10.5l6.8-4M8.6 13.5l6.8 4",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  upload: "M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5",
  rotate: "M3 10a9 9 0 1 1 2 8M3 4v6h6",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  undo: "m9 4-6 6 6 6M3 10h12a6 6 0 0 1 0 12",
  redo: "m15 4 6 6-6 6M21 10H9a6 6 0 0 0 0 12",
  fit: "M9 3H3v6M15 3h6v6M21 15v6h-6M3 15v6h6",
  lock: "M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4",
  unlock: "M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0",
  link: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
  edit: "m16 3 5 5-12 12-6 1 1-6zM14 5l5 5",
  search: "M21 21l-6-6M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14",
  cloud: "M7 18h11a4 4 0 0 0 .5-8A7 7 0 0 0 5 8a5 5 0 0 0 2 10",
  alert: "m12 3 10 18H2zM12 9v4M12 17h.01",
  phone: "M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2",
  table: "M3 5h18v5H3zM5 10v11M19 10v11",
  box: "m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5M12 13v9",
  grid: "M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18",
  chevron: "m9 5 7 7-7 7",
  help: "M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4M12 17h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20",
  hand: "M6 11V6a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v7a7 7 0 0 1-7 7h-2c-2 0-3-1-5-3l-5-6a2 2 0 0 1 3-3l3 3",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  save: "M19 21H5a2 2 0 0 1-2-2V3h14l4 4v12a2 2 0 0 1-2 2ZM7 3v6h10V3M7 21v-8h10v8",
};
export const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.box}"/></svg>`;
export function equipmentDrawing(kind, w = 160, h = 90) {
  const sw = Math.max(1, Math.min(w, h) * 0.018);
  let p = "";
  if (kind === "xerox")
    p = `<rect x="${w * 0.1}" y="${h * 0.05}" width="${w * 0.8}" height="${h * 0.88}" rx="5" fill="#e2e7ea" stroke="#b6c1ca"/><rect x="${w * 0.3}" y="${h * 0.16}" width="${w * 0.53}" height="${h * 0.47}" rx="3" fill="#f8fafb" stroke="#b6c1ca"/><path d="M${w * 0.35} ${h * 0.25}h${w * 0.38}v${h * 0.23}h-${w * 0.38}z" fill="#cdd4db"/><rect x="${w * 0.28}" y="${h * 0.67}" width="${w * 0.55}" height="${h * 0.2}" rx="3" fill="#263e69"/><rect x="0" y="${h * 0.34}" width="${w * 0.14}" height="${h * 0.4}" rx="2" fill="#d2dadd"/><rect x="${w * 0.87}" y="${h * 0.38}" width="${w * 0.13}" height="${h * 0.35}" rx="2" fill="#c5cfd3"/><rect x="${w * 0.13}" y="${h * 0.12}" width="${w * 0.13}" height="${h * 0.26}" rx="2" fill="#344c54"/><rect x="${w * 0.15}" y="${h * 0.15}" width="${w * 0.09}" height="${h * 0.16}" fill="#afc8cc"/>`;
  else if (kind === "ribbon")
    p = `<rect x="${w * 0.08}" y="${h * 0.04}" width="${w * 0.84}" height="${h * 0.85}" rx="${w * 0.12}" fill="#343d40"/><rect x="${w * 0.18}" y="${h * 0.13}" width="${w * 0.64}" height="${h * 0.43}" rx="${w * 0.06}" fill="#5d7478"/><rect x="${w * 0.25}" y="${h * 0.63}" width="${w * 0.5}" height="${h * 0.11}" rx="1" fill="#141c20"/><rect x="${w * 0.37}" y="${h * 0.7}" width="${w * 0.26}" height="${h * 0.3}" fill="#f4e1bd"/><circle cx="${w * 0.76}" cy="${h * 0.6}" r="${w * 0.04}" fill="#b9e36c"/>`;
  else if (kind === "table" || kind === "counter")
    p = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="4" fill="${kind === "counter" ? "#d6ddd7" : "#dfebe8"}" stroke="#8aa79f" stroke-width="${sw}"/><path d="M7 8h${w - 14}M7 ${h - 8}h${w - 14}" stroke="#b6ccc4"/><rect x="5" y="5" width="5" height="5" fill="#6e8a80"/><rect x="${w - 10}" y="5" width="5" height="5" fill="#6e8a80"/>`;
  else if (kind === "rack")
    p = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="2" fill="#e3dcd1" stroke="#a89c89" stroke-width="${sw}"/>${[0.2, 0.4, 0.6, 0.8].map((x) => `<path d="M${w * x} 3v${h - 6}" stroke="#c1b6a6" stroke-width="2"/>`).join("")}<path d="M3 ${h * 0.5}h${w - 6}" stroke="#a89c89" stroke-width="2"/>`;
  else if (kind === "plotter")
    p = `<rect x="${w * 0.05}" y="${h * 0.14}" width="${w * 0.9}" height="${h * 0.6}" rx="5" fill="#dce2e6" stroke="#94a3ad"/><rect x="${w * 0.15}" y="${h * 0.22}" width="${w * 0.7}" height="${h * 0.18}" fill="#435762"/><path d="M${w * 0.2} ${h * 0.43}h${w * 0.6}v${h * 0.48}h-${w * 0.6}z" fill="#fafbfc" stroke="#b9c8cf"/><path d="M${w * 0.1} ${h * 0.52}h${w * 0.8}" stroke="#7f929d" stroke-width="4"/>`;
  else if (kind === "chair")
    p = `<rect x="${w * 0.18}" y="${h * 0.3}" width="${w * 0.64}" height="${h * 0.55}" rx="${w * 0.18}" fill="#c5c0d4" stroke="#8f87a4"/><rect x="${w * 0.13}" y="${h * 0.08}" width="${w * 0.74}" height="${h * 0.22}" rx="${w * 0.1}" fill="#9f97b6"/><path d="M${w * 0.08} ${h * 0.4}v${h * 0.32}M${w * 0.92} ${h * 0.4}v${h * 0.32}" stroke="#766f89" stroke-width="${w * 0.07}"/>`;
  else if (kind === "sofa")
    p = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="12" fill="#d5d3d8" stroke="#9f9ca8"/><rect x="${w * 0.74}" y="4" width="${w * 0.2}" height="${h - 8}" rx="5" fill="#aaa6b1"/><path d="M8 ${h / 2}h${w * 0.65}" stroke="#aaa6b1"/>`;
  else if (kind === "wardrobe" || kind === "fridge")
    p = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="2" fill="${kind === "fridge" ? "#e7ebee" : "#eee5d9"}" stroke="#a8a095"/><path d="M${w / 2} 4v${h - 8}" stroke="#a8a095"/><path d="M${w / 2 - 5} ${h * 0.4}v${h * 0.2}M${w / 2 + 5} ${h * 0.4}v${h * 0.2}" stroke="#9b7c55" stroke-width="2"/>`;
  else if (kind === "sink")
    p = `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="3" fill="#eee5d8" stroke="#a59e95"/><rect x="${w * 0.15}" y="${h * 0.2}" width="${w * 0.7}" height="${h * 0.65}" rx="8" fill="#f7fafb" stroke="#9baab1"/><path d="M${w / 2} ${h * 0.05}v${h * 0.3}" stroke="#88999e" stroke-width="4"/><circle cx="${w / 2}" cy="${h * 0.6}" r="3" fill="#9baab1"/>`;
  else if (kind === "toilet")
    p = `<rect x="${w * 0.1}" y="3" width="${w * 0.8}" height="${h * 0.27}" rx="3" fill="#fff" stroke="#9baab1"/><ellipse cx="${w / 2}" cy="${h * 0.62}" rx="${w * 0.36}" ry="${h * 0.32}" fill="#fff" stroke="#9baab1"/><ellipse cx="${w / 2}" cy="${h * 0.6}" rx="${w * 0.23}" ry="${h * 0.22}" fill="#e6eef1" stroke="#b0bbc2"/>`;
  else if (kind === "cutter")
    p = `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="3" fill="#d9e6db" stroke="#86a28d"/>${[0.25, 0.5, 0.75].map((x) => `<path d="M${w * x} 5v${h - 10}M5 ${h * x}h${w - 10}" stroke="#b1c9b7"/>`).join("")}<path d="M${w * 0.85} 0v${h}" stroke="#3a6652" stroke-width="${w * 0.05}"/>`;
  else if (kind === "computer")
    p = `<rect x="${w * 0.07}" y="${h * 0.07}" width="${w * 0.86}" height="${h * 0.5}" rx="3" fill="#526870"/><rect x="${w * 0.13}" y="${h * 0.13}" width="${w * 0.74}" height="${h * 0.35}" fill="#c8e2df"/><rect x="${w * 0.17}" y="${h * 0.7}" width="${w * 0.66}" height="${h * 0.2}" rx="2" fill="#d1dadd"/>`;
  else
    p = `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="5" fill="#dfe3ef" stroke="#9ba6c7"/><rect x="${w * 0.1}" y="${h * 0.32}" width="${w * 0.8}" height="${h * 0.15}" rx="2" fill="#596789"/><circle cx="${w * 0.85}" cy="${h * 0.16}" r="${Math.min(w, h) * 0.04}" fill="#b9e36c"/>`;
  return p;
}
export const previewArt = (kind) =>
  `<svg viewBox="0 0 200 130" fill="none" aria-hidden="true"><ellipse cx="100" cy="111" rx="73" ry="8" fill="#18282b" opacity=".06"/><g transform="translate(20 20)">${equipmentDrawing(kind, 160, 90)}</g></svg>`;
