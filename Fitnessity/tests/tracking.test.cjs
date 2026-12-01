const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
};
const {
  goalProgress,
  historyValue,
  validTrackingGoal,
  validLocalDate,
  validMealTime,
  parseMealValues,
  mealTotals,
} = require("../src/state/tracking.ts");
const entry = (day, minutes, sets) => ({
  id: String(day),
  name: "Workout",
  date: new Date(2026, 10, day, 12).toISOString(),
  minutes,
  sets: Array.from({ length: sets }, () => ({
    exercise: "Squat",
    weightKg: 20,
    reps: 10,
  })),
});
const history = [entry(28, 20, 3), entry(29, 30, 6), entry(30, 40, 9)];
const now = new Date(2026, 10, 30, 20);

test("goals count only completed training from the selected local start date for each metric", () => {
  for (const [metric, expected] of [
    ["workouts", 2],
    ["minutes", 70],
    ["sets", 15],
  ]) {
    const progress = goalProgress(
      history,
      {
        metric,
        target: 100,
        startDate: "2026-11-29",
      },
      now,
    );
    assert.equal(progress.current, expected);
    assert.equal(progress.remaining, 100 - expected);
    assert.equal(progress.percent, expected);
  }
  assert.equal(historyValue(history, "minutes"), 90);
  assert.deepEqual(
    goalProgress(
      history,
      {
        metric: "workouts",
        target: 12,
        startDate: "2026-12-01",
      },
      now,
    ),
    { current: 0, remaining: 12, percent: 0 },
  );
});

test("reached goals retain the actual total and clamp progress and remaining", () => {
  assert.deepEqual(
    goalProgress(
      history,
      {
        metric: "sets",
        target: 10,
        startDate: "2026-11-28",
      },
      now,
    ),
    { current: 18, remaining: 0, percent: 100 },
  );
});

test("future goals, future-dated records and invalid dates do not advance progress", () => {
  const entries = [
    ...history,
    entry(31, 10, 4),
    { ...entry(28, 20, 3), date: "invalid" },
  ];
  assert.equal(
    goalProgress(
      entries,
      { metric: "workouts", target: 12, startDate: "2026-11-28" },
      now,
    ).current,
    3,
  );
  assert.deepEqual(
    goalProgress(
      entries,
      { metric: "workouts", target: 12, startDate: "2026-12-01" },
      now,
    ),
    { current: 0, remaining: 12, percent: 0 },
  );
});

test("goal validation rejects nonexistent dates, zero, fractions, infinity and invalid metrics", () => {
  const valid = { metric: "workouts", target: 12, startDate: "2026-11-30" };
  assert.equal(validTrackingGoal(valid), true);
  for (const target of [0, -1, 1.5, Infinity, NaN, 1000001])
    assert.equal(validTrackingGoal({ ...valid, target }), false);
  assert.equal(validTrackingGoal({ ...valid, metric: "unknown" }), false);
  for (const date of [
    "2026-02-30",
    "2026-13-01",
    "2026-1-01",
    "2026-11-00",
    "1800-01-01",
  ])
    assert.equal(validLocalDate(date), false);
  assert.equal(validLocalDate("2028-02-29"), true);
  assert.equal(validLocalDate("2026-02-29"), false);
});

test("meal validation supports Dutch decimals, optional macros and valid 24-hour times", () => {
  assert.deepEqual(
    parseMealValues({
      kcal: "350",
      protein: "24,5",
      carbs: "40.2",
      fat: "8",
      time: "12:30",
    }),
    { kcal: 350, protein: 24.5, carbs: 40.2, fat: 8 },
  );
  assert.deepEqual(
    parseMealValues({
      kcal: "0",
      protein: "",
      carbs: " ",
      fat: "",
      time: "00:00",
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  for (const time of ["24:00", "12:60", "9:30", "wrong"])
    assert.equal(validMealTime(time), false);
  assert.equal(validMealTime("23:59"), true);
  const valid = {
    kcal: "350",
    protein: "24",
    carbs: "40",
    fat: "8",
    time: "12:30",
  };
  for (const [key, value] of [
    ["kcal", ""],
    ["kcal", "-1"],
    ["kcal", "Infinity"],
    ["kcal", "10001"],
    ["carbs", "-2"],
    ["fat", "1001"],
    ["protein", "abc"],
  ])
    assert.equal(parseMealValues({ ...valid, [key]: value }), null);
});

test("nutrition totals preserve legacy meals without carbohydrate and fat fields", () => {
  const meals = [
    { kcal: 300, protein: 25 },
    { kcal: 500, protein: 30, carbs: 50.5, fat: 12 },
    { kcal: 100, protein: 5, carbs: 10, fat: 2.5 },
  ];
  assert.deepEqual(mealTotals(meals), {
    kcal: 900,
    protein: 60,
    carbs: 60.5,
    fat: 14.5,
  });
  assert.deepEqual(mealTotals([]), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
});
