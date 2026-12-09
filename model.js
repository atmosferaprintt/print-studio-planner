import { createRoom78, createFixtures78 } from "./room78.js?v=20261209-5";
export const API_URL = "https://print-studio-shared-20261130.rabimachakalaka.chatgpt.site/api/project";
export const CATEGORIES = [
  "Оборудование",
  "Мебель",
  "Расходники",
  "Ремонт и электрика",
  "Доставка и сервис",
  "Прочее",
];
export const STATUSES = ["Подобрать", "Запланировано", "Выбрано", "Заказано", "Куплено", "Есть"];
export const clone = (x) => structuredClone(x);
export const uid = () => crypto.randomUUID();
export const number = (x, fallback = 0) => {
  const n = Number(
    String(x)
      .replace(/[\s\u00a0\u202f]/g, "")
      .replace(",", "."),
  );
  return Number.isFinite(n) ? n : fallback;
};
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const round = (n) => Math.round(n * 10) / 10;
export const rub = (n) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(n) + " ₽";
export const cm = (n) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(n);
export const escapeHTML = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
export const safeURL = (value) => {
  try {
    const u = new URL(value);
    return ["http:", "https:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};

export const CATALOG = [
  {
    preset: "xerox",
    name: "Xerox Color 550",
    category: "Оборудование",
    kind: "xerox",
    width: 157.4,
    depth: 78.7,
    height: 139.2,
    mount: "floor",
    estimated: true,
    notes: "Габарит из брошюры с выносными частями. Уточнить фактическую комплектацию и место обслуживания.",
    specs: "А3 / SRA3 · до 300 г/м² · 2400 dpi",
    source: "https://www.printersandpresses.com/wp-content/brochures/Xerox-Color-550-brochure.pdf",
  },
  {
    preset: "citizen",
    name: "Citizen CL-S631II",
    category: "Оборудование",
    kind: "ribbon",
    width: 23.1,
    depth: 28.9,
    height: 27,
    mount: "table",
    estimated: false,
    notes:
      "На столе. Оставить место для подачи и выхода ленты. Размер корпуса без дополнительных держателей.",
    specs: "300 dpi · печать до 104 мм · термотрансфер",
    source: "https://www.citizen-systems.com/en/products/printer/label/cl-s631ii/",
  },
  {
    preset: "table",
    name: "Рабочий стол",
    category: "Мебель",
    kind: "table",
    width: 120,
    depth: 60,
    height: 75,
    mount: "floor",
    estimated: true,
    notes: "Предложенный размер. Уточнить модель и нагрузку столешницы.",
  },
  {
    preset: "workbench",
    name: "Стол постпечатной обработки",
    category: "Мебель",
    kind: "table",
    width: 160,
    depth: 80,
    height: 90,
    mount: "floor",
    estimated: true,
    notes: "Примерный размер рабочего места, не выбранная модель.",
  },
  {
    preset: "rack",
    name: "Стеллаж для бумаги",
    category: "Мебель",
    kind: "rack",
    width: 100,
    depth: 50,
    height: 180,
    mount: "floor",
    estimated: true,
    notes: "Уточнить формат бумаги, глубину полок и допустимую нагрузку.",
  },
  {
    preset: "vinyl",
    name: "Плоттер для плёнок",
    category: "Оборудование",
    kind: "plotter",
    width: 140,
    depth: 65,
    height: 110,
    mount: "floor",
    estimated: true,
    notes: "Модель и функция не выбраны: уточнить, режущий или печатающий. Габариты на плане условные.",
  },
  {
    preset: "paper",
    name: "Плоттер для бумаги 300 г/м²",
    category: "Оборудование",
    kind: "plotter",
    width: 140,
    depth: 75,
    height: 110,
    mount: "floor",
    estimated: true,
    notes:
      "Нужна сквозная контурная резка бумаги 300 г/м² по меткам. Модель, рабочий формат и пробный рез пока не подтверждены. Габариты на плане условные.",
  },
  {
    preset: "laminator",
    name: "Ламинатор / фольгиратор",
    category: "Оборудование",
    kind: "laminator",
    width: 65,
    depth: 45,
    height: 25,
    mount: "table",
    estimated: true,
    notes: "Уточнить, одна машина с двумя функциями или два аппарата. Размер предварительный.",
  },
  {
    preset: "binder",
    name: "Брошюратор",
    category: "Оборудование",
    kind: "binder",
    width: 45,
    depth: 40,
    height: 25,
    mount: "table",
    estimated: true,
    notes: "Определить тип переплёта и формат. Размер предварительный.",
  },
  {
    preset: "cutter",
    name: "Ручной резак",
    category: "Оборудование",
    kind: "cutter",
    width: 75,
    depth: 50,
    height: 20,
    mount: "table",
    estimated: true,
    notes: "Уточнить тип резака, длину реза и размер основания.",
  },
  {
    preset: "chair",
    name: "Рабочее кресло",
    category: "Мебель",
    kind: "chair",
    width: 60,
    depth: 60,
    height: 100,
    mount: "floor",
    estimated: true,
    notes: "Условный габарит без зоны отъезда кресла.",
  },
  {
    preset: "counter",
    name: "Стойка выдачи",
    category: "Мебель",
    kind: "counter",
    width: 120,
    depth: 60,
    height: 105,
    mount: "floor",
    estimated: true,
    notes: "Предварительный размер, можно изменить.",
  },
  {
    preset: "cabinet",
    name: "Тумба для расходников",
    category: "Мебель",
    kind: "rack",
    width: 80,
    depth: 45,
    height: 85,
    mount: "floor",
    estimated: true,
    notes: "Предварительный размер.",
  },
];

export const RECOMMENDATIONS = [
  {
    id: "computer",
    name: "Компьютер и монитор",
    category: "Оборудование",
    priority: "До открытия",
    why: "Подготовка макетов, проверка PDF и отправка заданий. Учесть программы и совместимость драйверов.",
    kind: "computer",
    width: 60,
    depth: 30,
    height: 45,
    mount: "table",
  },
  {
    id: "workbench",
    name: "Стол постпечатной обработки",
    category: "Мебель",
    priority: "До открытия",
    why: "Место для резаков, сборки и упаковки. Не занимать им проход и подачу материалов.",
    preset: "workbench",
  },
  {
    id: "tools",
    name: "Коврик, металлическая линейка, ножи",
    category: "Расходники",
    priority: "До открытия",
    why: "Комплект ручной отделки: запас лезвий, ножницы, скребок и пинцет для выборки плёнки.",
  },
  {
    id: "crease",
    name: "Биговка и фальцовка",
    category: "Оборудование",
    priority: "По заказам",
    why: "Для открыток, буклетов и обложек. Сначала ручной инструмент или подрядчик; аппарат — под объём.",
  },
  {
    id: "paperstock",
    name: "Стартовый запас бумаги",
    category: "Расходники",
    priority: "До открытия",
    why: "Собрать небольшой набор ходовых форматов и плотностей. Дизайнерские сорта — образцы и закупка под заказ.",
  },
  {
    id: "ribbons",
    name: "Ленты и текстильные риббоны",
    category: "Расходники",
    priority: "До открытия",
    why: "Проверить совместимость с Citizen на реальных образцах. Заранее выбрать ширины и цвета.",
  },
  {
    id: "films",
    name: "Плёнки, ламинат и фольга",
    category: "Расходники",
    priority: "До открытия",
    why: "Под выбранные технологии: самоклейка, монтажная плёнка, пакеты/рулоны для ламинации, совместимая фольга.",
  },
  {
    id: "binding",
    name: "Расходники для переплёта",
    category: "Расходники",
    priority: "По заказам",
    why: "Пружины или гребёнки, обложки — только после выбора типа брошюратора.",
  },
  {
    id: "packaging",
    name: "Упаковка и хранение заказов",
    category: "Расходники",
    priority: "До открытия",
    why: "Пакеты, коробки, уголки, скотч и полка с разделением готовых заказов.",
  },
  {
    id: "service",
    name: "Диагностика, доставка и запуск техники",
    category: "Доставка и сервис",
    priority: "До открытия",
    why: "Заложить доставку, занос, настройку и первичное обслуживание. Для б/у Xerox получить тесты и стоимость расходников.",
  },
  {
    id: "power",
    name: "Электрика и рабочее освещение",
    category: "Ремонт и электрика",
    priority: "До открытия",
    why: "Согласовать розетки и нагрузку с электриком по паспортам техники. Длинные материалы и провода не должны перекрывать проход.",
  },
  {
    id: "software",
    name: "Программы и лицензии",
    category: "Прочее",
    priority: "До открытия",
    why: "Редактор макетов, обработка PDF, ПО плоттеров. Проверить, что уже входит в комплектацию.",
  },
  {
    id: "clean",
    name: "Уборка и набор обслуживания",
    category: "Расходники",
    priority: "До открытия",
    why: "Безворсовые салфетки и средства, разрешённые производителями, щётки, ёмкости для отходов.",
  },
  {
    id: "samples",
    name: "Образцы и каталог услуг",
    category: "Прочее",
    priority: "До открытия",
    why: "Веер материалов и реальные образцы лент, ламинации, фольги и переплёта помогут согласовывать результат.",
  },
  {
    id: "monthly",
    name: "Аренда, интернет и коммунальные расходы",
    category: "Прочее",
    priority: "До открытия",
    why: "Внести отдельными ежемесячными строками, не смешивать с покупкой оборудования.",
    recurring: true,
  },
  {
    id: "reserve",
    name: "Резерв на обслуживание и расходники",
    category: "Доставка и сервис",
    priority: "До открытия",
    why: "Сумму определить после диагностики и расчёта объёма заказов; не считать весь остаток бюджета свободным.",
  },
];

export function makeItem(preset, overrides = {}) {
  const p = typeof preset === "string" ? CATALOG.find((x) => x.preset === preset) : preset;
  return {
    id: uid(),
    name: p?.name || "Новая позиция",
    category: p?.category || "Прочее",
    quantity: 1,
    price: null,
    status: "Запланировано",
    recurring: false,
    kind: p?.kind || "custom",
    preset: p?.preset || "",
    width: p?.width || 80,
    depth: p?.depth || 60,
    height: p?.height || 75,
    mount: p?.mount || "floor",
    estimated: p?.estimated !== false,
    notes: p?.notes || "",
    specs: p?.specs || "",
    source: p?.source || "",
    supplierId: "",
    ...overrides,
  };
}

export function defaultProject() {
  const items = [
    makeItem("xerox", { id: "xerox", status: "Выбрано" }),
    makeItem("citizen", { id: "citizen", status: "Выбрано" }),
    makeItem("table", { id: "ribbon-table", name: "Стол для принтера лент", status: "Подобрать" }),
    makeItem("rack", { id: "paper-rack" }),
    makeItem("vinyl", { id: "vinyl-plotter" }),
    makeItem("paper", { id: "paper-plotter" }),
    makeItem("laminator", { id: "laminator" }),
    makeItem("binder", { id: "binder" }),
    makeItem("cutter", { id: "cutters", quantity: 2 }),
  ];
  return {
    version: 1,
    id: "print-studio",
    title: "Моя типография",
    room: createRoom78(),
    items,
    // План начинается пустым: предметы ставит ученица из списка (09.12.2026).
    placements: [],
    fixtures: createFixtures78(),
    suppliers: [],
    expenses: [],
    notes: "",
    dismissedRecommendations: [],
  };
}

export function totals(state) {
  const result = { oneOff: 0, monthly: 0, remaining: 0, unknown: 0, count: 0 };
  for (const i of state.items) {
    result.count += i.quantity;
    if (i.price === null) {
      result.unknown++;
      continue;
    }
    const sum = i.price * i.quantity;
    if (i.recurring) result.monthly += sum;
    else result.oneOff += sum;
    if (!i.recurring && !["Куплено", "Есть"].includes(i.status))
      result.remaining += Math.max(0, sum - paidForItem(state, i.id));
  }
  return result;
}
export function paidForItem(state, id) {
  return (state.expenses || []).filter((e) => e.itemId === id).reduce((sum, e) => sum + e.amount, 0);
}
export function expenseTotal(state) {
  return (state.expenses || []).reduce((sum, e) => sum + e.amount, 0);
}

export function pointInRoom(room, p) {
  const polygon = room.outline;
  if (!polygon) return p.x >= 0 && p.y >= 0 && p.x <= room.width && p.y <= room.length;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j],
      b = polygon[i],
      cross = (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
    if (
      Math.abs(cross) < 0.01 &&
      p.x >= Math.min(a.x, b.x) - 0.01 &&
      p.x <= Math.max(a.x, b.x) + 0.01 &&
      p.y >= Math.min(a.y, b.y) - 0.01 &&
      p.y <= Math.max(a.y, b.y) + 0.01
    )
      return true;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export const getItem = (s, p) => s.items.find((i) => i.id === p.itemId);
export function rotatePoint(x, y, angle) {
  const a = (angle * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}
export function worldPlacement(s, p) {
  const i = getItem(s, p);
  if (!i) return null;
  if (!p.parentId) return { x: p.x, y: p.y, rotation: p.rotation, width: i.width, depth: i.depth };
  const parent = s.placements.find((v) => v.id === p.parentId);
  if (!parent || parent.parentId) return null;
  const pi = getItem(s, parent);
  if (!pi) return null;
  const offset = rotatePoint(
    p.x + i.width / 2 - pi.width / 2,
    p.y + i.depth / 2 - pi.depth / 2,
    parent.rotation,
  );
  return {
    x: parent.x + pi.width / 2 + offset.x - i.width / 2,
    y: parent.y + pi.depth / 2 + offset.y - i.depth / 2,
    rotation: parent.rotation + p.rotation,
    width: i.width,
    depth: i.depth,
  };
}
export function corners(rect) {
  const cx = rect.x + rect.width / 2,
    cy = rect.y + rect.depth / 2;
  return [
    [-rect.width / 2, -rect.depth / 2],
    [rect.width / 2, -rect.depth / 2],
    [rect.width / 2, rect.depth / 2],
    [-rect.width / 2, rect.depth / 2],
  ].map(([x, y]) => {
    const q = rotatePoint(x, y, rect.rotation || 0);
    return { x: cx + q.x, y: cy + q.y };
  });
}
export function intersects(a, b) {
  const aa = corners(a),
    bb = corners(b);
  for (const poly of [aa, bb])
    for (let i = 0; i < 4; i++) {
      const p = poly[i],
        q = poly[(i + 1) % 4],
        axis = { x: -(q.y - p.y), y: q.x - p.x };
      const av = aa.map((v) => v.x * axis.x + v.y * axis.y),
        bv = bb.map((v) => v.x * axis.x + v.y * axis.y);
      if (Math.max(...av) <= Math.min(...bv) + 0.001 || Math.max(...bv) <= Math.min(...av) + 0.001)
        return false;
    }
  return true;
}
export function diagnostics(s) {
  const warnings = [];
  const placed = s.placements
    .map((p) => ({ p, i: getItem(s, p), r: worldPlacement(s, p) }))
    .filter((x) => x.i && x.r);
  for (const { p, i, r } of placed) {
    if (i.mount === "table" && !p.parentId) warnings.push({ id: p.id, text: `${i.name}: нужен стол.` });
    if (p.parentId) {
      const par = s.placements.find((x) => x.id === p.parentId),
        pi = par && getItem(s, par);
      if (!pi || pi.kind !== "table") warnings.push({ id: p.id, text: `${i.name}: стол не найден.` });
      else if (
        corners({ x: p.x, y: p.y, width: i.width, depth: i.depth, rotation: p.rotation }).some(
          (c) => c.x < -0.01 || c.y < -0.01 || c.x > pi.width + 0.01 || c.y > pi.depth + 0.01,
        )
      )
        warnings.push({ id: p.id, text: `${i.name}: выходит за столешницу.` });
    } else {
      const cc = corners(r),
        samples = [
          ...cc,
          ...cc.map((c, n) => ({ x: (c.x + cc[(n + 1) % 4].x) / 2, y: (c.y + cc[(n + 1) % 4].y) / 2 })),
        ];
      if (samples.some((c) => !pointInRoom(s.room, c)))
        warnings.push({ id: p.id, text: `${i.name}: выходит за границу комнаты.` });
      for (const f of s.fixtures)
        if (intersects(r, f)) warnings.push({ id: p.id, text: `${i.name}: пересечение с «${f.name}».` });
      if (s.room.outline) {
        const door = s.room.openings?.find((o) => o.kind === "entrance");
        if (
          door &&
          intersects(r, { x: door.x1, y: door.y1, width: 80, depth: door.y2 - door.y1, rotation: 0 })
        )
          warnings.push({ id: p.id, text: `${i.name}: рядом с главным входом — проверь проход.` });
      } else {
        const doorX = s.room.width - s.room.pipesDepth - s.room.pier - s.room.mainDoor;
        if (
          intersects(r, { x: doorX, y: s.room.length - 80, width: s.room.mainDoor, depth: 80, rotation: 0 })
        )
          warnings.push({ id: p.id, text: `${i.name}: рядом с главным входом — проверь проход.` });
      }
    }
  }
  for (let a = 0; a < placed.length; a++)
    for (let b = a + 1; b < placed.length; b++) {
      const x = placed[a],
        y = placed[b];
      if (x.p.parentId === y.p.id || y.p.parentId === x.p.id) continue;
      if (!!x.p.parentId !== !!y.p.parentId) continue;
      if (intersects(x.r, y.r))
        warnings.push({ id: x.p.id, text: `Пересекаются: ${x.i.name} и ${y.i.name}.` });
    }
  return warnings;
}

export function validateProject(input) {
  if (!input || input.version !== 1 || typeof input.title !== "string" || input.title.length > 160)
    throw Error("Неподдерживаемый файл проекта.");
  const s = clone(input);
  if (!s.room || !Array.isArray(s.items) || !Array.isArray(s.placements) || !Array.isArray(s.fixtures))
    throw Error("Неполный файл проекта.");
  if (s.items.length > 300 || s.placements.length > 500 || s.fixtures.length > 300)
    throw Error("Слишком большой проект.");
  for (const [key, val] of Object.entries(s.room))
    if (
      !["notes", "height", "shape", "outline", "openings", "zones"].includes(key) &&
      (!Number.isFinite(val) || val < 1 || val > 10000)
    )
      throw Error("Некорректные размеры помещения.");
  if (s.room.outline) {
    if (
      !Array.isArray(s.room.outline) ||
      s.room.outline.length < 3 ||
      s.room.outline.length > 100 ||
      s.room.outline.some(
        (p) =>
          !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 10000 || Math.abs(p.y) > 10000,
      )
    )
      throw Error("Некорректный контур помещения.");
  }
  if (s.room.zones) {
    if (
      !Array.isArray(s.room.zones) ||
      s.room.zones.length > 30 ||
      s.room.zones.some(
        (z) =>
          typeof z.name !== "string" ||
          z.name.length > 150 ||
          !/^#[0-9a-f]{6}$/i.test(z.color) ||
          ["x", "y", "width", "depth", "labelX", "labelY"].some(
            (k) => !Number.isFinite(z[k]) || Math.abs(z[k]) > 10000,
          ),
      )
    )
      throw Error("Некорректные зоны помещения.");
  }
  if (s.room.openings) {
    if (
      !Array.isArray(s.room.openings) ||
      s.room.openings.length > 30 ||
      s.room.openings.some(
        (o) =>
          !["entrance", "window"].includes(o.kind) ||
          ["x1", "y1", "x2", "y2"].some((k) => !Number.isFinite(o[k]) || Math.abs(o[k]) > 10000),
      )
    )
      throw Error("Некорректные проёмы.");
  }
  const ids = new Set();
  for (const i of s.items) {
    if (!i.id || !/^[\w-]{1,80}$/.test(i.id) || ids.has(i.id)) throw Error("Повторяющиеся позиции.");
    ids.add(i.id);
    if (
      typeof i.name !== "string" ||
      i.name.length > 250 ||
      !Number.isInteger(i.quantity) ||
      i.quantity < 1 ||
      i.quantity > 10000
    )
      throw Error("Некорректная позиция.");
    if (i.price !== null && (!Number.isFinite(i.price) || i.price < 0 || i.price > 1e10))
      throw Error("Некорректная цена.");
    for (const k of ["width", "depth", "height"])
      if (!Number.isFinite(i[k]) || i[k] < 1 || i[k] > 5000) throw Error("Некорректный размер оборудования.");
  }
  const pids = new Set();
  for (const p of s.placements) {
    if (!p.id || pids.has(p.id) || !ids.has(p.itemId)) throw Error("Некорректные объекты плана.");
    pids.add(p.id);
    for (const k of ["x", "y", "rotation"])
      if (!Number.isFinite(p[k]) || Math.abs(p[k]) > 20000) throw Error("Некорректные координаты.");
  }
  for (const p of s.placements)
    if (p.parentId) {
      const par = s.placements.find((x) => x.id === p.parentId);
      if (!par || par.parentId || getItem(s, par)?.kind !== "table")
        throw Error("Не найден стол оборудования.");
    }
  for (const f of s.fixtures)
    for (const k of ["x", "y", "width", "depth", "rotation"])
      if (!Number.isFinite(f[k]) || Math.abs(f[k]) > 20000) throw Error("Некорректное препятствие.");
  s.suppliers = Array.isArray(s.suppliers) ? s.suppliers : [];
  if (s.suppliers.length > 300) throw Error("Слишком много контактов.");
  const supplierIds = new Set();
  for (const supplier of s.suppliers) {
    if (
      !supplier ||
      typeof supplier.id !== "string" ||
      !/^[\w-]{1,80}$/.test(supplier.id) ||
      supplierIds.has(supplier.id)
    )
      throw Error("Некорректный идентификатор контакта.");
    supplierIds.add(supplier.id);
    for (const key of ["name", "category", "phone", "url", "notes"])
      if (typeof supplier[key] !== "string" || supplier[key].length > 4000)
        throw Error("Некорректный контакт.");
  }
  s.expenses = Array.isArray(s.expenses) ? s.expenses : [];
  if (s.expenses.length > 3000) throw Error("Слишком много расходов.");
  const expenseIds = new Set();
  for (const e of s.expenses) {
    if (
      !e ||
      typeof e.id !== "string" ||
      !/^[\w-]{1,80}$/.test(e.id) ||
      expenseIds.has(e.id) ||
      typeof e.name !== "string" ||
      !e.name.trim() ||
      e.name.length > 250 ||
      !Number.isFinite(e.amount) ||
      e.amount <= 0 ||
      e.amount > 1e10 ||
      typeof e.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
      !Number.isFinite(Date.parse(e.date + "T00:00:00Z")) ||
      typeof e.category !== "string" ||
      e.category.length > 100 ||
      typeof e.note !== "string" ||
      e.note.length > 4000 ||
      typeof e.itemId !== "string"
    )
      throw Error("Некорректный расход.");
    expenseIds.add(e.id);
  }
  s.dismissedRecommendations = Array.isArray(s.dismissedRecommendations) ? s.dismissedRecommendations : [];
  return s;
}

export function expenseCSV(s) {
  const cell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[\s]*[=+@-]/, "'\u0024&")
      .replaceAll('"', '""') +
    '"';
  const rows = [["Дата", "Расход", "Категория", "Сумма, ₽", "Позиция сметы", "Примечание"]];
  for (const e of s.expenses || [])
    rows.push([
      e.date,
      e.name,
      e.category,
      e.amount,
      s.items.find((i) => i.id === e.itemId)?.name || "",
      e.note,
    ]);
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}

export function mergeProjects(base, local, remote, preferLocal = false) {
  const conflicts = [];
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function merge(b, l, r, path) {
    if (equal(l, b)) return clone(r);
    if (equal(r, b) || equal(l, r)) return clone(l);
    if (
      Array.isArray(l) &&
      Array.isArray(r) &&
      Array.isArray(b) &&
      [...l, ...r, ...b].every((x) => x && typeof x === "object" && typeof x.id === "string")
    ) {
      const map = new Map();
      for (const v of [...r, ...l]) map.set(v.id, true);
      const out = [];
      for (const id of map.keys()) {
        const v = merge(
          b.find((x) => x.id === id),
          l.find((x) => x.id === id),
          r.find((x) => x.id === id),
          path + "." + id,
        );
        if (v !== undefined) out.push(v);
      }
      return out;
    }
    if (
      l &&
      r &&
      b &&
      typeof l === "object" &&
      typeof r === "object" &&
      typeof b === "object" &&
      !Array.isArray(l) &&
      !Array.isArray(r)
    ) {
      const result = {};
      for (const key of new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)])) {
        const v = merge(b[key], l[key], r[key], path + "." + key);
        if (v !== undefined) result[key] = v;
      }
      return result;
    }
    conflicts.push(path);
    return clone(preferLocal ? l : r);
  }
  return { document: merge(base, local, remote, "project"), conflicts };
}

export function budgetCSV(s) {
  const cell = (v) => {
    let x = String(v ?? "");
    if (/^[\s]*[=+@-]/.test(x)) x = "'" + x;
    return '"' + x.replaceAll('"', '""') + '"';
  };
  const rows = [
    [
      "Название",
      "Категория",
      "Количество",
      "Цена, ₽",
      "Сумма, ₽",
      "Период",
      "Статус",
      "Поставщик",
      "Примечание",
    ],
  ];
  for (const i of s.items)
    rows.push([
      i.name,
      i.category,
      i.quantity,
      i.price ?? "",
      i.price === null ? "" : i.price * i.quantity,
      i.recurring ? "В месяц" : "Разово",
      i.status,
      s.suppliers.find((x) => x.id === i.supplierId)?.name || "",
      i.notes,
    ]);
  return "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}

// ---------- Размеры и место на плане ----------

// Подпись размера на плане: ширина × глубина в целых сантиметрах.
export const sizeText = (w, d) => `${Math.round(w)}×${Math.round(d)}`;

// Новое положение предмета после изменения размера: верхний левый угол (в осях предмета) остаётся на месте.
export function resizeKeepingCorner(p, oldW, oldD, newW, newD) {
  const cx = p.x + oldW / 2,
    cy = p.y + oldD / 2,
    a = rotatePoint(-oldW / 2, -oldD / 2, p.rotation || 0),
    anchor = { x: cx + a.x, y: cy + a.y },
    b = rotatePoint(newW / 2, newD / 2, p.rotation || 0),
    ncx = anchor.x + b.x,
    ncy = anchor.y + b.y;
  return { x: round(ncx - newW / 2), y: round(ncy - newD / 2) };
}

// Центр тяжести контура: для Г-образного помещения он лежит в основном зале, а не на углу.
function centroid(poly) {
  let a = 0,
    cx = 0,
    cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i],
      q = poly[(i + 1) % poly.length],
      f = p.x * q.y - q.x * p.y;
    a += f;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  }
  return a ? { x: cx / (3 * a), y: cy / (3 * a) } : poly[0];
}

// Свободное место для нового предмета: ближайшая к желаемой точке позиция внутри помещения без пересечений.
// Сначала обходим отмеченные зоны (кухня, санузел, кладовка, клиентская), потом, если места нет, разрешаем и их.
export function findFreeSpot(state, width, depth, prefer) {
  const room = state.room,
    poly = room.outline || [
      { x: 0, y: 0 },
      { x: room.width, y: 0 },
      { x: room.width, y: room.length },
      { x: 0, y: room.length },
    ],
    xs = poly.map((p) => p.x),
    ys = poly.map((p) => p.y),
    want = prefer || centroid(poly),
    others = [
      ...state.placements
        .filter((p) => !p.parentId)
        .map((p) => worldPlacement(state, p))
        .filter(Boolean),
      ...(state.fixtures || [])
        .filter((f) => f.kind !== "door")
        .map((f) => ({ x: f.x, y: f.y, width: f.width, depth: f.depth, rotation: f.rotation || 0 })),
    ],
    zones = (room.zones || []).map((z) => ({ x: z.x, y: z.y, width: z.width, depth: z.depth, rotation: 0 })),
    candidates = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs) - width; x += 10)
    for (let y = Math.min(...ys); y <= Math.max(...ys) - depth; y += 10)
      candidates.push({ x, y, d: Math.hypot(x + width / 2 - want.x, y + depth / 2 - want.y) });
  candidates.sort((a, b) => a.d - b.d);
  // Подпись предмета стоит под ним: оставляем под каждым предметом место ещё на две строки.
  const LABEL = 70,
    placed = others.slice(0, state.placements.filter((p) => !p.parentId && worldPlacement(state, p)).length),
    withLabels = [...placed.map((o) => ({ ...o, depth: o.depth + LABEL })), ...others.slice(placed.length)];
  // Сначала с запасом до соседей (видны подписи, можно пройти), потом ближе, потом и в зонах.
  for (const [pad, label, avoid] of [
    [50, LABEL, [...withLabels, ...zones]],
    [20, 30, [...withLabels, ...zones]],
    [2, 0, [...others, ...zones]],
    [2, 0, others],
  ])
    for (const c of candidates) {
      const rect = { x: c.x, y: c.y, width, depth, rotation: 0 };
      const padded = { x: c.x - pad, y: c.y - pad, width: width + 2 * pad, depth: depth + 2 * pad + label, rotation: 0 };
      if (corners(rect).every((p) => pointInRoom(room, p)) && !avoid.some((o) => intersects(padded, o)))
        return { x: c.x, y: c.y };
    }
  return { x: round(want.x - width / 2), y: round(want.y - depth / 2) };
}

// ---------- Перегородки ----------

// Готовые перегородки, двери и зоны кухни, санузла и кладовки из версии 08.12.2026.
// 09.12.2026 по просьбе убраны: ученица рисует перегородки сама.
export const PRESET_PARTITION_IDS = new Set([
  "wet-top-left",
  "wet-top-middle",
  "wet-top-right",
  "wet-divider",
  "wet-right",
  "wet-bottom",
  "wc-door",
  "storage-left",
  "storage-bottom-left",
  "storage-bottom-right",
  "storage-door",
]);
export const PRESET_ZONE_IDS = new Set(["wc", "kitchen", "storage"]);

// Убирает готовые перегородки и их зоны. Возвращает true, если что-то убрано. Свои перегородки не трогает.
export function removePresetPartitions(s) {
  const fixtures = s.fixtures.filter((f) => !PRESET_PARTITION_IDS.has(f.id)),
    zones = (s.room.zones || []).filter((z) => !PRESET_ZONE_IDS.has(z.id)),
    changed = fixtures.length !== s.fixtures.length || zones.length !== (s.room.zones || []).length;
  if (changed) {
    s.fixtures = fixtures;
    if (s.room.zones) s.room.zones = zones;
  }
  return changed;
}

export const PARTITION_THICKNESS = 10;

// Перегородка по линии от a до b: прямоугольник толщиной th, концы выступают на th/2, чтобы углы смыкались.
export function partitionFromLine(a, b, th = PARTITION_THICKNESS) {
  const len = Math.hypot(b.x - a.x, b.y - a.y),
    width = round(len + th),
    cx = (a.x + b.x) / 2,
    cy = (a.y + b.y) / 2,
    rotation = round((((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) % 360 + 360) % 360);
  return { name: "Перегородка", kind: "partition", x: round(cx - width / 2), y: round(cy - th / 2), width, depth: th, rotation, locked: false, drawn: true };
}

// Концы осевой линии перегородки: к ним цепляются новые перегородки.
export function partitionEnds(f) {
  const cx = f.x + f.width / 2,
    cy = f.y + f.depth / 2,
    half = Math.max(0, f.width / 2 - f.depth / 2),
    d = rotatePoint(half, 0, f.rotation || 0);
  return [
    { x: cx - d.x, y: cy - d.y },
    { x: cx + d.x, y: cy + d.y },
  ];
}

// Готовые расстановки прошлых версий имели id вида «p-…»; всё, что ставят на сайте, получает случайный id.
// 09.12.2026 по просьбе план очищен: убираем такие предметы и то, что стояло на убранных столах. Смета не меняется.
export function removePresetPlacements(s) {
  const removed = new Set(s.placements.filter((p) => /^p-/.test(p.id)).map((p) => p.id));
  if (!removed.size) return false;
  s.placements = s.placements.filter((p) => !removed.has(p.id) && !removed.has(p.parentId));
  return true;
}
