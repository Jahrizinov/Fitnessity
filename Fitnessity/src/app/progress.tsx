import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Button,
  C,
  Dialog,
  Field,
  Heading,
  Panel,
  ProgressBar,
  Screen,
  Select,
  s,
} from "@/components/fitnessity/ui";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import {
  goalProgress,
  historyValue,
  validTrackingGoal,
  type GoalMetric,
} from "@/state/tracking";
import { fromKg, numberValue, todayKey } from "@/state/workout";

export default function ProgressScreen() {
  const { state, update, notice } = useFitnessity();
  const { t, locale } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [metric, setMetric] = useState<GoalMetric>("workouts");
  const [target, setTarget] = useState("12");
  const [startDate, setStartDate] = useState(todayKey());
  const [details, setDetails] = useState<GoalMetric | null>(null);
  const [historyLimit, setHistoryLimit] = useState(5);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const goal = state.progressGoal;
  const progress = goal ? goalProgress(state.history, goal) : null;
  const metrics: { id: GoalMetric; label: string; unit: string }[] = [
    {
      id: "workouts",
      label: t("Alle workouts", "All workouts"),
      unit: "workouts",
    },
    {
      id: "minutes",
      label: t("Trainingsduur", "Training time"),
      unit: t("minuten", "minutes"),
    },
    { id: "sets", label: t("Alle sets", "All sets"), unit: "sets" },
  ];
  const labelFor = (value: GoalMetric) =>
    metrics.find((item) => item.id === value)!.unit;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return {
      date,
      count: state.history.filter((w) => todayKey(w.date) === todayKey(date))
        .length,
    };
  });
  const maximum = Math.max(1, ...days.map((d) => d.count));
  const records = new Map<string, number>();
  state.history.forEach((w) =>
    w.sets.forEach((set) => {
      if (set.weightKg > (records.get(set.exercise) || 0))
        records.set(set.exercise, set.weightKg);
    }),
  );

  function openGoal() {
    setMetric(goal?.metric ?? "workouts");
    setTarget(String(goal?.target ?? 12));
    setStartDate(goal?.startDate ?? todayKey());
    setEditing(true);
  }
  function saveGoal() {
    const nextGoal = { metric, target: numberValue(target), startDate };
    if (!validTrackingGoal(nextGoal)) {
      notice(
        t(
          "Kies een heel doel van 1–1.000.000 en een geldige startdatum (JJJJ-MM-DD).",
          "Choose a whole target from 1–1,000,000 and a valid start date (YYYY-MM-DD).",
        ),
      );
      return;
    }
    update((previous) => ({ ...previous, progressGoal: nextGoal }));
    setEditing(false);
    notice(t("Je doel is opgeslagen.", "Your goal has been saved."));
  }

  return (
    <Screen title={t("Voortgang", "Progress")}>
      <Heading
        title={t("Elke stap telt.", "Every step counts.")}
        description={t(
          "Jouw trainingen, jouw doel, jouw resultaat.",
          "Your training, your goal, your results.",
        )}
      />
      <Panel style={styles.goal}>
        <View style={s.row}>
          <View style={s.flex}>
            <Text style={s.eyebrow}>{t("JOUW DOEL", "YOUR GOAL")}</Text>
            <Text style={s.h3}>
              {goal
                ? `${goal.target.toLocaleString(locale)} ${labelFor(goal.metric)}`
                : t("Waar werk jij naartoe?", "What are you working towards?")}
            </Text>
          </View>
          <Button soft onPress={openGoal}>
            {goal ? t("Wijzigen", "Edit") : t("Instellen", "Set goal")}
          </Button>
        </View>
        {goal && progress ? (
          <>
            <View
              style={[
                s.row,
                { justifyContent: "space-between", alignItems: "baseline" },
              ]}
            >
              <Text style={styles.goalValue}>
                {Number(progress.current.toFixed(1)).toLocaleString(locale)}
                <Text style={s.muted}>
                  {" "}
                  / {goal.target.toLocaleString(locale)}
                </Text>
              </Text>
              <Text style={styles.percent}>
                {Math.floor(progress.percent)}%
              </Text>
            </View>
            <ProgressBar
              value={progress.percent}
              label={t("Voortgang naar je doel", "Progress towards your goal")}
            />
            <Text style={s.small}>
              {progress.remaining === 0
                ? t(
                    "Doel behaald. Tijd om dit te vieren!",
                    "Goal reached. Time to celebrate!",
                  )
                : `${Number(progress.remaining.toFixed(1)).toLocaleString(locale)} ${labelFor(goal.metric)} ${t("te gaan", "to go")}`}{" "}
              · {t("sinds", "since")}{" "}
              {new Date(`${goal.startDate}T12:00:00`).toLocaleDateString(
                locale,
              )}
            </Text>
          </>
        ) : (
          <Text style={s.muted}>
            {t(
              "Stel een doel in voor workouts, trainingsminuten of sets en volg hier je voortgang.",
              "Set a workout, training minute or set target and track your progress here.",
            )}
          </Text>
        )}
      </Panel>

      <View style={{ gap: 10 }}>
        <Text style={s.eyebrow}>{t("JOUW TOTAAL", "YOUR TOTALS")}</Text>
        <View style={styles.totals}>
          {metrics.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: details === item.id }}
              accessibilityLabel={`${item.label}: ${historyValue(state.history, item.id)}. ${t("Bekijk details", "View details")}`}
              onPress={() => {
                setDetails(details === item.id ? null : item.id);
                setHistoryLimit(5);
              }}
              style={({ pressed }) => [
                styles.total,
                details === item.id && styles.totalActive,
                pressed && s.pressed,
              ]}
            >
              <Text
                style={styles.totalValue}
                adjustsFontSizeToFit
                numberOfLines={1}
              >
                {Number(
                  historyValue(state.history, item.id).toFixed(1),
                ).toLocaleString(locale)}
              </Text>
              <Text style={styles.totalLabel}>{item.label}</Text>
              <Text style={styles.totalHint}>
                {item.id === "minutes" ? "min" : t("afgerond", "completed")}{" "}
                {details === item.id ? "⌃" : "⌄"}
              </Text>
            </Pressable>
          ))}
        </View>
        {details && (
          <Panel>
            <Text style={s.h3}>
              {t("Trainingsdetails", "Training details")} · {labelFor(details)}
            </Text>
            {state.history.length ? (
              [...state.history]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, historyLimit)
                .map((entry) => (
                  <View key={entry.id} style={s.listLine}>
                    <View style={s.flex}>
                      <Text style={s.body}>{entry.name}</Text>
                      <Text style={s.small}>
                        {new Date(entry.date).toLocaleDateString(locale, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </Text>
                    </View>
                    <Text style={styles.detailValue}>
                      {details === "workouts"
                        ? 1
                        : details === "minutes"
                          ? Number(entry.minutes.toFixed(1))
                          : entry.sets.length}{" "}
                      {labelFor(details)}
                    </Text>
                  </View>
                ))
            ) : (
              <Text style={s.muted}>
                {t(
                  "Je eerste afgeronde workout verschijnt hier.",
                  "Your first completed workout will appear here.",
                )}
              </Text>
            )}
            {state.history.length > historyLimit && (
              <Button
                soft
                onPress={() => setHistoryLimit((limit) => limit + 5)}
              >
                {t("Meer trainingen", "More workouts")}
              </Button>
            )}
          </Panel>
        )}
      </View>

      <Panel>
        <View style={s.row}>
          <Text style={[s.h3, s.flex]}>{t("Deze week", "This week")}</Text>
          <Text style={s.small}>{t("Afgelopen 7 dagen", "Past 7 days")}</Text>
        </View>
        <View style={styles.chart}>
          {days.map(({ date, count }) => (
            <View
              key={todayKey(date)}
              accessibilityLabel={`${date.toLocaleDateString(locale)}: ${count} workouts`}
              style={styles.chartColumn}
            >
              <Text style={s.small}>{count}</Text>
              <View
                style={[
                  styles.chartBar,
                  { height: Math.max(4, (count / maximum) * 110) },
                ]}
              />
              <Text style={s.small}>
                {date.toLocaleDateString(locale, { weekday: "short" })}
              </Text>
            </View>
          ))}
        </View>
      </Panel>
      <Panel>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: recordsOpen }}
          onPress={() => setRecordsOpen(!recordsOpen)}
          style={[s.row, { minHeight: 44 }]}
        >
          <View style={s.flex}>
            <Text style={s.h3}>
              {t("Persoonlijke records", "Personal records")}
            </Text>
            <Text style={s.small}>
              {records.size} {t("oefeningen", "exercises")}
            </Text>
          </View>
          <Text style={styles.percent}>{recordsOpen ? "−" : "+"}</Text>
        </Pressable>
        {recordsOpen && (
          <>
            <Text style={s.small}>
              {t(
                "Hoogste opgeslagen gewicht per oefening.",
                "Highest logged weight for each exercise.",
              )}
            </Text>
            {records.size ? (
              [...records]
                .sort((a, b) => b[1] - a[1])
                .map(([name, weight]) => (
                  <View style={s.listLine} key={name}>
                    <Text style={[s.body, s.flex]}>{name}</Text>
                    <Text style={styles.detailValue}>
                      {Number(
                        fromKg(weight, state.profile.unit).toFixed(1),
                      ).toLocaleString(locale)}{" "}
                      {state.profile.unit}
                    </Text>
                  </View>
                ))
            ) : (
              <Text style={s.muted}>
                {t(
                  "Rond een workout af om je eerste record te zien.",
                  "Complete a workout to see your first record.",
                )}
              </Text>
            )}
          </>
        )}
      </Panel>
      {editing && (
        <Dialog
          title={t("Stel jouw doel in", "Set your goal")}
          onClose={() => setEditing(false)}
        >
          <Select
            label={t("Wat wil je bereiken?", "What do you want to achieve?")}
            value={metric}
            options={metrics.map((item) => ({
              value: item.id,
              label: item.unit,
            }))}
            onChange={(value) => setMetric(value as GoalMetric)}
          />
          <Field
            label={t("Doel (aantal)", "Target (number)")}
            keyboardType="number-pad"
            value={target}
            onChangeText={setTarget}
            maxLength={7}
          />
          <Field
            label={t("Startdatum (JJJJ-MM-DD)", "Start date (YYYY-MM-DD)")}
            value={startDate}
            onChangeText={setStartDate}
            placeholder={todayKey()}
            maxLength={10}
            autoCapitalize="none"
          />
          <Text style={s.small}>
            {t(
              "Afgeronde trainingen vanaf deze datum tellen mee voor je doel.",
              "Completed workouts from this date count towards your goal.",
            )}
          </Text>
          <Button onPress={saveGoal}>{t("Doel opslaan", "Save goal")}</Button>
        </Dialog>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  goal: { borderColor: "#657d3d", backgroundColor: "#222d1e" },
  goalValue: {
    color: C.text,
    fontSize: 32,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  percent: { color: C.lime, fontSize: 20, fontWeight: "800" },
  totals: { flexDirection: "row", gap: 8, alignItems: "stretch" },
  total: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    padding: 10,
    gap: 5,
  },
  totalActive: { borderColor: C.lime, backgroundColor: "#263022" },
  totalValue: {
    color: C.lime,
    fontSize: 26,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  totalLabel: {
    color: C.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700",
    minHeight: 34,
  },
  totalHint: { color: C.muted, fontSize: 10, lineHeight: 15 },
  detailValue: {
    color: C.lime,
    fontSize: 14,
    fontWeight: "800",
    flexShrink: 1,
    textAlign: "right",
  },
  chart: {
    flexDirection: "row",
    gap: 10,
    height: 165,
    alignItems: "flex-end",
    paddingTop: 12,
  },
  chartColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
  },
  chartBar: {
    width: "100%",
    maxWidth: 36,
    backgroundColor: C.lime,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
});
