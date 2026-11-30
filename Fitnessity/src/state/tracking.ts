import type { HistoryEntry, Meal } from "../data/types";
import { numberValue, todayKey } from "./workout";

export type GoalMetric = "workouts" | "minutes" | "sets";
export type TrackingGoal = {
  metric: GoalMetric;
  target: number;
  startDate: string;
};

export function validLocalDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2200) return false;
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function validTrackingGoal(goal: TrackingGoal) {
  return (
    ["workouts", "minutes", "sets"].includes(goal.metric) &&
    Number.isInteger(goal.target) &&
    goal.target > 0 &&
    goal.target <= 1000000 &&
    validLocalDate(goal.startDate)
  );
}

export function historyValue(history: HistoryEntry[], metric: GoalMetric) {
  if (metric === "workouts") return history.length;
  return history.reduce(
    (total, entry) =>
      total + (metric === "minutes" ? entry.minutes : entry.sets.length),
    0,
  );
}

export function goalProgress(
  history: HistoryEntry[],
  goal: TrackingGoal,
  now: string | number | Date = new Date(),
) {
  if (!validTrackingGoal(goal)) return { current: 0, remaining: 0, percent: 0 };
  const endDate = todayKey(now);
  const relevant = history.filter((entry) => {
    if (!Number.isFinite(new Date(entry.date).getTime())) return false;
    const day = todayKey(entry.date);
    return day >= goal.startDate && day <= endDate;
  });
  const current = historyValue(relevant, goal.metric);
  return {
    current,
    remaining: Math.max(0, goal.target - current),
    percent: Math.min(100, (current / goal.target) * 100),
  };
}

export function validMealTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseMealValues(input: {
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
  time: string;
}) {
  const values = {
    kcal: numberValue(input.kcal),
    protein: numberValue(input.protein.trim() || "0"),
    carbs: numberValue(input.carbs.trim() || "0"),
    fat: numberValue(input.fat.trim() || "0"),
  };
  if (
    !validMealTime(input.time) ||
    Object.entries(values).some(
      ([key, value]) =>
        !Number.isFinite(value) ||
        value < 0 ||
        value > (key === "kcal" ? 10000 : 1000),
    )
  )
    return null;
  return values;
}

export function mealTotals(meals: Meal[]) {
  return meals.reduce(
    (total, meal) => ({
      kcal: total.kcal + meal.kcal,
      protein: total.protein + meal.protein,
      carbs: total.carbs + (meal.carbs ?? 0),
      fat: total.fat + (meal.fat ?? 0),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
