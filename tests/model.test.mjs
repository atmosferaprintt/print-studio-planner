import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultProject,
  clone,
  totals,
  worldPlacement,
  mergeProjects,
  validateProject,
  diagnostics,
  budgetCSV,
  paidForItem,
  expenseTotal,
  expenseCSV,
  pointInRoom,
  number,
  resizeKeepingCorner,
  findFreeSpot,
  sizeText,
  intersects,
  corners,
  removePresetPartitions,
  removePresetPlacements,
  partitionFromLine,
  partitionEnds,
} from "../model.js";

// Проект с Xerox и столом с принтером лент на плане: так раньше выглядел проект по умолчанию.
function sample() {
  const s = defaultProject();
  s.placements = [
    { id: "p-xerox", itemId: "xerox", x: 640, y: 650, rotation: 0, parentId: null, locked: false },
    { id: "p-table", itemId: "ribbon-table", x: 820, y: 820, rotation: 0, parentId: null, locked: false },
    { id: "p-citizen", itemId: "citizen", x: 12, y: 12, rotation: 0, parentId: "p-table", locked: false },
  ];
  return s;
}

test("budget separates unknown, monthly, paid and outstanding amounts", () => {
  const s = defaultProject();
  s.items = s.items.slice(0, 4);
  Object.assign(s.items[0], { price: 100, quantity: 2, status: "Есть" });
  Object.assign(s.items[1], { price: 50, quantity: 1, recurring: true });
  Object.assign(s.items[2], { price: 300, quantity: 1 });
  assert.deepEqual(totals(s), { oneOff: 500, monthly: 50, remaining: 300, unknown: 1, count: 5 });
});
test("ribbon printer follows table translation and rotation", () => {
  const s = sample(),
    table = s.placements.find((x) => x.id === "p-table"),
    printer = s.placements.find((x) => x.id === "p-citizen");
  const a = worldPlacement(s, printer);
  table.x += 80;
  table.y += 20;
  let b = worldPlacement(s, printer);
  assert.equal(b.x - a.x, 80);
  assert.equal(b.y - a.y, 20);
  table.rotation = 90;
  b = worldPlacement(s, printer);
  assert.equal(b.rotation, 90);
  assert.ok(!diagnostics(s).some((x) => x.text.includes("выходит за столешницу")));
});
test("concurrent edits to different fields merge and same-field edits conflict", () => {
  const base = defaultProject(),
    local = clone(base),
    remote = clone(base);
  local.items[0].price = 700;
  remote.items[1].price = 300;
  let result = mergeProjects(base, local, remote);
  assert.equal(result.conflicts.length, 0);
  assert.equal(result.document.items[0].price, 700);
  assert.equal(result.document.items[1].price, 300);
  remote.items[0].price = 900;
  result = mergeProjects(base, local, remote);
  assert.ok(result.conflicts.includes("project.items.xerox.price"));
  assert.equal(mergeProjects(base, local, remote, true).document.items[0].price, 700);
});
test("deleted objects and new objects merge without resurrecting unchanged data", () => {
  const base = defaultProject(),
    local = clone(base),
    remote = clone(base);
  local.items = local.items.filter((x) => x.id !== "paper-rack");
  remote.items.push({ ...remote.items[3], id: "new-rack" });
  const result = mergeProjects(base, local, remote);
  assert.equal(result.conflicts.length, 0);
  assert.ok(!result.document.items.some((x) => x.id === "paper-rack"));
  assert.ok(result.document.items.some((x) => x.id === "new-rack"));
});
test("import rejects orphaned equipment and invalid amounts; CSV escapes formula cells", () => {
  const s = sample();
  assert.doesNotThrow(() => validateProject(s));
  s.placements[2].parentId = "missing";
  assert.throws(() => validateProject(s));
  s.placements[2].parentId = "p-table";
  s.items[0].price = -10;
  assert.throws(() => validateProject(s));
  s.items[0].price = null;
  s.items[0].name = "=1+1";
  assert.ok(budgetCSV(s).includes('"\'=1+1"'));
  s.suppliers = [{ id: '" invalid', name: "Test", category: "", phone: "", url: "", notes: "" }];
  assert.throws(() => validateProject(s));
});

test("partial payments reduce only their linked budget line without double counting", () => {
  const s = defaultProject();
  s.items = s.items.slice(0, 2);
  s.items[0].price = 1000;
  s.items[1].price = 500;
  s.expenses = [
    {
      id: "advance",
      name: "Аванс",
      amount: 250,
      date: "2026-12-08",
      category: "Оборудование",
      itemId: "xerox",
      note: "",
    },
    {
      id: "delivery",
      name: "Доставка",
      amount: 40,
      date: "2026-12-08",
      category: "Доставка и сервис",
      itemId: "",
      note: "",
    },
  ];
  assert.equal(totals(s).oneOff, 1500);
  assert.equal(totals(s).remaining, 1250);
  assert.equal(expenseTotal(s), 290);
  assert.equal(paidForItem(s, "xerox"), 250);
  s.expenses[0].amount = 1200;
  assert.equal(totals(s).remaining, 500);
  s.items[0].status = "Куплено";
  assert.equal(totals(s).remaining, 500);
});

test("expenses survive JSON import and independent concurrent additions", () => {
  const base = defaultProject(),
    local = clone(base),
    remote = clone(base);
  const expense = {
    id: "a",
    name: "Бумага",
    date: "2026-12-08",
    amount: 1234.5,
    category: "Расходники",
    itemId: "",
    note: "Тест",
  };
  local.expenses.push(expense);
  remote.expenses.push({ ...expense, id: "b", amount: 500 });
  const merged = mergeProjects(base, local, remote);
  assert.equal(merged.conflicts.length, 0);
  assert.equal(expenseTotal(merged.document), 1734.5);
  const roundTrip = validateProject(JSON.parse(JSON.stringify(merged.document)));
  assert.equal(roundTrip.expenses.length, 2);
  roundTrip.expenses[0].amount = -1;
  assert.throws(() => validateProject(roundTrip));
  const malicious = clone(local);
  malicious.expenses[0].name = '=HYPERLINK("bad")';
  assert.ok(expenseCSV(malicious).includes("\"'=HYPERLINK"));
  assert.equal(number("200 000,50"), 200000.5);
});

test("L shaped room excludes neighbouring unit and preserves room zones on import", () => {
  const s = sample();
  assert.equal(s.room.area, 78.85);
  assert.equal(s.room.zones.length, 1);
  assert.equal(pointInRoom(s.room, { x: 100, y: 150 }), true);
  assert.equal(pointInRoom(s.room, { x: 100, y: 700 }), false);
  assert.equal(pointInRoom(s.room, { x: 500, y: 900 }), true);
  s.placements[0].x = 100;
  s.placements[0].y = 700;
  assert.ok(diagnostics(s).some((x) => x.id === "p-xerox" && x.text.includes("границу")));
  assert.doesNotThrow(() => validateProject(JSON.parse(JSON.stringify(s))));
  const bad = clone(s);
  bad.room.outline[0].x = NaN;
  assert.throws(() => validateProject(bad));
});

test("resizing keeps the opposite corner in place, also for rotated objects", () => {
  assert.deepEqual(resizeKeepingCorner({ x: 10, y: 20, rotation: 0 }, 100, 50, 150, 80), { x: 10, y: 20 });
  // Повёрнут на 90°: верхний левый угол в осях предмета стоит в точке (175, 75).
  const p = { x: 100, y: 100, rotation: 90 };
  const next = resizeKeepingCorner(p, 100, 50, 120, 50);
  const before = corners({ ...p, width: 100, depth: 50 })[0],
    after = corners({ ...next, rotation: 90, width: 120, depth: 50 })[0];
  assert.ok(Math.abs(before.x - after.x) < 0.11 && Math.abs(before.y - after.y) < 0.11);
  assert.equal(sizeText(157.4, 78.7), "157×79");
});

test("new objects land inside the room on a free spot, outside marked zones", () => {
  const s = defaultProject();
  const spot = findFreeSpot(s, 80, 60);
  const rect = { ...spot, width: 80, depth: 60, rotation: 0 };
  assert.ok(corners(rect).every((c) => pointInRoom(s.room, c)));
  for (const p of s.placements.filter((x) => !x.parentId))
    assert.ok(!intersects(rect, worldPlacement(s, p)), "не пересекается с " + p.id);
  for (const z of s.room.zones || [])
    assert.ok(!intersects(rect, { x: z.x, y: z.y, width: z.width, depth: z.depth, rotation: 0 }), "вне зоны " + z.name);
});

test("preset partitions are removed once, own drawn partitions stay", () => {
  const s = defaultProject();
  s.fixtures.push({ id: "wet-divider", name: "Перегородка", kind: "partition", x: 500, y: 330, width: 10, depth: 208, rotation: 0 });
  s.fixtures.push({ id: "my-wall", ...partitionFromLine({ x: 100, y: 400 }, { x: 100, y: 600 }) });
  s.room.zones.push({ id: "kitchen", name: "Кухня", x: 0, y: 0, width: 10, depth: 10, color: "#ffffff", labelX: 0, labelY: 0 });
  assert.equal(removePresetPartitions(s), true);
  assert.ok(!s.fixtures.some((f) => f.id === "wet-divider"));
  assert.ok(s.fixtures.some((f) => f.id === "my-wall"));
  assert.ok(s.fixtures.some((f) => f.id === "pipes"), "стояки остаются");
  assert.ok(!s.room.zones.some((z) => z.id === "kitchen"));
  assert.equal(removePresetPartitions(s), false);
});

test("a drawn partition spans the line and its ends snap back to the line ends", () => {
  const f = partitionFromLine({ x: 100, y: 400 }, { x: 100, y: 600 });
  assert.equal(f.width, 210);
  assert.equal(f.depth, 10);
  assert.equal(f.rotation, 90);
  const [a, b] = partitionEnds(f);
  const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.2;
  assert.ok((near(a, { x: 100, y: 400 }) && near(b, { x: 100, y: 600 })) || (near(b, { x: 100, y: 400 }) && near(a, { x: 100, y: 600 })));
  assert.doesNotThrow(() => validateProject(JSON.parse(JSON.stringify({ ...defaultProject(), fixtures: [{ id: "w", ...f }] }))));
});

test("clearing the plan removes preset placements and their children, keeps own ones and the budget", () => {
  const s = sample();
  s.placements.push({ id: "3f2a9c1e-0000-4000-8000-000000000001", itemId: "laminator", x: 5, y: 5, rotation: 0, parentId: "p-table", locked: false });
  s.placements.push({ id: "3f2a9c1e-0000-4000-8000-000000000002", itemId: "binder", x: 300, y: 300, rotation: 0, parentId: null, locked: false });
  const items = s.items.length;
  assert.equal(removePresetPlacements(s), true);
  assert.deepEqual(s.placements.map((p) => p.id), ["3f2a9c1e-0000-4000-8000-000000000002"]);
  assert.equal(s.items.length, items);
  assert.doesNotThrow(() => validateProject(JSON.parse(JSON.stringify(s))));
  assert.equal(removePresetPlacements(s), false);
  assert.equal(defaultProject().placements.length, 0);
});
