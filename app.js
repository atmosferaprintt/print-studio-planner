import {
  CATALOG,
  CATEGORIES,
  STATUSES,
  RECOMMENDATIONS,
  clone,
  uid,
  number,
  clamp,
  round,
  rub,
  cm,
  escapeHTML as esc,
  safeURL,
  makeItem,
  totals,
  getItem,
  diagnostics,
  validateProject,
  budgetCSV,
  paidForItem,
  expenseTotal,
  expenseCSV,
  findFreeSpot,
  sizeText,
  removePresetPartitions,
  removePresetPlacements,
  partitionFromLine,
} from "./model.js?v=20261209-4";
import { icon, previewArt } from "./icons.js?v=20261209-4";
import { planSVG, PlanController } from "./plan.js?v=20261209-4";
import { ProjectSync } from "./sync.js?v=20261209-4";

const sync = new ProjectSync();
const ui = {
  tab: "plan",
  selected: null,
  catalog: "project",
  zoom: 1,
  panX: 0,
  panY: 0,
  grid: true,
  dims: true,
  snap: true,
  tool: null,
  draft: null,
  search: "",
  category: "",
  history: [],
  future: [],
  controller: null,
};
const app = document.querySelector("#app"),
  dialog = document.querySelector("#dialog");
const S = () => sync.state;
const tabs = [
  ["plan", "plan", "План помещения"],
  ["budget", "budget", "Смета"],
  ["equipment", "printer", "Оборудование"],
  ["suppliers", "contacts", "Поставщики"],
  ["start", "spark", "Что ещё нужно"],
];
const button = (label, action, style = "secondary", extra = "") =>
  `<button class="button ${style}" data-action="${action}" ${extra}>${label}</button>`;
const ib = (name, action, title, extra = "") =>
  `<button class="icon-button" data-action="${action}" title="${esc(title)}" aria-label="${esc(title)}" ${extra}>${icon(name)}</button>`;
const option = (value, current, label = value) =>
  `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
const EQUIPMENT_PHOTOS = {
  xerox: {
    path: "assets/equipment/xerox-color-550-user.png",
    type: "xerox",
    alt: "Xerox Color 550 — фото вашего аппарата",
  },
  citizen: {
    path: "assets/equipment/citizen-cl-s631ii-official.jpg",
    type: "citizen",
    alt: "Citizen CL-S631II — фото производителя",
  },
  sabtec: {
    path: "assets/equipment/sabtec-cr370.jpg",
    type: "sabtec",
    alt: "Sabtec CR-370 — автоматический биговщик с ручной подачей",
  },
};
const equipmentPhoto = (item) => EQUIPMENT_PHOTOS[item.preset] || null;
function equipmentArt(item) {
  const photo = equipmentPhoto(item);
  return photo
    ? `<a class="equipment-photo-frame ${photo.type}" href="${photo.path}" target="_blank" rel="noopener" aria-label="Открыть фото ${esc(item.name)}"><img src="${photo.path}" alt="${photo.alt}" loading="lazy" decoding="async"></a>`
    : previewArt(item.kind);
}
function toast(text) {
  const el = document.querySelector("#toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}
function commit(mutator, rerender = true) {
  const before = clone(S());
  mutator(S());
  commitFrom(before, rerender);
}
function commitFrom(before, rerender = true) {
  if (JSON.stringify(before) === JSON.stringify(S())) return;
  ui.history.push(before);
  if (ui.history.length > 60) ui.history.shift();
  ui.future = [];
  sync.changed(S());
  if (rerender) render();
}
function undo() {
  if (!ui.history.length) return;
  ui.future.push(clone(S()));
  sync.changed(ui.history.pop());
  render();
}
function redo() {
  if (!ui.future.length) return;
  ui.history.push(clone(S()));
  sync.changed(ui.future.pop());
  render();
}
function selected() {
  const p = S().placements.find((x) => x.id === ui.selected);
  return p ? { p, item: getItem(S(), p) } : { fixture: S().fixtures.find((x) => x.id === ui.selected) };
}
function status() {
  const e = document.querySelector("#sync-label");
  if (e) {
    e.dataset.status = sync.status;
    e.innerHTML =
      icon(
        sync.status === "offline" || sync.status === "conflict"
          ? "alert"
          : sync.status === "synced"
            ? "check"
            : "cloud",
        16,
      ) + `<span>${esc(sync.message || "Сохраняем…")}</span>`;
  }
}
function render() {
  ui.controller?.destroy();
  ui.controller = null;
  const s = S(),
    t = totals(s),
    tab = tabs.find((x) => x[0] === ui.tab);
  app.innerHTML = `<div class="app-shell"><aside class="sidebar"><a href="#" class="brand" data-action="home"><span class="brand-mark">${icon("plan", 28)}</span><span class="brand-name">типография<span>план запуска</span></span></a><div class="sidebar-project"><span class="eyebrow">РАБОЧИЙ ПРОЕКТ</span><button class="project-name" data-action="rename">${esc(s.title)} ${icon("edit", 14)}</button></div><nav class="sidebar-nav" aria-label="Разделы проекта">${tabs.map(([id, i, name]) => `<button class="nav-button ${ui.tab === id ? "active" : ""}" data-tab="${id}" ${ui.tab === id ? 'aria-current="page"' : ""}><span class="nav-icon">${icon(i)}</span>${name}${id === "budget" ? `<span class="nav-count">${s.items.length}</span>` : ""}</button>`).join("")}</nav><div class="sidebar-bottom"><div class="sidebar-summary"><span>Смета на запуск</span><strong>${rub(t.oneOff)}</strong><small>${t.unknown ? `${t.unknown} поз. без цены` : "Все цены заполнены"}</small><div class="mini-progress"><i style="width:${s.items.length ? Math.round(((s.items.length - t.unknown) / s.items.length) * 100) : 0}%"></i></div></div><p>Сначала план.<br>Потом большая история.</p><button class="sidebar-help" data-action="help">${icon("help", 17)} Как пользоваться</button></div></aside>
 <div class="main-shell"><header class="topbar"><div class="breadcrumb">Проект <span>/</span> <strong>${tab[2]}</strong></div><div class="topbar-actions"><button id="sync-label" class="sync-state" data-action="sync" title="Состояние сохранения"></button>${button(icon("share", 17) + "<span>Поделиться</span>", "share", "secondary")}<button class="avatar" data-action="editor" title="Имя участника">${esc((sync.editor === "Участник" ? "Я" : sync.editor).slice(0, 2).toUpperCase())}</button></div></header><main id="main">
 ${!sync.key ? `<div class="access-banner">${icon("cloud", 18)} <span>Локальный черновик. Для общей сметы откройте приглашение.</span>${button("Подключить проект", "connect", "small secondary")}</div>` : ""}
 ${sync.pendingConflict ? `<div class="conflict-banner">${icon("alert")} <span>Другой участник изменил те же данные. Ваши правки сохранены локально.</span>${button("Сверить", "conflict", "small secondary")}</div>` : ""}
 ${content()}</main></div></div>`;
  status();
  if (ui.tab === "plan") mountPlan();
}
function heading(title, subtitle, actions = "", eyebrow = "ПРОСТРАНСТВО ДЛЯ НОВОГО") {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="subtitle">${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;
}
function stats() {
  const s = S(),
    t = totals(s);
  return `<div class="stats-grid">${[
    [
      "План на запуск",
      rub(t.oneOff),
      t.unknown ? `${t.unknown} позиций без цены` : "Все цены внесены",
      "budget",
    ],
    [
      "Фактически оплачено",
      rub(expenseTotal(s)),
      `Платежей в журнале: ${(s.expenses || []).length}`,
      "check",
    ],
    ["Осталось по смете", rub(t.remaining), "С учётом платежей по позициям", "box"],
    ["Ежемесячно", rub(t.monthly), "Отдельно от разовых покупок", "cloud"],
  ]
    .map(
      ([label, val, note, i]) =>
        `<div class="stat-card"><span class="stat-label">${label}</span><span class="stat-icon">${icon(i)}</span><strong class="stat-value">${val}</strong><span class="stat-note">${note}</span></div>`,
    )
    .join("")}</div>`;
}

function content() {
  switch (ui.tab) {
    case "plan":
      return planPage();
    case "budget":
      return budgetPage();
    case "equipment":
      return equipmentPage();
    case "suppliers":
      return suppliersPage();
    case "start":
      return startPage();
  }
}
function planPage() {
  return (
    heading(
      "План помещения",
      "Выберите предмет в списке, и он встанет на свободное место. Тяните предмет, чтобы двигать. Квадратики на краях выбранного предмета меняют его размер.",
      button(icon("plus", 18) + " Новый предмет", "new-object", "primary"),
      "ПЛАНИРОВКА",
    ) +
    `<div class="plan-notice">${icon("plan", 18)}<span><strong>Помещение №2 · 78,85 м².</strong> Контур по плану этажа. Перегородки и двери рисуйте сами кнопками над планом.</span></div>
 <div class="plan-layout"><section class="panel catalog-panel"><div class="panel-head"><h2 class="panel-title">Предметы</h2>${ib("plus", "new-object", "Новый предмет с размерами")}</div><div class="catalog-tabs"><button class="chip ${ui.catalog === "project" ? "active" : ""}" data-catalog="project">Список</button><button class="chip ${ui.catalog === "furniture" ? "active" : ""}" data-catalog="furniture">Типовая мебель</button></div><div class="catalog-list">${catalogHTML()}</div><div class="catalog-bottom">${button(icon("plus", 16) + " Новый предмет с размерами", "new-object", "small secondary")}</div></section>
 <section class="panel canvas-panel"><div class="canvas-toolbar"><div class="row">${ib("undo", "undo", "Отменить", 'id="undo-button" ' + (!ui.history.length ? "disabled" : ""))}${ib("redo", "redo", "Повторить", !ui.future.length ? "disabled" : "")}<span class="toolbar-divider"></span><label class="toggle"><input type="checkbox" id="grid-toggle" ${ui.grid ? "checked" : ""}> Сетка</label><label class="toggle"><input type="checkbox" id="snap-toggle" ${ui.snap ? "checked" : ""}> Шаг 5 см</label><label class="toggle"><input type="checkbox" id="dims-toggle" ${ui.dims ? "checked" : ""}> Размеры</label></div><div class="row">${ib("minus", "zoom-out", "Уменьшить")}<span id="zoom-value">${Math.round(ui.zoom * 100)}%</span>${ib("plus", "zoom-in", "Увеличить")}${ib("fit", "fit", "Показать весь план")}</div></div><div class="canvas-tools"><button class="tool-button ${ui.tool === "partition" ? "active" : ""}" data-action="tool-partition" aria-pressed="${ui.tool === "partition"}">${icon("wall", 16)} Перегородка</button><button class="tool-button ${ui.tool === "door" ? "active" : ""}" data-action="tool-door" aria-pressed="${ui.tool === "door"}">${icon("door", 16)} Дверь</button><span class="tool-hint">${ui.tool === "partition" ? "Зажмите и тяните линию. Концы цепляются к стенам и другим перегородкам. Esc или кнопка ещё раз: готово." : ui.tool === "door" ? "Нажмите на план там, где нужна дверь." : "Перегородки и двери рисуете сами."}</span></div><div id="plan-canvas" class="plan-canvas ${ui.tool ? "drawing" : ""}"></div><div class="canvas-footer"><span><i class="legend-marker equipment"></i> Техника <i class="legend-marker furniture"></i> Мебель <i class="legend-marker fixture"></i> Помещение · размеры в см</span><button class="text-button" data-action="export-plan">${icon("download", 15)} Скачать план</button></div></section>
 <aside class="panel inspector" id="inspector">${inspectorHTML()}</aside></div><div id="plan-warnings">${warningHTML()}</div><p class="help-copy">Стрелки двигают выбранный предмет на 1 см, Shift + стрелки на 10 см. R поворачивает на 90°, Delete убирает с плана, Esc выключает рисование. Техника на столе двигается вместе со столом. Цифры у выбранного предмета показывают расстояние до стен и соседей.</p>`
  );
}
function catalogHTML() {
  if (ui.catalog === "furniture")
    return CATALOG.filter((x) => x.category === "Мебель")
      .map(
        (x) =>
          `<button class="catalog-card" data-preset="${x.preset}"><span class="catalog-icon">${icon(x.kind === "table" ? "table" : "box", 23)}</span><span><span class="catalog-title">${esc(x.name)}</span><span class="catalog-meta">${cm(x.width)} × ${cm(x.depth)} см · пример</span></span><span class="catalog-add">+</span></button>`,
      )
      .join("");
  const items = S().items.filter((x) => ["Оборудование", "Мебель"].includes(x.category));
  if (!items.length) return '<div class="empty-state">Пока нет предметов. Нажмите «Новый предмет».</div>';
  const groups = new Map(GROUP_ORDER.map((g) => [g, []]));
  for (const x of items) groups.get(groupOf(x)).push(x);
  return [...groups]
    .filter(([, list]) => list.length)
    .map(
      ([title, list]) =>
        `<div class="catalog-group"><div class="catalog-group-title">${title}<span>${list.length}</span></div>${list
          .map((x) => {
            const count = S().placements.filter((p) => p.itemId === x.id).length,
              done = count >= x.quantity;
            return `<button class="catalog-card ${done ? "is-placed" : ""}" data-place="${esc(x.id)}" title="${done ? "Показать на плане" : "Поставить на план"}"><span><span class="catalog-title">${esc(x.name)}</span><span class="catalog-meta"><span class="catalog-size">${sizeText(x.width, x.depth)} см</span>${x.estimated ? '<span class="catalog-flag">примерно</span>' : ""}<br>${count} из ${x.quantity} на плане${x.mount === "table" ? " · на столе" : ""}</span></span><span class="catalog-add">${done ? icon("check", 16) : "+"}</span></button>`;
          })
          .join("")}</div>`,
    )
    .join("");
}
const GROUP_ORDER = ["Техника", "Мебель", "Хранение", "Кухня и санузел"];
function groupOf(i) {
  if (["sink", "toilet", "fridge"].includes(i.kind) || /кухн/i.test(i.name)) return "Кухня и санузел";
  if (i.kind === "rack") return "Хранение";
  return i.category === "Оборудование" ? "Техника" : "Мебель";
}
function inspectorHTML() {
  const { p, item, fixture } = selected();
  if (fixture)
    return `<div class="panel-head"><h2 class="panel-title">Элемент помещения</h2>${ib("close", "deselect", "Снять выделение")}</div><div class="inspector-content"><h3>${esc(fixture.name)}</h3><p class="object-meta">${fixture.drawn ? "Нарисовано на плане. Тяните, чтобы двигать, квадратик меняет длину." : fixture.estimated ? "Размер и положение примерные" : "Размер по фото; положение предварительное"}</p>${propertyFields(fixture, true)}<div class="inspector-actions">${button(icon(fixture.locked ? "lock" : "unlock", 17) + (fixture.locked ? " Разблокировать" : " Зафиксировать"), "lock", "secondary")}${button("Убрать элемент", "remove-fixture", "ghost danger")}</div></div>`;
  if (!p || !item)
    return `<div class="panel-head"><h2 class="panel-title">Свойства объекта</h2></div><div class="empty-state">${icon("plan", 36)}<h3>Выберите предмет</h3><p>Нажмите на предмет на плане: появятся его размеры, расстояния до стен и квадратики для изменения размера.</p></div><div class="inspector-content"><div class="help-copy">Радиаторы и выступы тоже редактируются. По умолчанию они закреплены.</div></div>`;
  const parent = p.parentId ? S().placements.find((v) => v.id === p.parentId) : null;
  return `<div class="panel-head"><h2 class="panel-title">Выбранный объект</h2>${ib("close", "deselect", "Снять выделение")}</div><div class="inspector-preview">${previewArt(item.kind)}</div><div class="inspector-content"><span class="badge teal">${item.mount === "table" ? "На столе" : "На полу"}</span><h3 class="object-title">${esc(item.name)}</h3><p class="object-meta">${esc(item.specs || item.category)}</p>${item.estimated ? '<div class="badge warning">Габариты уточнить</div>' : ""}
 ${propertyFields({ ...p, width: item.width, depth: item.depth, height: item.height }, false)}${item.quantity > 1 ? `<p class="help-copy">Размер общий для всех ${item.quantity} шт. этой позиции.</p>` : ""}
 ${
   item.mount === "table"
     ? `<div class="field"><label for="parent-select">На каком столе</label><select id="parent-select" data-parent-select>${S()
         .placements.filter((x) => getItem(S(), x)?.kind === "table")
         .map((t) => option(t.id, p.parentId, getItem(S(), t).name))
         .join("")}</select></div>`
     : ""
 }
 <div class="property-section"><div class="row-between"><span>Цена за единицу</span><strong>${item.price === null ? "Не указана" : rub(item.price)}</strong></div>${button("Изменить позицию", "edit-selected", "small ghost")}</div><p class="help-copy">${esc(item.notes)}</p><div class="inspector-actions">${ib("rotate", "rotate", "Повернуть на 90°")}${ib("copy", "duplicate", "Дублировать предмет")}${ib(p.locked ? "lock" : "unlock", "lock", p.locked ? "Разблокировать" : "Закрепить")}${ib("trash", "remove-placement", "Убрать с плана")}</div></div>`;
}
function propertyFields(o, fixture) {
  const names =
    fixture && o.kind === "partition"
      ? ["Длина", "Толщина"]
      : fixture && o.kind === "door"
        ? ["Ширина проёма", "Толщина"]
        : ["Ширина", "Глубина"];
  return `<div class="property-section"><div class="property-section-title">Габариты, см</div><div class="field-grid">${[
    ["width", names[0]],
    ["depth", names[1]],
  ]
    .map(
      ([key, label]) =>
        `<div class="field"><label for="prop-${key}">${label}</label><input id="prop-${key}" data-prop="${key}" type="number" min="1" max="5000" step="0.1" value="${round(o[key])}"></div>`,
    )
    .join(
      "",
    )}</div><div class="property-section-title">${!fixture && o.parentId ? "Положение на столе" : "Положение в комнате"}, см</div><div class="field-grid">${[
    ["x", "X"],
    ["y", "Y"],
  ]
    .map(
      ([key, label]) =>
        `<div class="field"><label for="prop-${key}">${label}</label><input id="prop-${key}" data-prop="${key}" type="number" step="0.1" value="${round(o[key])}" ${o.locked ? "disabled" : ""}></div>`,
    )
    .join(
      "",
    )}</div><div class="field"><label for="prop-rotation">Поворот, °</label><input id="prop-rotation" data-prop="rotation" type="number" step="1" min="0" max="359" value="${((o.rotation % 360) + 360) % 360}" ${o.locked ? "disabled" : ""}></div></div>`;
}
function warningHTML() {
  const warnings = diagnostics(S());
  return warnings.length
    ? `<details class="warning-list"><summary>${icon("alert", 18)} ${warnings.length} замечаний к расстановке</summary>${warnings.map((w) => `<button class="warning-item" data-select="${esc(w.id)}">${esc(w.text)}</button>`).join("")}<p class="help-copy">Это геометрические подсказки, а не проверка норм. Место обслуживания и открывание дверей нужно сверить на месте.</p></details>`
    : "";
}
function mountPlan() {
  const el = document.querySelector("#plan-canvas");
  if (!el) return;
  drawPlan();
  ui.controller = new PlanController(
    el,
    S,
    () => ui.selected,
    (id) => {
      ui.selected = id;
      drawPlan();
      document.querySelector("#inspector").innerHTML = inspectorHTML();
    },
    (before) => commitFrom(before),
    () => drawPlan(),
    () => ui,
    {
      onDraft: (d) => {
        ui.draft = d;
        drawPlan();
      },
      onCreatePartition: (a, b) => {
        commit((s) => s.fixtures.push({ id: uid(), ...partitionFromLine(a, b) }));
      },
      onPlaceDoor: (q) => {
        let id;
        commit((s) => {
          id = uid();
          s.fixtures.push({ id, name: "Дверь", kind: "door", x: round(q.x - 40), y: round(q.y - 5), width: 80, depth: 10, rotation: 0, locked: false, drawn: true });
        }, false);
        ui.tool = null;
        ui.selected = id;
        render();
        toast("Дверь на плане. R поворачивает, квадратик меняет ширину проёма.");
      },
    },
  );
}
function drawPlan() {
  const el = document.querySelector("#plan-canvas");
  if (!el) return;
  el.innerHTML = planSVG(S(), ui.selected, ui);
  // Подписи размеров держат одинаковый размер на экране: узнаём, сколько пикселей в сантиметре плана.
  const px = el.querySelector("svg")?.getScreenCTM()?.a;
  if (px && (!ui.unitPx || Math.abs(px - ui.unitPx) / ui.unitPx > 0.04)) {
    ui.unitPx = px;
    el.innerHTML = planSVG(S(), ui.selected, ui);
  }
}

function budgetPage() {
  return (
    heading(
      "Смета и расходы",
      "Добавляйте позиции вручную и фиксируйте фактические платежи.",
      button(icon("download", 17) + " Смета CSV", "export-csv", "secondary") +
        button(icon("plus", 18) + " Добавить позицию", "add-item", "secondary") +
        button(icon("plus", 18) + " Записать расход", "add-expense", "primary"),
      "БЮДЖЕТ ПРОЕКТА",
    ) +
    stats() +
    `<section class="panel"><div class="budget-toolbar"><div class="search-field">${icon("search", 18)}<input id="budget-search" type="search" placeholder="Найти позицию" aria-label="Поиск по смете" value="${esc(ui.search)}"></div><select id="budget-category" aria-label="Категория сметы"><option value="">Все категории</option>${CATEGORIES.map((c) => option(c, ui.category)).join("")}</select><span class="muted">${S().items.length} позиций</span></div><div class="table-wrap"><table class="budget-table"><thead><tr><th>Позиция</th><th>Кол-во</th><th>Цена, ₽</th><th>План / оплачено</th><th>Статус</th><th></th></tr></thead><tbody id="budget-rows">${budgetRows()}</tbody></table></div><div class="budget-footer"><span>${totals(S()).unknown ? "Позиции без цены пока не включены в итог." : "Все плановые цены заполнены."}</span><strong>Разово: ${rub(totals(S()).oneOff)}</strong></div></section>` +
    expenseSection()
  );
}
function expenseSection() {
  const rows = [...(S().expenses || [])].sort((a, b) => b.date.localeCompare(a.date));
  return `<section class="panel expense-panel"><div class="panel-head expense-heading"><div><h2 class="panel-title">Фактические расходы</h2><p class="help-copy">Каждый платёж — отдельная запись. Привяжите его к позиции, чтобы уменьшить остаток по смете.</p></div><div class="row">${button("Расходы CSV", "export-expenses", "small secondary")}${button(icon("plus", 16) + " Записать расход", "add-expense", "small primary")}</div></div>${rows.length ? `<div class="table-wrap"><table class="budget-table expense-table"><thead><tr><th>Дата</th><th>Расход</th><th>Сумма</th><th>Позиция сметы</th><th></th></tr></thead><tbody>${rows.map((e) => `<tr><td class="expense-date">${esc(e.date.split("-").reverse().join("."))}</td><td><strong>${esc(e.name)}</strong><div class="row-meta">${esc(e.category)}</div>${e.note ? `<p class="expense-note">${esc(e.note)}</p>` : ""}</td><td class="amount">${rub(e.amount)}</td><td>${esc(S().items.find((i) => i.id === e.itemId)?.name || "Без привязки")}</td><td><div class="row-actions">${ib("edit", "edit-expense", "Изменить расход " + e.name, `data-id="${e.id}"`)}${ib("trash", "delete-expense", "Удалить расход " + e.name, `data-id="${e.id}"`)}</div></td></tr>`).join("")}</tbody></table></div>` : '<div class="expense-empty"><p>Платежи пока не записаны.</p><span>Например: аванс за принтер, доставка, ремонт или покупка бумаги.</span></div>'}<div class="budget-footer"><span>Учтено по журналу</span><strong>${rub(expenseTotal(S()))}</strong></div></section>`;
}

function budgetRows() {
  const rows = S().items.filter(
    (i) =>
      (!ui.category || i.category === ui.category) &&
      `${i.name} ${i.notes}`.toLowerCase().includes(ui.search.toLowerCase()),
  );
  return (
    rows
      .map(
        (i) =>
          `<tr><td><input class="cell-input name-input" aria-label="Название ${esc(i.name)}" data-item="${i.id}" data-item-field="name" value="${esc(i.name)}"><div class="row-meta">${esc(i.category)}${i.recurring ? " · ежемесячно" : ""}${i.unit ? " · " + esc(i.unit) : ""}${safeURL(i.source) ? ` · <a href="${esc(safeURL(i.source))}" target="_blank" rel="noreferrer">Ссылка</a>` : ""}${i.alternatives?.length ? " · есть варианты" : ""}</div></td><td><input class="cell-input quantity-input" aria-label="Количество ${esc(i.name)}" data-item="${i.id}" data-item-field="quantity" type="number" min="1" max="10000" value="${i.quantity}"></td><td><input class="cell-input price-input" aria-label="Цена ${esc(i.name)}" data-item="${i.id}" data-item-field="price" inputmode="decimal" placeholder="Не указана" value="${i.price === null ? "" : i.price}"></td><td class="amount">${i.price === null ? '<span class="muted">—</span>' : rub(i.price * i.quantity)}${paidForItem(S(), i.id) ? `<div class="row-meta paid-meta">Оплачено ${rub(paidForItem(S(), i.id))}</div>` : ""}</td><td><select class="status-select" aria-label="Статус ${esc(i.name)}" data-item="${i.id}" data-item-field="status">${STATUSES.map((x) => option(x, i.status)).join("")}</select></td><td><div class="row-actions">${ib("check", "pay-item", "Записать платёж: " + i.name, `data-id="${i.id}"`)}${ib("edit", "edit-item", "Редактировать " + i.name, `data-id="${i.id}"`)}${ib("trash", "delete-item", "Удалить " + i.name, `data-id="${i.id}"`)}</div></td></tr>`,
      )
      .join("") || '<tr><td colspan="6" class="table-empty">Ничего не найдено</td></tr>'
  );
}
function equipmentPage() {
  const items = S().items.filter((i) => ["Оборудование", "Мебель"].includes(i.category));
  return (
    heading(
      "Техника и рабочие места",
      "Выбранное оборудование и то, что ещё предстоит подобрать.",
      button(icon("plus", 18) + " Добавить", "add-item", "primary"),
      "ОСНАЩЕНИЕ ТИПОГРАФИИ",
    ) +
    `<div class="equip-grid">${items
      .map((i) => {
        const photo = equipmentPhoto(i),
          placed = S().placements.filter((p) => p.itemId === i.id).length;
        return `<article class="equip-card"><div class="equip-thumb ${photo ? "has-photo" : ""}">${equipmentArt(i)}</div><div class="equip-info"><div class="equip-top"><span>${esc(i.category)}</span><span>${i.quantity} ${esc(i.unit || "шт.")} · на плане ${placed}</span></div><h2 class="equip-name">${esc(i.name)}</h2>${i.specs || i.notes ? `<p class="equip-specs" title="${esc(i.specs || i.notes)}">${esc(i.specs || i.notes)}</p>` : ""}<div class="equip-meta"><span class="equip-size ${i.estimated ? "warn" : ""}">${sizeText(i.width, i.depth)} см${i.estimated ? " · уточнить" : ""}</span><strong>${i.price === null ? "Цена не указана" : rub(i.price)}</strong></div><div class="equip-actions">${button("На план", "place-item", "small secondary", `data-id="${i.id}"`)}${button("Изменить", "edit-item", "small ghost", `data-id="${i.id}"`)}${safeURL(i.source) ? `<a class="text-button" href="${esc(safeURL(i.source))}" target="_blank" rel="noreferrer">${icon("link", 14)} Источник</a>` : ""}</div></div></article>`;
      })
      .join("")}</div>`
  );
}
function suppliersPage() {
  return (
    heading(
      "Хорошие контакты под рукой",
      "Материалы, расходники и поставщики для вашей типографии.",
      button(icon("plus", 18) + " Добавить контакт", "add-supplier", "primary"),
      "СНАБЖЕНИЕ",
    ) +
    `<div class="suppliers-grid">${
      S()
        .suppliers.map(
          (x) =>
            `<article class="panel supplier-card"><div class="supplier-icon">${icon("contacts", 25)}</div><span class="supplier-type">${esc(x.category)}</span><h2 class="supplier-name">${esc(x.name)}</h2>${x.phone ? `<a class="contact-link" href="tel:${esc(x.phone.replace(/[^+\d]/g, ""))}">${icon("phone", 17)} ${esc(x.phone)}</a>` : ""}${safeURL(x.url) ? `<a class="contact-link" href="${esc(safeURL(x.url))}" target="_blank" rel="noreferrer">${icon("link", 17)} ${esc(new URL(x.url).hostname)}</a>` : ""}<p class="supplier-note">${esc(x.notes)}</p><div class="supplier-actions">${button("Редактировать", "edit-supplier", "small ghost", `data-id="${x.id}"`)}${ib("trash", "delete-supplier", "Удалить контакт", `data-id="${x.id}"`)}</div></article>`,
        )
        .join("") ||
      '<div class="panel empty-state"><h2>Поставщики появятся здесь</h2><p>Добавьте контакт или откройте общий проект по приглашению.</p></div>'
    }</div>`
  );
}

function startPage() {
  return (
    heading(
      "Небольшая типография. Продуманный старт.",
      "Дополнения к вашему списку. Добавляйте только то, что нужно вашим заказам.",
      "",
      "ПЛАН ЗАПУСКА",
    ) +
    `<div class="plan-notice">${icon("spark", 18)}<span>Сначала уточните функции двух плоттеров, формат переплёта и совместимость ламинатора с фольгой. Сканер отдельно не нужен: он уже есть в Xerox.</span></div><div class="recommendation-grid">${RECOMMENDATIONS.map(
      (x) => {
        const added = S().items.some(
          (i) => i.recommendationId === x.id || (x.preset && i.preset === x.preset),
        );
        return `<article class="panel recommendation-card"><span class="priority ${x.priority === "До открытия" ? "essential" : ""}">${x.priority}</span><h2 class="recommendation-title">${x.name}</h2><p class="recommendation-why">${x.why}</p><div class="recommendation-footer">${button(added ? icon("check", 16) + " В смете" : icon("plus", 16) + " В смету", "add-recommendation", added ? "small ghost" : "small secondary", `data-id="${x.id}" ${added ? "disabled" : ""}`)}</div></article>`;
      },
    ).join("")}</div>`
  );
}

function showDialog(title, body, footer = "", form = "") {
  dialog.innerHTML = `${form ? `<form data-form="${form}">` : ""}<div class="dialog-header"><h2 id="dialog-title">${title}</h2>${ib("close", "close-dialog", "Закрыть", 'type="button"')}</div><div class="dialog-body">${body}<p class="form-error" id="form-error" role="alert"></p></div>${footer ? `<div class="dialog-footer">${footer}</div>` : ""}${form ? "</form>" : ""}`;
  if (!dialog.open) dialog.showModal();
}
function field(name, label, value = "", type = "text", attrs = "") {
  return `<div class="field"><label for="field-${name}">${label}</label><input id="field-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}></div>`;
}
const OBJECT_KINDS = [
  ["table", "Стол", "Мебель"],
  ["rack", "Стеллаж или полка", "Мебель"],
  ["wardrobe", "Шкаф или тумба", "Мебель"],
  ["chair", "Стул или кресло", "Мебель"],
  ["sofa", "Диван", "Мебель"],
  ["custom", "Техника", "Оборудование"],
  ["custom-furniture", "Другое", "Мебель"],
];
function newObjectDialog() {
  showDialog(
    "Новый предмет",
    `<div class="form-stack">${field("name", "Название", "", "text", 'required maxlength="250" placeholder="Например, тумба под резак"')}<div class="field-grid three">${field("width", "Ширина, см", "", "number", 'required min="5" max="2000" step="0.1" inputmode="decimal" placeholder="80"')}${field("depth", "Глубина, см", "", "number", 'required min="5" max="2000" step="0.1" inputmode="decimal" placeholder="60"')}${field("height", "Высота, см", "", "number", 'min="1" max="2000" step="0.1" inputmode="decimal" placeholder="необяз."')}</div><div class="field-grid"><div class="field"><label for="field-kind">Что это</label><select id="field-kind" name="kind">${OBJECT_KINDS.map(([v, l]) => option(v, "table", l)).join("")}</select></div>${field("quantity", "Сколько штук", 1, "number", 'required min="1" max="50"')}</div><label class="toggle"><input name="place" type="checkbox" checked> Сразу поставить на план</label><p class="help-copy">Ширина считается слева направо, глубина от стены к проходу. Предмет появится и в смете, цену можно добавить позже.</p></div>`,
    button("Отмена", "close-dialog", "secondary", 'type="button"') +
      '<button class="button primary" type="submit">Добавить</button>',
    "object",
  );
  document.querySelector("#field-name")?.focus();
}
function itemDialog(id) {
  const item = S().items.find((x) => x.id === id) || makeItem(null);
  ui.dialogItemId = id || null;
  showDialog(
    id ? "Изменить позицию" : "Добавить в смету",
    `<div class="form-stack">${field("name", "Название", item.name === "Новая позиция" ? "" : item.name, "text", 'required maxlength="250" placeholder="Например, бумага А3 300 г/м²"')}<div class="field-grid"><div class="field"><label>Категория</label><select name="category">${CATEGORIES.map((c) => option(c, item.category)).join("")}</select></div><div class="field"><label>Статус</label><select name="status">${STATUSES.map((c) => option(c, item.status)).join("")}</select></div></div><div class="field-grid">${field("quantity", "Количество", item.quantity, "number", 'required min="1" max="10000"')}${field("price", "Цена за единицу, ₽", item.price ?? "", "text", 'inputmode="decimal" placeholder="Пока неизвестна"')}</div><label class="toggle"><input name="recurring" type="checkbox" ${item.recurring ? "checked" : ""}> Ежемесячный расход</label>${field("source", "Ссылка на товар / источник", item.source, "url", 'placeholder="https://…"')}${item.alternatives?.length ? `<div class="help-copy">Другие варианты: ${item.alternatives.map((a) => (safeURL(a.url) ? `<a href="${esc(safeURL(a.url))}" target="_blank" rel="noreferrer">${esc(a.name)}</a>` : "")).join(" · ")}</div>` : ""}<div class="field"><label>Поставщик</label><select name="supplierId">${option("", item.supplierId, "Не выбран")}${S()
      .suppliers.map((x) => option(x.id, item.supplierId, x.name))
      .join(
        "",
      )}</select></div><details><summary>Размеры и размещение на плане</summary><div class="field-grid">${field("width", "Ширина, см", item.width, "number", 'min="1" max="5000" step="0.1" required')}${field("depth", "Глубина, см", item.depth, "number", 'min="1" max="5000" step="0.1" required')}${field("height", "Высота, см", item.height, "number", 'min="1" max="5000" step="0.1" required')}<div class="field"><label>Размещение</label><select name="mount">${option("floor", item.mount, "На полу")}${option("table", item.mount, "На столе")}</select></div></div><div class="field"><label>Тип предмета</label><select name="kind">${[
      ["custom", "Предмет"],
      ["table", "Стол"],
      ["rack", "Стеллаж / тумба"],
      ["xerox", "Бумажный принтер"],
      ["ribbon", "Принтер лент"],
      ["plotter", "Плоттер"],
      ["laminator", "Ламинатор"],
      ["binder", "Брошюратор"],
      ["cutter", "Резак / доска"],
      ["creaser", "Биговщик"],
      ["chair", "Кресло"],
      ["computer", "Компьютер"],
      ["press", "Пресс"],
      ["sofa", "Диван"],
      ["wardrobe", "Шкаф"],
      ["toilet", "Унитаз"],
      ["sink", "Мойка"],
      ["fridge", "Холодильник"],
    ]
      .map(([v, l]) => option(v, item.kind, l))
      .join(
        "",
      )}</select></div><label class="toggle"><input name="estimated" type="checkbox" ${item.estimated ? "checked" : ""}> Размеры предварительные</label></details><div class="field"><label>Примечание</label><textarea name="notes" rows="3" maxlength="4000">${esc(item.notes)}</textarea></div></div>`,
    button("Отмена", "close-dialog", "secondary", 'type="button"') +
      '<button class="button primary" type="submit">Сохранить</button>',
    "item",
  );
}
function expenseDialog(id, itemId = "") {
  const old = (S().expenses || []).find((e) => e.id === id),
    item = S().items.find((i) => i.id === itemId);
  const today = new Date(),
    date = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
  const entry = old || {
    name: item?.name || "",
    date,
    amount: "",
    category: item?.category || "Прочее",
    itemId: item?.id || "",
    note: "",
  };
  ui.dialogExpenseId = id || null;
  showDialog(
    id ? "Изменить расход" : "Записать фактический расход",
    `<div class="form-stack">${field("name", "За что заплатили", entry.name, "text", 'required maxlength="250" placeholder="Например, аванс за Xerox"')}<div class="field-grid">${field("amount", "Сумма платежа, ₽", entry.amount, "text", 'required inputmode="decimal" placeholder="Например, 50 000"')}${field("date", "Дата", entry.date, "date", "required")}</div><div class="field-grid"><div class="field"><label for="expense-category">Категория</label><select id="expense-category" name="category">${CATEGORIES.map((c) => option(c, entry.category)).join("")}</select></div><div class="field"><label for="expense-item">Позиция сметы</label><select id="expense-item" name="itemId">${option("", entry.itemId, "Без привязки")}${S()
      .items.map((i) => option(i.id, entry.itemId, i.name))
      .join(
        "",
      )}</select></div></div><div class="field"><label for="expense-note">Примечание</label><textarea id="expense-note" name="note" rows="3" maxlength="4000" placeholder="Аванс, доставка, номер заказа…">${esc(entry.note)}</textarea></div><p class="help-copy">Запись хранит уже совершённый платёж. Плановая цена позиции остаётся прежней.</p></div>`,
    button("Отмена", "close-dialog", "secondary", 'type="button"') +
      '<button class="button primary" type="submit">Сохранить расход</button>',
    "expense",
  );
}
function supplierDialog(id) {
  const x = S().suppliers.find((s) => s.id === id) || {
    name: "",
    category: "",
    phone: "",
    url: "",
    notes: "",
  };
  ui.dialogSupplierId = id || null;
  showDialog(
    id ? "Изменить контакт" : "Новый поставщик",
    `<div class="form-stack">${field("name", "Имя или компания", x.name, "text", 'required maxlength="150"')}${field("category", "Что поставляет", x.category, "text", 'maxlength="200"')}${field("phone", "Телефон", x.phone, "tel", 'maxlength="40"')}${field("url", "Сайт", x.url, "url", 'placeholder="https://…"')}<div class="field"><label>Примечание</label><textarea name="notes" rows="3" maxlength="4000">${esc(x.notes)}</textarea></div></div>`,
    button("Отмена", "close-dialog", "secondary", 'type="button"') +
      '<button class="button primary" type="submit">Сохранить контакт</button>',
    "supplier",
  );
}
function shareDialog() {
  showDialog(
    "Общий проект",
    sync.key
      ? `<p>Все, у кого есть эта ссылка, смогут редактировать смету, контакты и план. Изменения автоматически появляются на других устройствах.</p><div class="field"><label>Ссылка с доступом к проекту</label><input class="share-link" id="share-url" readonly value="${esc(sync.shareURL())}"></div>${button(icon("copy", 17) + " Скопировать ссылку", "copy-link", "primary")}<hr><p class="help-copy">Файл проекта — резервная копия без ключа доступа. Сохранённые файлы не обновляются автоматически.</p><div class="row">${button(icon("download", 17) + " Скачать проект", "export-json", "secondary")}${button(icon("upload", 17) + " Загрузить файл", "import-json", "ghost")}</div>`
      : `<p>Сейчас открыт локальный черновик. Общий проект доступен по приглашению.</p>${button("Вставить ссылку проекта", "connect", "primary")}<hr>${button("Скачать локальный проект", "export-json", "secondary")}`,
  );
}
function conflictDialog() {
  showDialog(
    "Изменения пересеклись",
    `<p>Другой участник изменил те же поля. Чтобы не потерять данные, автоматическая запись остановлена.</p><p class="help-copy">Разные изменения объединяются автоматически. Для совпавших полей выберите, чью версию оставить. Копия ваших данных сохранена в этом браузере.</p><div class="row">${button("Скачать мою копию", "export-json", "secondary")}</div>`,
    button("Оставить общие значения", "conflict-remote", "secondary") +
      button("Оставить мои значения", "conflict-local", "primary"),
  );
}
function placeItem(id) {
  const item = S().items.find((x) => x.id === id);
  if (!item) return;
  const placed = S().placements.filter((x) => x.itemId === id);
  if (placed.length >= item.quantity) {
    ui.tab = "plan";
    ui.selected = placed[0].id;
    render();
    toast("Все экземпляры уже на плане. Можно дублировать предмет.");
    return;
  }
  if (item.mount === "table") {
    const tables = S().placements.filter((p) => getItem(S(), p)?.kind === "table");
    ui.placeItemId = id;
    showDialog(
      "Разместить на столе",
      `<p><strong>${esc(item.name)}</strong> должен находиться на столешнице. Габариты: ${cm(item.width)} × ${cm(item.depth)} см${item.estimated ? " — предварительные" : ""}.</p><div class="field"><label>Выберите стол</label><select name="parentId">${tables.map((p) => option(p.id, "", getItem(S(), p).name + " · " + cm(getItem(S(), p).width) + " × " + cm(getItem(S(), p).depth) + " см")).join("")}${option("new", "", "Добавить новый рабочий стол")}</select></div>`,
      button("Отмена", "close-dialog", "secondary", 'type="button"') +
        '<button class="button primary" type="submit">Разместить</button>',
      "place",
    );
    return;
  }
  addPlacement(item, null);
}
// Центр видимой части плана: туда ставим новый предмет.
function viewCenter() {
  // Без сдвига и увеличения ставим в середину зала, иначе в центр того, что видно на экране.
  if (!ui.panX && !ui.panY && ui.zoom === 1) return null;
  const r = S().room;
  return { x: r.width / 2 + (ui.panX || 0), y: r.length / 2 + (ui.panY || 0) };
}
function addPlacement(item, parentId) {
  let newId;
  commit((s) => {
    newId = uid();
    s.placements.push({
      id: newId,
      itemId: item.id,
      ...(parentId ? { x: 10, y: 10 } : findFreeSpot(s, item.width, item.depth, viewCenter())),
      rotation: 0,
      parentId,
      locked: false,
    });
  });
  ui.tab = "plan";
  ui.selected = newId;
  render();
}
function removePlacement() {
  const { p, item } = selected();
  if (!p) return;
  const children = S().placements.filter((x) => x.parentId === p.id);
  if (
    children.length &&
    !confirm("Убрать стол вместе с размещённой на нём техникой? Все позиции останутся в смете.")
  )
    return;
  commit((s) => {
    s.placements = s.placements.filter((x) => x.id !== p.id && x.parentId !== p.id);
  });
  ui.selected = null;
  render();
}
function exportFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function exportPlan() {
  let svg = planSVG(S(), null, { grid: true, zoom: 1 });
  const style =
    "<style>.zone-label{fill:#786775;font:24px Arial}.opening-label{fill:#61717a;font:22px Arial}.wall{fill:none;stroke:#627372;stroke-width:7}.wall-dashed{fill:none;stroke:#627372;stroke-width:4;stroke-dasharray:8 5}.door-arc{fill:none;stroke:#9ba9a3;stroke-width:2;stroke-dasharray:7 5}.dimension{fill:none;stroke:#82918c;stroke-width:1}.dimension-label{fill:#53645f;stroke:none;font:17px Arial}.object-label{fill:#233b35;font:17px Arial}.room-label{fill:#c6cfcb;font:19px Arial;letter-spacing:3px}.small-label{fill:#c6cfcb;font:14px Arial}</style>";
  svg = svg.replace("<defs>", style + "<defs>");
  exportFile("План типографии — предварительный.svg", svg, "image/svg+xml");
}

app.addEventListener("click", (e) => handleClick(e));
dialog.addEventListener("click", (e) => handleClick(e));
async function handleClick(e) {
  const target = e.target.closest("button,a");
  if (!target) return;
  if (target.dataset.tab) {
    e.preventDefault();
    ui.tab = target.dataset.tab;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (target.dataset.catalog) {
    ui.catalog = target.dataset.catalog;
    render();
    return;
  }
  if (target.dataset.preset) {
    const item = makeItem(target.dataset.preset);
    commit((s) => s.items.push(item));
    placeItem(item.id);
    return;
  }
  if (target.dataset.place) {
    placeItem(target.dataset.place);
    return;
  }
  if (target.dataset.select) {
    ui.selected = target.dataset.select;
    render();
    return;
  }
  const action = target.dataset.action,
    id = target.dataset.id;
  if (!action) return;
  e.preventDefault();
  switch (action) {
    case "home":
    case "go-plan":
      ui.tab = "plan";
      render();
      break;
    case "undo":
      undo();
      break;
    case "redo":
      redo();
      break;
    case "catalog":
      ui.catalog = "furniture";
      render();
      document.querySelector(".catalog-panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      break;
    case "deselect":
      ui.selected = null;
      render();
      break;
    case "zoom-in":
      ui.zoom = clamp(ui.zoom + 0.15, 0.5, 2.5);
      drawPlan();
      document.querySelector("#zoom-value").textContent = Math.round(ui.zoom * 100) + "%";
      break;
    case "zoom-out":
      ui.zoom = clamp(ui.zoom - 0.15, 0.5, 2.5);
      drawPlan();
      document.querySelector("#zoom-value").textContent = Math.round(ui.zoom * 100) + "%";
      break;
    case "fit":
      ui.zoom = 1;
      ui.panX = ui.panY = 0;
      drawPlan();
      document.querySelector("#zoom-value").textContent = "100%";
      break;
    case "rotate": {
      const { p, fixture } = selected(),
        x = p || fixture;
      if (x && !x.locked) commit(() => (x.rotation = (x.rotation + 90) % 360));
      break;
    }
    case "lock": {
      const { p, fixture } = selected(),
        x = p || fixture;
      if (x) commit(() => (x.locked = !x.locked));
      break;
    }
    case "duplicate": {
      const { p, item } = selected();
      if (!p) return;
      let newId;
      commit((s) => {
        newId = uid();
        s.placements.push({
          ...clone(p),
          id: newId,
          x: p.x + (p.parentId ? 5 : 20),
          y: p.y + (p.parentId ? 5 : 20),
          locked: false,
        });
        item.quantity = Math.max(item.quantity, s.placements.filter((x) => x.itemId === item.id).length);
      });
      ui.selected = newId;
      render();
      break;
    }
    case "remove-placement":
      removePlacement();
      break;
    case "remove-fixture": {
      if (confirm("Убрать этот элемент помещения?"))
        commit((s) => (s.fixtures = s.fixtures.filter((x) => x.id !== ui.selected)));
      ui.selected = null;
      render();
      break;
    }
    case "add-expense":
      expenseDialog();
      break;
    case "edit-expense":
      expenseDialog(id);
      break;
    case "pay-item":
      expenseDialog(null, id);
      break;
    case "delete-expense":
      if (confirm("Удалить запись о расходе? Это можно отменить."))
        commit((s) => (s.expenses = s.expenses.filter((x) => x.id !== id)));
      break;
    case "add-item":
      itemDialog();
      break;
    case "new-object":
      newObjectDialog();
      break;
    case "tool-partition":
    case "tool-door": {
      const t = action === "tool-partition" ? "partition" : "door";
      ui.tool = ui.tool === t ? null : t;
      ui.selected = null;
      ui.draft = null;
      render();
      break;
    }
    case "edit-item":
      itemDialog(id);
      break;
    case "edit-selected":
      itemDialog(selected().item?.id);
      break;
    case "place-item":
      placeItem(id);
      break;
    case "delete-item": {
      const item = S().items.find((x) => x.id === id);
      if (item && confirm(`Удалить «${item.name}» из сметы и с плана?`)) {
        commit((s) => {
          const pids = s.placements.filter((x) => x.itemId === id).map((x) => x.id);
          s.placements = s.placements.filter((x) => x.itemId !== id && !pids.includes(x.parentId));
          s.items = s.items.filter((x) => x.id !== id);
        });
      }
      break;
    }
    case "add-supplier":
      supplierDialog();
      break;
    case "edit-supplier":
      supplierDialog(id);
      break;
    case "delete-supplier":
      if (confirm("Удалить контакт? Позиции сметы сохранятся."))
        commit((s) => {
          s.suppliers = s.suppliers.filter((x) => x.id !== id);
          s.items.forEach((i) => {
            if (i.supplierId === id) i.supplierId = "";
          });
        });
      break;
    case "add-recommendation": {
      const rec = RECOMMENDATIONS.find((x) => x.id === id);
      if (rec) {
        commit((s) =>
          s.items.push(
            makeItem(rec.preset || { ...rec, notes: rec.why }, {
              recommendationId: rec.id,
              recurring: !!rec.recurring,
            }),
          ),
        );
        toast("Добавлено в смету");
      }
      break;
    }
    case "close-dialog":
      dialog.close();
      break;
    case "share":
      shareDialog();
      break;
    case "copy-link":
      try {
        await navigator.clipboard.writeText(sync.shareURL());
        toast("Ссылка общего проекта скопирована");
      } catch {
        document.querySelector("#share-url")?.select();
        toast("Выделенная ссылка готова к копированию");
      }
      break;
    case "connect":
      showDialog(
        "Подключить общий проект",
        field(
          "invitation",
          "Вставьте ссылку приглашения",
          "",
          "text",
          'required placeholder="https://…/#key=…"',
        ),
        '<button class="button primary" type="submit">Открыть проект</button>',
        "connect",
      );
      break;
    case "conflict":
      conflictDialog();
      break;
    case "conflict-local":
      sync.resolveConflict(true);
      dialog.close();
      render();
      break;
    case "conflict-remote":
      sync.resolveConflict(false);
      dialog.close();
      render();
      break;
    case "editor":
      showDialog(
        "Ваше имя",
        field(
          "editor",
          "Имя участника",
          sync.editor === "Участник" ? "" : sync.editor,
          "text",
          'maxlength="60" placeholder="Как вас зовут"',
        ),
        '<button class="button primary" type="submit">Сохранить</button>',
        "editor",
      );
      break;
    case "rename":
      showDialog(
        "Название проекта",
        field("title", "Название", S().title, "text", 'required maxlength="160"'),
        '<button class="button primary" type="submit">Сохранить</button>',
        "rename",
      );
      break;
    case "export-json":
      exportFile("Типография — проект.json", JSON.stringify(S(), null, 2), "application/json");
      break;
    case "export-expenses":
      exportFile("Фактические расходы типографии.csv", expenseCSV(S()), "text/csv;charset=utf-8");
      break;
    case "export-csv":
      exportFile("Смета типографии.csv", budgetCSV(S()), "text/csv;charset=utf-8");
      break;
    case "export-plan":
      exportPlan();
      break;
    case "import-json":
      document.querySelector("#import-file").click();
      break;
    case "sync":
      if (sync.pendingConflict) conflictDialog();
      else if (sync.status === "locked")
        showDialog(
          "Нет доступа",
          "<p>Откройте проект по полной ссылке, которую вам отправили.</p>",
          button("Вставить ссылку", "connect", "primary"),
        );
      else {
        await sync.pull();
        if (sync.dirty) await sync.save();
        toast(sync.message || "Проект сохранён");
      }
      break;
    case "help":
      showDialog(
        "Как работать с проектом",
        `<div class="form-stack"><p><strong>Смета.</strong> Вносите количество, цену и статус. Пустая цена означает, что её ещё нужно уточнить.</p><p><strong>План.</strong> Выберите предмет из сметы и перетащите его. Размеры и поворот меняются справа. Настольная техника прикрепляется к столу.</p><p><strong>Общий доступ.</strong> Отправьте ссылку через «Поделиться». Изменения синхронизируются каждые несколько секунд. При отсутствии сети остаётся локальная копия.</p><p><strong>Резервная копия.</strong> Скачайте JSON-проект. Смету можно выгрузить в CSV, план — в SVG.</p><p><strong>Расходы.</strong> Нажмите «Записать расход»: укажите дату и сумму. Платёж можно связать с позицией сметы, изменить или удалить.</p></div>`,
      );
      break;
  }
}

app.addEventListener("input", (e) => {
  if (e.target.id === "budget-search") {
    ui.search = e.target.value;
    document.querySelector("#budget-rows").innerHTML = budgetRows();
  }
});
app.addEventListener("change", (e) => {
  const el = e.target;
  if (el.id === "budget-category") {
    ui.category = el.value;
    document.querySelector("#budget-rows").innerHTML = budgetRows();
    return;
  }
  if (el.id === "grid-toggle" || el.id === "snap-toggle" || el.id === "dims-toggle") {
    ui[{ "grid-toggle": "grid", "snap-toggle": "snap", "dims-toggle": "dims" }[el.id]] = el.checked;
    drawPlan();
    return;
  }
  if (el.dataset.itemField) {
    const item = S().items.find((x) => x.id === el.dataset.item);
    if (!item) return;
    const k = el.dataset.itemField;
    let val = el.value;
    if (k === "price") {
      val = val.trim() === "" ? null : number(val, -1);
      if (val !== null && (val < 0 || val > 1e10)) {
        toast("Введите корректную цену");
        el.value = item.price ?? "";
        return;
      }
    }
    if (k === "quantity") {
      val = Math.round(clamp(number(val, 1), 1, 10000));
      const count = S().placements.filter((x) => x.itemId === item.id).length;
      if (val < count) {
        toast("Сначала уберите лишние экземпляры с плана");
        el.value = item.quantity;
        return;
      }
    }
    if (k === "name" && !val.trim()) {
      el.value = item.name;
      return;
    }
    commit(() => (item[k] = typeof val === "string" ? val.trim() : val));
    return;
  }
  if (el.dataset.prop) {
    const { p, item, fixture } = selected(),
      key = el.dataset.prop;
    const val = number(el.value, NaN);
    if (!Number.isFinite(val)) {
      render();
      return;
    }
    if (["width", "depth"].includes(key) && (val < 1 || val > 5000)) {
      render();
      return;
    }
    commit(() => {
      if (fixture) fixture[key] = key === "rotation" ? ((val % 360) + 360) % 360 : round(val);
      else if (item && p) {
        if (["width", "depth"].includes(key)) item[key] = round(val);
        else p[key] = key === "rotation" ? ((val % 360) + 360) % 360 : round(val);
      }
    });
    return;
  }
  if (el.hasAttribute("data-parent-select")) {
    const { p } = selected();
    if (p)
      commit(() => {
        p.parentId = el.value;
        p.x = 10;
        p.y = 10;
        p.rotation = 0;
      });
    return;
  }
  if (el.dataset.room) {
    const k = el.dataset.room;
    let val = k === "notes" ? el.value : number(el.value, NaN);
    if (k !== "notes" && (!Number.isFinite(val) || val < 1 || val > 10000)) {
      render();
      return;
    }
    commit((s) => {
      const r = s.room;
      if (k === "width") {
        const dx = val - r.width;
        s.fixtures.forEach((f) => {
          if (f.x + f.width >= r.width - 1) f.x += dx;
        });
      }
      if (k === "length") {
        const dy = val - r.length;
        s.fixtures.forEach((f) => {
          if (f.y + f.depth >= r.length - 1) f.y += dy;
        });
      }
      r[k] = val;
      if (["cornerDepth", "cornerLength", "pipesDepth", "pipesLength"].includes(k)) {
        const isCorner = k.startsWith("corner"),
          f = s.fixtures.find((x) => x.id === (isCorner ? "column" : "pipes"));
        if (f) {
          f.width = r[isCorner ? "cornerDepth" : "pipesDepth"];
          f.depth = r[isCorner ? "cornerLength" : "pipesLength"];
          f.x = r.width - f.width;
          f.y = isCorner ? 0 : r.length - f.depth;
        }
      }
    });
  }
});

dialog.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target,
    data = new FormData(form),
    v = Object.fromEntries(data.entries()),
    type = form.dataset.form;
  try {
    if (type === "object") {
      const width = number(v.width, NaN),
        depth = number(v.depth, NaN),
        height = v.height.trim() === "" ? 75 : number(v.height, NaN),
        quantity = Math.round(clamp(number(v.quantity, 1), 1, 50));
      if (!v.name.trim()) throw Error("Напишите название.");
      if (![width, depth].every((n) => Number.isFinite(n) && n >= 5 && n <= 2000))
        throw Error("Ширина и глубина: от 5 до 2000 см.");
      if (!Number.isFinite(height) || height < 1 || height > 2000) throw Error("Высота: от 1 до 2000 см.");
      const kindRow = OBJECT_KINDS.find((k) => k[0] === v.kind) || OBJECT_KINDS[0],
        item = makeItem(null, {
          name: v.name.trim(),
          category: kindRow[2],
          kind: kindRow[0] === "custom-furniture" ? "custom" : kindRow[0],
          width: round(width),
          depth: round(depth),
          height: round(height),
          quantity,
          mount: "floor",
          estimated: false,
        });
      dialog.close();
      commit((s) => s.items.push(item), false);
      if (data.has("place")) addPlacement(item, null);
      else render();
      toast(data.has("place") ? "Предмет на плане. Перетащите его на нужное место." : "Предмет добавлен в список.");
      return;
    }
    if (type === "item") {
      const price = v.price.trim() === "" ? null : number(v.price, -1);
      if (price !== null && (price < 0 || price > 1e10)) throw Error("Введите корректную цену.");
      const original = S().items.find((x) => x.id === ui.dialogItemId);
      const item = {
        ...(original || makeItem(null)),
        name: v.name.trim(),
        category: v.category,
        status: v.status,
        quantity: Math.round(clamp(number(v.quantity, 1), 1, 10000)),
        price,
        recurring: data.has("recurring"),
        source: v.source.trim(),
        supplierId: v.supplierId,
        width: number(v.width),
        depth: number(v.depth),
        height: number(v.height),
        mount: v.mount,
        kind: v.kind,
        estimated: data.has("estimated"),
        notes: v.notes.trim(),
      };
      if (item.preset === "citizen") item.mount = "table";
      if (item.kind === "table") item.mount = "floor";
      const count = S().placements.filter((x) => x.itemId === item.id).length;
      if (item.quantity < count) throw Error("Сначала уберите лишние экземпляры с плана.");
      if (item.mount === "table" && S().placements.some((x) => x.itemId === item.id && !x.parentId))
        throw Error("Сначала уберите предмет с пола, затем выберите размещение на столе.");
      if (
        original?.kind === "table" &&
        item.kind !== "table" &&
        S().placements.some(
          (x) =>
            x.parentId &&
            getItem(
              S(),
              S().placements.find((y) => y.id === x.parentId),
            )?.id === item.id,
        )
      )
        throw Error("На этом столе находится техника. Сначала переместите её.");
      commit((s) => {
        if (original) s.items[s.items.findIndex((x) => x.id === item.id)] = item;
        else s.items.push(item);
      });
      toast("Позиция сохранена");
    } else if (type === "expense") {
      const amount = number(v.amount, NaN);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e10) throw Error("Введите сумму больше нуля.");
      const expense = {
        id: ui.dialogExpenseId || uid(),
        name: v.name.trim(),
        date: v.date,
        amount,
        category: v.category,
        itemId: v.itemId,
        note: v.note.trim(),
      };
      const candidate = clone(S());
      candidate.expenses = candidate.expenses || [];
      const index = candidate.expenses.findIndex((x) => x.id === expense.id);
      if (index < 0) candidate.expenses.push(expense);
      else candidate.expenses[index] = expense;
      validateProject(candidate);
      commit((s) => (s.expenses = candidate.expenses));
      toast("Расход сохранён");
    } else if (type === "supplier") {
      const supplier = {
        id: ui.dialogSupplierId || uid(),
        name: v.name.trim(),
        category: v.category.trim(),
        phone: v.phone.trim(),
        url: v.url.trim(),
        notes: v.notes.trim(),
      };
      commit((s) => {
        const n = s.suppliers.findIndex((x) => x.id === supplier.id);
        if (n < 0) s.suppliers.push(supplier);
        else s.suppliers[n] = supplier;
      });
      toast("Контакт сохранён");
    } else if (type === "place") {
      const item = S().items.find((x) => x.id === ui.placeItemId);
      if (!item) throw Error("Позиция не найдена.");
      let parentId = v.parentId;
      if (parentId === "new") {
        commit((s) => {
          const table = makeItem("table", {
            name: "Стол для " + item.name,
            width: Math.max(120, item.width + 20),
            depth: Math.max(60, item.depth + 20),
          });
          s.items.push(table);
          parentId = uid();
          s.placements.push({
            id: parentId,
            itemId: table.id,
            x: 80,
            y: 250,
            rotation: 0,
            parentId: null,
            locked: false,
          });
        });
      }
      const parent = S().placements.find((x) => x.id === parentId),
        pi = parent && getItem(S(), parent);
      if (!pi || item.width + 10 > pi.width || item.depth + 10 > pi.depth)
        throw Error(
          "Предмет не помещается на этом столе с отступом 10 см. Увеличьте стол или выберите другой.",
        );
      addPlacement(item, parentId);
    } else if (type === "rename") commit((s) => (s.title = v.title.trim()));
    else if (type === "editor") {
      sync.setEditor(v.editor);
      render();
    } else if (type === "connect") {
      await sync.connect(v.invitation);
      render();
      if (sync.status === "locked") throw Error("Ссылка не даёт доступ к этому проекту.");
    }
    dialog.close();
  } catch (error) {
    document.querySelector("#form-error").textContent = error.message;
  }
});
document.querySelector("#import-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 900000) throw Error("Файл слишком большой.");
    const next = validateProject(JSON.parse(await file.text()));
    if (confirm("Заменить текущий проект данными из файла? Изменение можно отменить.")) {
      ui.history.push(clone(S()));
      sync.changed(next);
      ui.selected = null;
      dialog.close();
      render();
      toast("Проект загружен");
    }
  } catch (error) {
    toast(error.message);
  } finally {
    e.target.value = "";
  }
});
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    e.shiftKey ? redo() : undo();
    return;
  }
  if (ui.tab !== "plan") return;
  if (e.key === "Escape" && ui.tool) {
    ui.tool = null;
    ui.draft = null;
    render();
    return;
  }
  const { p, fixture } = selected(),
    o = p || fixture;
  if (!o) return;
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    if (p) removePlacement();
    else if (fixture && !fixture.locked) {
      commit((s) => (s.fixtures = s.fixtures.filter((x) => x.id !== fixture.id)), false);
      ui.selected = null;
      render();
    }
    return;
  }
  if (o.locked) return;
  if (e.key.toLowerCase() === "r") {
    e.preventDefault();
    commit(() => (o.rotation = (o.rotation + 90) % 360));
    return;
  }
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (moves[e.key]) {
    e.preventDefault();
    const [dx, dy] = moves[e.key],
      step = e.shiftKey ? 10 : 1;
    commit(() => {
      o.x = round(o.x + dx * step);
      o.y = round(o.y + dy * step);
    });
  }
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  }
});
sync.isBusy = () =>
  !!ui.controller?.drag || dialog.open || !!document.activeElement?.closest("input,textarea,select");
sync.addEventListener("status", status);
// 09.12.2026: готовые перегородки и готовая расстановка убраны, ученица рисует и расставляет сама.
function cleanupPresets() {
  const probe = clone(S());
  if (!removePresetPartitions(probe) && !removePresetPlacements(probe)) return false;
  commit((s) => {
    removePresetPartitions(s);
    removePresetPlacements(s);
  }, false);
  if (!S().placements.some((p) => p.id === ui.selected) && !S().fixtures.some((f) => f.id === ui.selected)) ui.selected = null;
  return true;
}
sync.addEventListener("remote", () => {
  ui.history = [];
  ui.future = [];
  cleanupPresets();
  render();
});
sync.addEventListener("conflict", () => {
  render();
  toast("Изменения пересеклись. Нажмите «Сверить».");
});
sync.addEventListener("storage-error", () =>
  toast("Браузер не сохранил резервную копию. Скачайте проект через «Поделиться»."),
);
window.addEventListener("beforeunload", (e) => {
  if (sync.dirty && sync.key) {
    e.preventDefault();
    e.returnValue = "";
  }
});
window.addEventListener("hashchange", async () => {
  const key = new URLSearchParams(location.hash.slice(1)).get("key");
  if (!key) return;
  try {
    await sync.connect(key);
    history.replaceState(null, "", location.pathname + location.search);
    render();
    if (sync.status === "synced") toast("Общий проект подключён");
  } catch (error) {
    toast(error.message);
  }
});
render();
await sync.init();
if (cleanupPresets()) toast("План очищен: предметы ставьте из списка слева, перегородки рисуйте кнопкой «Перегородка».");
render();
window.__studio = {
  getState: () => clone(S()),
  getSync: () => ({ status: sync.status, revision: sync.revision, dirty: sync.dirty }),
  diagnostics: () => diagnostics(S()),
};
