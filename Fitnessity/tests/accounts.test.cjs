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
const { defaultState } = require("../src/state/workout.ts");
const {
  initialAccounts,
  restoreAccounts,
  addAccount,
  selectAccount,
  removeAccount,
  updateAccount,
  clearAccount,
} = require("../src/state/accounts.ts");

test("migrates the original saved profile with all personal data intact", () => {
  const old = defaultState();
  delete old.profile.language;
  old.profile.name = "Sam";
  old.history = [{ id: "training", minutes: 10, date: "2026-11-30", sets: [] }];
  old.meals = [{ id: "meal", name: "Lunch", kcal: 500, protein: 30 }];
  const data = restoreAccounts(JSON.parse(JSON.stringify(old)));
  assert.equal(data.version, 2);
  assert.equal(data.accounts.length, 1);
  assert.equal(data.accounts[0].state.profile.name, "Sam");
  assert.equal(data.accounts[0].state.profile.language, "nl");
  assert.deepEqual(data.accounts[0].state.history, old.history);
  assert.deepEqual(data.accounts[0].state.meals, old.meals);
});

test("profile switching isolates meals, preferences, goals, and active sessions", () => {
  const first = defaultState();
  first.profile.name = "One";
  first.favorites = ["squat"];
  first.progressGoal = { metric: "sets", target: 100, startDate: "2026-11-30" };
  first.session = { id: "active" };
  let data = initialAccounts(first);
  const firstId = data.activeId;
  data = addAccount(data, "Two");
  const secondId = data.activeId;
  assert.notEqual(firstId, secondId);
  const second = data.accounts.find((a) => a.id === secondId).state;
  assert.deepEqual(second.favorites, []);
  assert.equal(second.session, null);
  assert.equal(second.progressGoal, undefined);
  data = updateAccount(data, secondId, (s) => ({
    ...s,
    meals: [{ id: "two" }],
  }));
  data = selectAccount(data, firstId);
  assert.deepEqual(data.accounts.find((a) => a.id === firstId).state.meals, []);
  assert.equal(
    data.accounts.find((a) => a.id === firstId).state.session.id,
    "active",
  );
  assert.equal(
    data.accounts.find((a) => a.id === secondId).state.meals[0].id,
    "two",
  );
  const restored = restoreAccounts(JSON.parse(JSON.stringify(data)));
  assert.equal(restored.activeId, firstId);
  assert.equal(restored.accounts.length, 2);
});

test("stale updates cannot leak an old screen draft into a different account", () => {
  let data = initialAccounts();
  const previousId = data.activeId;
  data = addAccount(data, "New");
  const unchanged = updateAccount(data, previousId, () => {
    throw new Error("Must not run");
  });
  assert.equal(unchanged, data);
});

test("clearing and deleting affect only the selected profile and do not resurrect data", () => {
  let data = initialAccounts();
  const firstId = data.activeId;
  data = addAccount(data, "Second");
  const secondId = data.activeId;
  data = updateAccount(data, secondId, (s) => ({
    ...s,
    favorites: ["press"],
    profile: { ...s.profile, age: 30, language: "en" },
  }));
  data = clearAccount(data, secondId);
  const cleared = data.accounts.find((a) => a.id === secondId).state;
  assert.deepEqual(cleared.favorites, []);
  assert.equal(cleared.profile.age, undefined);
  assert.equal(cleared.profile.name, "Second");
  assert.equal(cleared.profile.language, "en");
  data = removeAccount(data, secondId);
  assert.equal(data.activeId, firstId);
  assert.equal(data.accounts.length, 1);
  const restored = restoreAccounts(JSON.parse(JSON.stringify(data)));
  assert.ok(!restored.accounts.some((a) => a.id === secondId));
  data = removeAccount(data, firstId);
  assert.equal(data.accounts.length, 1);
  assert.notEqual(data.activeId, firstId);
  assert.deepEqual(data.accounts[0].state.history, []);
});

test("restoration rejects corrupt data and invalid IDs", () => {
  assert.throws(() => restoreAccounts({}), /Invalid account/);
  assert.throws(
    () => restoreAccounts({ version: 2, accounts: [] }),
    /Invalid account/,
  );
  const data = initialAccounts();
  data.accounts.push(data.accounts[0]);
  assert.throws(() => restoreAccounts(data), /Invalid account ID/);
});
