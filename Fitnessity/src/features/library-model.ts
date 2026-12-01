import { englishLabels } from '../data/translations';
import { movementOf, movements } from '../data/catalog';
import type { AppState, Exercise, Workout } from '../data/types';
import { availableExercises } from '../state/workout';

export type ExerciseFilters = {
  query: string;
  group: string;
  equipment: string;
  movement: string;
  preference: string;
};
export function filterExercises(
  state: AppState,
  exercises: Exercise[],
  filter: ExerciseFilters
) {
  const query = filter.query.trim().toLowerCase();
  return exercises.filter((ex) => {
    const movement = movements[movementOf(ex)]?.label || '';
    const searchable = [
      ex.name,
      ex.group,
      ex.equipment,
      movement,
      englishLabels[ex.group],
      englishLabels[ex.equipment],
      englishLabels[movement],
    ]
      .join(' ')
      .toLowerCase();
    return (
      (!query || searchable.includes(query)) &&
      (!filter.group || ex.group === filter.group) &&
      (!filter.equipment || ex.equipment === filter.equipment) &&
      (!filter.movement || movementOf(ex) === filter.movement) &&
      (!filter.preference ||
        (filter.preference === 'like'
          ? state.favorites
          : state.avoidedExercises
        ).includes(ex.id))
    );
  });
}
// A transparent estimate: 3 seconds per repetition (or the prescribed hold),
// prescribed rest between sets, plus one minute to move between exercises.
export function estimatedMinutes(exercises: Exercise[]) {
  if (!exercises.length) return 0;
  return Math.max(
    1,
    Math.ceil(
      exercises.reduce(
        (total, ex) =>
          total +
          ex.sets * ex.reps * (ex.measurement === 'seconds' ? 1 : 3) +
          Math.max(0, ex.sets - 1) * ex.rest,
        0
      ) /
        60 +
        Math.max(0, exercises.length - 1)
    )
  );
}
export type WorkoutFilters = {
  query: string;
  category: string;
  equipment: string;
  duration: string;
  preference: string;
};
export function filterWorkouts(
  state: AppState,
  workouts: Workout[],
  filter: WorkoutFilters
) {
  const query = filter.query.trim().toLowerCase();
  return workouts.filter((workout) => {
    const selected = availableExercises(state, workout);
    const minutes = estimatedMinutes(selected);
    const text = [
      workout.name,
      workout.category,
      englishLabels[workout.category],
      workout.description,
      englishLabels[workout.description],
      workout.person,
    ]
      .join(' ')
      .toLowerCase();
    return (
      (!query || text.includes(query)) &&
      (!filter.category || workout.category === filter.category) &&
      (!filter.equipment ||
        selected.some((ex) => ex.equipment === filter.equipment)) &&
      (!filter.duration ||
        (filter.duration === 'short'
          ? minutes <= 20
          : filter.duration === 'medium'
            ? minutes > 20 && minutes <= 40
            : minutes > 40)) &&
      (!filter.preference ||
        state.workoutPreferences[workout.id] === filter.preference)
    );
  });
}
