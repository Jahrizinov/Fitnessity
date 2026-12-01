const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });
  module._compile(result.outputText, filename);
};
const { exercises, templates } = require('../src/data/catalog.ts');
const { defaultState, availableExercises } = require('../src/state/workout.ts');
const {
  filterExercises,
  filterWorkouts,
  estimatedMinutes,
} = require('../src/features/library-model.ts');
const exerciseFilters = {
  query: '',
  group: '',
  equipment: '',
  movement: '',
  preference: '',
};
const workoutFilters = {
  query: '',
  category: '',
  equipment: '',
  duration: '',
  preference: '',
};

test('exercise filters combine muscle group, equipment, movement and preference', () => {
  const state = defaultState();
  state.favorites = ['bench', 'dbbench', 'row'];
  const selected = filterExercises(state, exercises, {
    ...exerciseFilters,
    group: 'Borst',
    equipment: 'Barbell',
    movement: 'press',
    preference: 'like',
  });
  assert.deepEqual(
    selected.map((ex) => ex.id),
    ['bench']
  );
  assert.equal(
    filterExercises(state, exercises, {
      ...exerciseFilters,
      group: 'Borst',
      movement: 'row',
    }).length,
    0
  );
});

test('exercise search supports both languages and ignores surrounding spaces', () => {
  const state = defaultState();
  const dutch = filterExercises(state, exercises, {
    ...exerciseFilters,
    query: '  eigen gewicht ',
  });
  const english = filterExercises(state, exercises, {
    ...exerciseFilters,
    query: 'bodyweight',
  });
  assert.ok(dutch.length > 0);
  assert.deepEqual(
    english.map((ex) => ex.id),
    dutch.map((ex) => ex.id)
  );
  assert.ok(
    filterExercises(state, exercises, {
      ...exerciseFilters,
      query: 'vertical pull',
    }).every((ex) => ex.group === 'Rug')
  );
});

test('avoided exercise selection remains separate from favourites', () => {
  const state = defaultState();
  state.avoidedExercises = ['bench'];
  state.favorites = ['row'];
  assert.deepEqual(
    filterExercises(state, exercises, {
      ...exerciseFilters,
      preference: 'avoid',
    }).map((ex) => ex.id),
    ['bench']
  );
  assert.deepEqual(
    filterExercises(state, exercises, {
      ...exerciseFilters,
      preference: 'like',
    }).map((ex) => ex.id),
    ['row']
  );
});

test('workout filters combine category, equipment, favourites and duration', () => {
  const state = defaultState();
  state.workoutPreferences.dumbbells = 'like';
  const minutes = estimatedMinutes(
    availableExercises(
      state,
      templates.find((w) => w.id === 'dumbbells')
    )
  );
  const duration = minutes <= 20 ? 'short' : minutes <= 40 ? 'medium' : 'long';
  const result = filterWorkouts(state, templates, {
    ...workoutFilters,
    category: 'Thuis',
    equipment: 'Dumbbells',
    preference: 'like',
    duration,
  });
  assert.deepEqual(
    result.map((w) => w.id),
    ['dumbbells']
  );
  assert.equal(
    filterWorkouts(state, templates, {
      ...workoutFilters,
      category: 'Thuis',
      equipment: 'Barbell',
    }).length,
    0
  );
});

test('workout equipment filters use saved swaps and skipped exercises', () => {
  const state = defaultState();
  state.workoutChoices.legs = { 0: 'goblet', 1: null };
  const onlyLegs = templates.filter((w) => w.id === 'legs');
  assert.equal(
    filterWorkouts(state, onlyLegs, { ...workoutFilters, equipment: 'Barbell' })
      .length,
    0
  );
  assert.equal(
    filterWorkouts(state, onlyLegs, {
      ...workoutFilters,
      equipment: 'Dumbbells',
    }).length,
    1
  );
});

test('duration estimates distinguish holds from repetitions and handle empty plans', () => {
  const hold = {
    id: 'hold',
    name: 'Hold',
    group: 'Buik',
    equipment: 'Eigen gewicht',
    sets: 3,
    reps: 60,
    rest: 60,
    measurement: 'seconds',
  };
  assert.equal(estimatedMinutes([hold]), 5);
  assert.equal(estimatedMinutes([{ ...hold, measurement: undefined }]), 11);
  assert.equal(estimatedMinutes([]), 0);
});
