import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Text, View } from "react-native";
import { Alternatives } from "@/components/fitnessity/alternatives";
import {
  Button,
  C,
  Heading,
  Panel,
  Screen,
  s,
} from "@/components/fitnessity/ui";
import { repUnit } from "@/data/catalog";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import {
  allWorkouts,
  availableExercises,
  createSession,
  workoutSlots,
} from "@/state/workout";

export default function WorkoutPlan() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update, notice } = useFitnessity();
  const { t, label } = useLanguage();
  const [alternative, setAlternative] = useState<number | null>(null);
  const workout = allWorkouts(state).find((w) => w.id === id);
  if (!workout)
    return (
      <Screen title={t("Workout samenstellen", "Plan your workout")}>
        <Heading title={t("Workout niet gevonden", "Workout not found")} />
        <Button soft onPress={() => router.replace("/workouts")}>
          {t("← Alle workouts", "← All workouts")}
        </Button>
      </Screen>
    );
  const selected = availableExercises(state, workout);
  const slots = workoutSlots(state, workout);
  function change(index: number, exerciseId: string | null) {
    update((prev) => ({
      ...prev,
      workoutChoices: {
        ...prev.workoutChoices,
        [id]: { ...prev.workoutChoices[id], [index]: exerciseId },
      },
    }));
  }
  function begin() {
    if (state.session) {
      notice(
        t(
          "Je hebt al een training lopen.",
          "You already have an active workout.",
        ),
      );
      router.replace("/session");
      return;
    }
    const session = createSession(state, workout!);
    if (!session) {
      notice(
        t(
          "Kies minimaal één oefening om te starten.",
          "Choose at least one exercise to start.",
        ),
      );
      return;
    }
    update((prev) => (prev.session ? prev : { ...prev, session }));
    router.replace("/session");
  }
  return (
    <Screen title={t("Workout samenstellen", "Plan your workout")}>
      <Button
        soft
        onPress={() => router.replace("/workouts")}
        style={{ alignSelf: "flex-start" }}
      >
        {t("← Alle workouts", "← All workouts")}
      </Button>
      <View style={{ gap: 14 }}>
        <Text style={s.eyebrow}>
          {t("MAAK DEZE TRAINING VAN JOU", "MAKE THIS WORKOUT YOURS")}
        </Text>
        <Text
          style={[
            s.title,
            {
              fontSize: 36,
              lineHeight: 42,
              fontStyle: "italic",
              fontWeight: "900",
            },
          ]}
        >
          {workout.name}
        </Text>
        <Text style={s.muted}>{label(workout.description)}</Text>
        <View style={s.row}>
          <Text style={s.muted}>
            <Text style={s.statValue}>{selected.length}</Text>{" "}
            {t("oefeningen", "exercises")}
          </Text>
          <Text style={s.muted}>
            <Text style={s.statValue}>
              {selected.reduce((n, ex) => n + ex.sets, 0)}
            </Text>{" "}
            sets
          </Text>
        </View>
      </View>
      {workout.source && (
        <Panel style={{ backgroundColor: "#c3ff4d08", borderColor: "#4d5d35" }}>
          <Text style={s.body}>
            {workout.person} ·{" "}
            {t("Fitnessity-variant", "Fitnessity adaptation")}
          </Text>
          <Text style={s.small}>{label(workout.sourceNote || "")}</Text>
          <Button
            soft
            onPress={() => {
              WebBrowser.openBrowserAsync(workout.source!).catch(() =>
                notice(
                  t(
                    "De bron kon niet worden geopend.",
                    "Could not open the source.",
                  ),
                ),
              );
            }}
          >
            {t("Lees het programma bij", "Read the program at")}{" "}
            {workout.sourceLabel} ↗
          </Button>
        </Panel>
      )}
      <Heading
        title={t("Kies je oefeningen", "Choose your exercises")}
        description={t(
          "Wissel voor een vergelijkbare beweging, of sla een oefening over. Je keuzes blijven bewaard.",
          "Swap for a similar movement or skip an exercise. Your choices are saved.",
        )}
      />
      <Button
        soft
        onPress={() =>
          update((prev) => ({
            ...prev,
            workoutChoices: { ...prev.workoutChoices, [id]: {} },
          }))
        }
      >
        {t("Standaard terugzetten", "Restore defaults")}
      </Button>
      {slots.map((slot) => (
        <Panel
          key={slot.index}
          style={
            slot.skipped
              ? { borderStyle: "dashed", backgroundColor: "#191c19" }
              : undefined
          }
        >
          <View style={s.row}>
            <Text
              style={{
                color: C.lime,
                fontSize: 24,
                fontWeight: "900",
                marginRight: 6,
              }}
            >
              {String(slot.index + 1).padStart(2, "0")}
            </Text>
            <View style={s.flex}>
              <Text style={[s.eyebrow, { fontSize: 10 }]}>
                {label(slot.exercise.group)} · {label(slot.exercise.equipment)}
              </Text>
              <Text style={s.h3}>{slot.exercise.name}</Text>
              <Text style={s.small}>
                {slot.skipped
                  ? t(
                      "Wordt overgeslagen · kies een alternatief.",
                      "Skipped · choose an alternative.",
                    )
                  : `${slot.exercise.sets} sets × ${slot.exercise.reps} ${repUnit(slot.exercise)} · ${slot.exercise.rest} sec ${t("rust", "rest")}`}
              </Text>
            </View>
          </View>
          <View style={s.wrap}>
            <Button soft icon="swap" onPress={() => setAlternative(slot.index)}>
              {slot.skipped
                ? t("Kies alternatief", "Choose alternative")
                : t("Wissel", "Swap")}
            </Button>
            <Button
              soft
              onPress={() => {
                if (slot.skipped) {
                  update((prev) => ({
                    ...prev,
                    avoidedExercises: prev.avoidedExercises.filter(
                      (exId) => exId !== slot.exercise.id,
                    ),
                    workoutChoices: {
                      ...prev.workoutChoices,
                      [id]: {
                        ...prev.workoutChoices[id],
                        [slot.index]: slot.baseId,
                      },
                    },
                  }));
                } else change(slot.index, null);
              }}
            >
              {slot.skipped
                ? t("Weer toestaan", "Allow again")
                : t("Overslaan", "Skip")}
            </Button>
          </View>
        </Panel>
      ))}
      <Panel style={{ backgroundColor: "#252e1f", borderColor: "#687e46" }}>
        <Text style={s.muted}>
          {selected.length
            ? t(
                `${selected.length} oefeningen klaar. Eerst opwarmen, dan gaan!`,
                `${selected.length} exercises ready. Warm up, then go!`,
              )
            : t(
                "Kies minimaal één oefening om te starten.",
                "Choose at least one exercise to start.",
              )}
        </Text>
        <Button onPress={begin} disabled={!selected.length}>
          {t("▶ Start mijn training", "▶ Start my workout")}
        </Button>
      </Panel>
      {alternative !== null && (
        <Alternatives
          exercise={slots[alternative].exercise}
          onClose={() => setAlternative(null)}
          onChoose={(ex) => change(alternative, ex.id)}
        />
      )}
    </Screen>
  );
}
