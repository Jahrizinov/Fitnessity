import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Alternatives } from "@/components/fitnessity/alternatives";
import {
  Button,
  C,
  Confirm,
  Field,
  Panel,
  Preferences,
  ProgressBar,
  Screen,
  s,
} from "@/components/fitnessity/ui";
import { repUnit } from "@/data/catalog";
import type { SessionExercise } from "@/data/types";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import {
  completeSet,
  finishSession,
  formatTime,
  fromKg,
  numberValue,
  replaceSessionExercise,
  sessionStats,
  toKg,
} from "@/state/workout";

function SetRow({
  ex,
  ei,
  si,
}: {
  ex: SessionExercise;
  ei: number;
  si: number;
}) {
  const { state, update, notice } = useFitnessity();
  const { t } = useLanguage();
  const done = ex.done[si];
  const draft = ex.drafts[si];
  const unit = state.profile.unit;
  const weight = done
    ? String(Number(fromKg(done.weightKg, unit).toFixed(1)))
    : draft.unit === unit || draft.weight === ""
      ? draft.weight
      : String(
          Number(
            fromKg(toKg(numberValue(draft.weight), draft.unit), unit).toFixed(
              1,
            ),
          ),
        );
  function setDraft(field: "reps" | "weight", value: string) {
    update((prev) =>
      !prev.session
        ? prev
        : {
            ...prev,
            session: {
              ...prev.session,
              exercises: prev.session.exercises.map((e, i) =>
                i !== ei
                  ? e
                  : {
                      ...e,
                      drafts: e.drafts.map((d, j) =>
                        j !== si
                          ? d
                          : { reps: draft.reps, weight, unit, [field]: value },
                      ),
                    },
              ),
            },
          },
    );
  }
  function complete() {
    const next = completeSet(state, ei, si);
    if (next === state) {
      notice(
        t(
          "Vul geldige reps en gewicht in.",
          "Enter valid repetitions and weight.",
        ),
      );
      return;
    }
    update((prev) => completeSet(prev, ei, si));
    notice(
      t("Set opgeslagen. Rusttimer gestart.", "Set saved. Rest timer started."),
    );
  }
  return (
    <View style={[styles.set, done && { opacity: 0.75 }]}>
      <View style={s.row}>
        <Text
          style={[
            s.small,
            { width: 40, fontWeight: "700", color: done ? C.lime : C.text },
          ]}
        >
          Set {si + 1}
        </Text>
        <View style={s.flex}>
          <Field
            label={
              ex.measurement === "seconds" ? t("Seconden", "Seconds") : "Reps"
            }
            keyboardType="number-pad"
            value={done ? String(done.reps) : draft.reps}
            editable={!done}
            onChangeText={(v) => setDraft("reps", v)}
          />
        </View>
        <View style={s.flex}>
          <Field
            label={`${t("Gewicht", "Weight")} (${unit})`}
            keyboardType="decimal-pad"
            value={weight}
            editable={!done}
            onChangeText={(v) => setDraft("weight", v)}
          />
        </View>
      </View>
      <Button
        soft={!!done}
        disabled={!!done}
        onPress={complete}
        style={{ marginLeft: 50 }}
      >
        {done ? t("✓ Klaar", "✓ Done") : t("✓ Set klaar", "✓ Complete set")}
      </Button>
    </View>
  );
}

// Keep the one-second timer in this component so typing and exercise cards do not rerender every tick.
function SessionClock({ elapsedOnly = false }: { elapsedOnly?: boolean }) {
  const { state, update } = useFitnessity();
  const { t } = useLanguage();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!state.session) return null;
  const rest = Math.max(0, Math.ceil((state.session.restUntil - now) / 1000));
  if (elapsedOnly)
    return (
      <View style={{ alignItems: "flex-end", gap: 6 }}>
        <Text style={[s.small, { fontSize: 8, letterSpacing: 1 }]}>
          {t("TRAININGSTIJD", "TRAINING TIME")}
        </Text>
        <Text style={[styles.clock, { fontSize: 28 }]}>
          {formatTime(
            Math.max(0, Math.floor((now - state.session.start) / 1000)),
          )}
        </Text>
      </View>
    );
  return (
    <Panel style={{ backgroundColor: "#232c1d", borderColor: "#4c5d36" }}>
      <Text style={s.eyebrow}>{t("RUSTTIMER", "REST TIMER")}</Text>
      <Text style={styles.clock}>{formatTime(rest)}</Text>
      <Text style={s.small}>
        {rest
          ? t(
              "Adem uit. Laad op voor je volgende set.",
              "Breathe out. Recharge for your next set.",
            )
          : state.session.restUntil
            ? t(
                "Rust voorbij. Klaar voor je volgende set!",
                "Rest complete. Ready for your next set!",
              )
            : t(
                "Start na elke afgeronde set.",
                "Starts after each completed set.",
              )}
      </Text>
      <Button
        soft
        disabled={!rest}
        onPress={() =>
          update((prev) =>
            prev.session
              ? { ...prev, session: { ...prev.session, restUntil: 0 } }
              : prev,
          )
        }
      >
        {t("Rust overslaan →", "Skip rest →")}
      </Button>
    </Panel>
  );
}

export default function SessionScreen() {
  const { state, update, notice } = useFitnessity();
  const { t, label } = useLanguage();
  const [alternative, setAlternative] = useState<number | null>(null);
  const [cancel, setCancel] = useState(false);
  const insets = useSafeAreaInsets();
  const session = state.session;
  const { done, total } = sessionStats(state);
  if (!session) return <Redirect href="/workouts" />;
  function finish() {
    if (!done) {
      notice(
        t(
          "Vink eerst minstens één set af.",
          "Complete at least one set first.",
        ),
      );
      return;
    }
    update((prev) => finishSession(prev));
    notice(t("Workout afgerond! Goed gedaan.", "Workout complete! Well done."));
    router.replace("/workouts");
  }
  return (
    <Screen>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Button soft onPress={() => router.replace("/workouts")}>
          {t("← Overzicht", "← Overview")}
        </Button>
        <Text style={[s.eyebrow, { fontSize: 9, letterSpacing: 1 }]}>
          {t("● TRAINING ACTIEF", "● WORKOUT ACTIVE")}
        </Text>
      </View>
      <View style={[s.row, { alignItems: "flex-start" }]}>
        <View style={{ gap: 8, flex: 1 }}>
          <Text style={[s.eyebrow, { fontSize: 10 }]}>
            {t("FOCUS OP JE VOLGENDE SET", "FOCUS ON YOUR NEXT SET")}
          </Text>
          <Text
            style={[
              s.title,
              {
                fontSize: 34,
                lineHeight: 42,
                fontWeight: "900",
                fontStyle: "italic",
              },
            ]}
          >
            {session.name}
          </Text>
          <Text style={s.muted}>
            {t(
              "Jouw training, op jouw manier. Elke set brengt je verder.",
              "Your workout, your way. Every set takes you further.",
            )}
          </Text>
        </View>
        <SessionClock elapsedOnly />
      </View>
      <Text style={s.h3}>{t("Jouw oefeningen", "Your exercises")}</Text>
      <Text style={s.small}>
        {t(
          "Wissel een oefening via ‘Alternatieven’. Met ‘Liever niet’ sla je resterende sets over.",
          "Swap an exercise using ‘Alternatives’. Choose ‘Avoid’ to skip its remaining sets.",
        )}
      </Text>
      {session.exercises.map((ex, ei) => {
        const skipped = state.avoidedExercises.includes(ex.id);
        return (
          <Panel key={`${ei}-${ex.id}`} style={{ backgroundColor: "#1a1f1b" }}>
            <View style={s.row}>
              <Text style={[s.statValue, { fontSize: 24 }]}>
                {String(ei + 1).padStart(2, "0")}
              </Text>
              <View style={s.flex}>
                <Text style={[s.eyebrow, { fontSize: 10 }]}>
                  {label(ex.group)} · {label(ex.equipment)}
                </Text>
                <Text style={s.h3}>{ex.name}</Text>
                <Text style={s.small}>
                  {ex.sets} sets × {ex.reps} {repUnit(ex)} · {ex.rest}{" "}
                  {t("sec rust", "sec rest")}
                </Text>
                {ex.replacedFrom && (
                  <Text style={s.small}>
                    {t("Vervangt", "Replaces")} {ex.replacedFrom} ·{" "}
                    {t("resterende sets", "remaining sets")}
                  </Text>
                )}
              </View>
            </View>
            <Preferences id={ex.id} />
            <Button
              soft
              icon="swap"
              disabled={ex.done.every(Boolean)}
              onPress={() => setAlternative(ei)}
            >
              {t("Alternatieven", "Alternatives")}
            </Button>
            {skipped && (
              <Text style={s.muted}>
                {t(
                  "Resterende sets overgeslagen. Afgeronde sets blijven bewaard. Tik nogmaals op ‘Liever niet’ om verder te gaan.",
                  "Remaining sets skipped. Completed sets are kept. Tap ‘Avoid’ again to continue.",
                )}
              </Text>
            )}
            {ex.done.map((set, si) =>
              skipped && !set ? null : (
                <SetRow key={si} ex={ex} ei={ei} si={si} />
              ),
            )}
          </Panel>
        );
      })}
      {session.archivedSets.length > 0 && (
        <Panel>
          <Text style={s.muted}>
            ✓ {session.archivedSets.length}{" "}
            {t(
              "eerdere set(s) bewaard. Ze tellen mee in je voortgang en geschiedenis.",
              "previous set(s) kept. They count towards your progress and history.",
            )}
          </Text>
        </Panel>
      )}
      <View style={[s.row, { alignItems: "stretch" }]}>
        <Panel style={s.flex}>
          <Text style={s.eyebrow}>{t("BLIJF BOUWEN", "KEEP BUILDING")}</Text>
          <Text style={styles.clock}>
            {done} / {total}
          </Text>
          <Text style={s.muted}>{t("sets afgerond", "sets completed")}</Text>
          <ProgressBar
            value={total ? (done / total) * 100 : 0}
            label={t("Afgeronde sets", "Completed sets")}
          />
          <Text style={s.small}>
            {!total
              ? t(
                  "Alle oefeningen overgeslagen. Zet een oefening terug om te trainen.",
                  "All exercises skipped. Restore an exercise to train.",
                )
              : done === total
                ? t(
                    "Alle sets klaar. Rond je training af!",
                    "All sets complete. Finish your workout!",
                  )
                : done
                  ? t(
                      `Nog ${total - done} sets. Blijf gaan!`,
                      `${total - done} sets left. Keep going!`,
                    )
                  : t("Klaar voor je eerste set?", "Ready for your first set?")}
          </Text>
        </Panel>
        <View style={s.flex}>
          <SessionClock />
        </View>
      </View>
      <View style={{ gap: 12, paddingBottom: insets.bottom }}>
        <Button onPress={finish}>
          {t("✓ Training afronden", "✓ Finish workout")}
        </Button>
        <Button danger onPress={() => setCancel(true)}>
          {t("Training stoppen", "Stop workout")}
        </Button>
        <Text style={s.small}>
          {t(
            "Je sets worden automatisch tussentijds bewaard.",
            "Your sets are saved automatically as you go.",
          )}
        </Text>
      </View>
      {alternative !== null && (
        <Alternatives
          exercise={session.exercises[alternative]}
          onClose={() => setAlternative(null)}
          onChoose={(ex) =>
            update((prev) => replaceSessionExercise(prev, alternative, ex))
          }
        />
      )}
      {cancel && (
        <Confirm
          title={t("Training stoppen?", "Stop workout?")}
          description={t(
            "Deze workout stoppen zonder op te slaan?",
            "Stop this workout without saving it?",
          )}
          confirm={t("Training stoppen", "Stop workout")}
          onClose={() => setCancel(false)}
          onConfirm={() => {
            update((prev) => ({ ...prev, session: null }));
            router.replace("/workouts");
          }}
        />
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  set: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#303b31",
    gap: 8,
  },
  clock: {
    color: C.lime,
    fontSize: 37,
    fontWeight: "900",
    letterSpacing: -1.7,
    fontVariant: ["tabular-nums"],
  },
});
