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
  s,
} from "@/components/fitnessity/ui";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import { mealTotals, parseMealValues } from "@/state/tracking";
import { todayKey, uid } from "@/state/workout";

const moments = [
  { value: "Ontbijt", en: "Breakfast", time: "07:00–10:00", mark: "01" },
  { value: "Lunch", en: "Lunch", time: "12:00–14:00", mark: "02" },
  { value: "Avondeten", en: "Dinner", time: "17:00–20:00", mark: "03" },
  { value: "Snack", en: "Snack", time: "", mark: "04" },
  { value: "Voor training", en: "Pre-workout", time: "", mark: "05" },
  { value: "Na training", en: "Post-workout", time: "", mark: "06" },
];
const currentTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

export default function NutritionScreen() {
  const { state, update, notice } = useFitnessity();
  const { t, locale } = useLanguage();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("Ontbijt");
  const [time, setTime] = useState(currentTime);
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const today = state.meals.filter(
    (meal) => todayKey(meal.date) === todayKey(),
  );
  const totals = mealTotals(today);
  const number = (value: number) =>
    Number(value.toFixed(1)).toLocaleString(locale);
  const calorieGoal = Math.max(1, state.profile.kcal);
  const macros = [
    {
      label: t("Eiwitten", "Protein"),
      value: totals.protein,
      color: "#c3ff4d",
    },
    {
      label: t("Koolhydraten", "Carbs"),
      value: totals.carbs,
      color: "#f4c271",
    },
    { label: t("Vetten", "Fat"), value: totals.fat, color: "#a6b8ff" },
  ];
  const momentLabel = (value: string) => {
    const moment = moments.find((item) => item.value === value);
    return moment ? t(moment.value, moment.en) : value;
  };
  const mealGroups = [
    ...moments.map((moment) => moment.value),
    ...new Set(
      today
        .map((meal) => meal.type)
        .filter((value) => !moments.some((moment) => moment.value === value)),
    ),
  ];

  function openMeal(moment = type) {
    setType(moment);
    setTime(currentTime());
    setAdding(true);
  }
  function save() {
    const values = parseMealValues({ kcal, protein, carbs, fat, time });
    if (
      !name.trim() ||
      !values ||
      !moments.some((moment) => moment.value === type)
    ) {
      notice(
        t(
          "Vul een naam, geldige voedingswaarden en een tijd als 12:30 in. Calorieën: 0–10.000; macro’s: 0–1.000 g.",
          "Enter a name, valid nutrition values and a time such as 12:30. Calories: 0–10,000; macros: 0–1,000 g.",
        ),
      );
      return;
    }
    const [hours, minutes] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    update((previous) => ({
      ...previous,
      meals: [
        ...previous.meals,
        {
          id: uid(),
          name: name.trim(),
          type,
          time,
          ...values,
          date: date.toISOString(),
        },
      ],
    }));
    setName("");
    setKcal("");
    setProtein("");
    setCarbs("");
    setFat("");
    setAdding(false);
    notice(t("Maaltijd opgeslagen.", "Meal saved."));
  }

  return (
    <Screen title={t("Voeding", "Nutrition")}>
      <View style={s.row}>
        <View style={s.flex}>
          <Heading
            title={t("Voed je vooruitgang.", "Fuel your progress.")}
            description={new Date().toLocaleDateString(locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          />
        </View>
      </View>
      <Panel style={styles.summary}>
        <Text style={s.eyebrow}>{t("VANDAAG", "TODAY")}</Text>
        <View style={[s.row, { alignItems: "baseline", flexWrap: "wrap" }]}>
          <Text style={styles.calories}>
            {Math.round(totals.kcal).toLocaleString(locale)}
          </Text>
          <Text style={s.muted}>
            / {state.profile.kcal.toLocaleString(locale)} kcal
          </Text>
        </View>
        <ProgressBar
          value={(totals.kcal / calorieGoal) * 100}
          label={t("Dagdoel calorieën", "Daily calorie target")}
        />
        <Text style={s.small}>
          {totals.kcal <= calorieGoal
            ? `${Math.round(calorieGoal - totals.kcal).toLocaleString(locale)} kcal ${t("over tot je dagdoel", "left to your daily target")}`
            : `${Math.round(totals.kcal - calorieGoal).toLocaleString(locale)} kcal ${t("boven je dagdoel", "above your daily target")}`}
        </Text>
        <View style={styles.macroRow}>
          {macros.map((macro) => (
            <View key={macro.label} style={styles.macro}>
              <View
                style={[styles.macroDot, { backgroundColor: macro.color }]}
              />
              <Text style={styles.macroLabel}>{macro.label}</Text>
              <Text style={styles.macroValue}>
                {number(macro.value)} <Text style={s.small}>g</Text>
              </Text>
            </View>
          ))}
        </View>
        {today.some(
          (meal) => meal.carbs === undefined || meal.fat === undefined,
        ) && (
          <Text style={s.small}>
            {t(
              "Bij oudere maaltijden kunnen koolhydraten en vetten ontbreken.",
              "Older meals may be missing carbohydrate and fat values.",
            )}
          </Text>
        )}
      </Panel>
      <Button icon="nutrition" onPress={() => openMeal()}>
        {t("+ Maaltijd toevoegen", "+ Add meal")}
      </Button>
      <View style={{ gap: 12 }}>
        <View style={s.row}>
          <Text style={[s.h3, s.flex]}>
            {t("Jouw maaltijdmomenten", "Your meals")}
          </Text>
          <Text style={s.small}>
            {today.length} {t("geregistreerd", "logged")}
          </Text>
        </View>
        {!today.length && (
          <Text style={s.muted}>
            {t(
              "Voeg je eerste maaltijd toe. Je dag wordt hieronder per maaltijdmoment ingedeeld.",
              "Add your first meal. Your day is organised by meal occasion below.",
            )}
          </Text>
        )}
        {mealGroups
          .filter(
            (moment) =>
              moments.slice(0, 4).some((item) => item.value === moment) ||
              today.some((meal) => meal.type === moment),
          )
          .map((moment) => {
            const entries = today
              .filter((meal) => meal.type === moment)
              .sort(
                (a, b) =>
                  new Date(a.date).getTime() - new Date(b.date).getTime(),
              );
            const groupTotals = mealTotals(entries);
            const definition = moments.find((item) => item.value === moment);
            return (
              <Panel key={moment} style={{ gap: 8 }}>
                <View style={s.row}>
                  <View style={styles.momentMark}>
                    <Text style={styles.momentMarkText}>
                      {definition?.mark ?? "·"}
                    </Text>
                  </View>
                  <View style={s.flex}>
                    <Text style={styles.groupTitle}>{momentLabel(moment)}</Text>
                    <Text style={s.small}>
                      {entries.length
                        ? `${Math.round(groupTotals.kcal).toLocaleString(locale)} kcal · ${entries.length} ${t("items", "items")}`
                        : t("Nog niets toegevoegd", "Nothing added yet")}
                    </Text>
                  </View>
                  {definition && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${t("Toevoegen aan", "Add to")} ${momentLabel(moment)}`}
                      onPress={() => openMeal(moment)}
                      style={styles.addMoment}
                    >
                      <Text style={styles.addText}>+</Text>
                    </Pressable>
                  )}
                </View>
                {entries.map((meal) => (
                  <View
                    key={meal.id}
                    style={[s.listLine, { paddingVertical: 10 }]}
                  >
                    <View style={s.flex}>
                      <View
                        style={[
                          s.row,
                          { alignItems: "baseline", flexWrap: "wrap", gap: 6 },
                        ]}
                      >
                        <Text
                          style={[s.body, { fontWeight: "700", flexShrink: 1 }]}
                        >
                          {meal.name}
                        </Text>
                        <Text style={s.small}>
                          {meal.time ??
                            new Date(meal.date).toLocaleTimeString(locale, {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                        </Text>
                      </View>
                      <Text style={s.small}>{number(meal.kcal)} kcal</Text>
                      <Text style={styles.entryMacros}>
                        {t("Eiwit", "Protein")} {number(meal.protein)} g ·{" "}
                        {t("Carbs", "Carbs")} {number(meal.carbs ?? 0)} g ·{" "}
                        {t("Vet", "Fat")} {number(meal.fat ?? 0)} g
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${t("Verwijder", "Delete")} ${meal.name}`}
                      onPress={() =>
                        update((previous) => ({
                          ...previous,
                          meals: previous.meals.filter(
                            (entry) => entry.id !== meal.id,
                          ),
                        }))
                      }
                      style={styles.remove}
                    >
                      <Text style={{ color: "#ed9a9c", fontSize: 23 }}>×</Text>
                    </Pressable>
                  </View>
                ))}
              </Panel>
            );
          })}
      </View>
      {adding && (
        <Dialog
          title={t("Maaltijd toevoegen", "Add meal")}
          onClose={() => setAdding(false)}
        >
          <Text style={s.label}>
            {t("Kies je maaltijdmoment", "Choose your meal occasion")}
          </Text>
          <View style={styles.momentGrid}>
            {moments.map((moment) => (
              <Pressable
                key={moment.value}
                accessibilityRole="button"
                accessibilityState={{ selected: type === moment.value }}
                onPress={() => setType(moment.value)}
                style={({ pressed }) => [
                  styles.momentOption,
                  type === moment.value && styles.momentSelected,
                  pressed && s.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.momentLabel,
                    type === moment.value && { color: C.lime },
                  ]}
                >
                  {t(moment.value, moment.en)}
                </Text>
                <Text style={styles.momentTime}>
                  {moment.time ||
                    (moment.value === "Snack"
                      ? t("Tussendoor", "Between meals")
                      : t("Rond je workout", "Around your workout"))}
                </Text>
              </Pressable>
            ))}
          </View>
          <Field
            label={t("Tijdstip (UU:MM)", "Time (HH:MM)")}
            value={time}
            onChangeText={setTime}
            placeholder="12:30"
            maxLength={5}
            keyboardType="numbers-and-punctuation"
          />
          <Field
            label={t("Wat heb je gegeten?", "What did you eat?")}
            value={name}
            onChangeText={setName}
            placeholder={t("Bijv. Kwark met fruit", "E.g. Yoghurt with fruit")}
            maxLength={80}
          />
          <View style={styles.fieldRow}>
            <View style={s.flex}>
              <Field
                label={t("Calorieën (kcal)", "Calories (kcal)")}
                value={kcal}
                onChangeText={setKcal}
                keyboardType="decimal-pad"
                placeholder="0"
                maxLength={8}
              />
            </View>
            <View style={s.flex}>
              <Field
                label={t("Eiwitten (g)", "Protein (g)")}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
                placeholder="0"
                maxLength={8}
              />
            </View>
          </View>
          <View style={styles.fieldRow}>
            <View style={s.flex}>
              <Field
                label={t("Koolhydraten (g)", "Carbs (g)")}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
                placeholder="0"
                maxLength={8}
              />
            </View>
            <View style={s.flex}>
              <Field
                label={t("Vetten (g)", "Fat (g)")}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
                placeholder="0"
                maxLength={8}
              />
            </View>
          </View>
          <Text style={s.small}>
            {t(
              "Vul de waarden van je portie in. Lege macrovelden tellen als 0 g.",
              "Enter the values for your portion. Empty macro fields count as 0 g.",
            )}
          </Text>
          <Button onPress={save}>{t("Maaltijd opslaan", "Save meal")}</Button>
        </Dialog>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { borderColor: "#556b38", backgroundColor: "#20291c" },
  calories: {
    color: C.text,
    fontSize: 42,
    fontWeight: "900",
    letterSpacing: -1.5,
    fontVariant: ["tabular-nums"],
  },
  macroRow: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderColor: "#3b4932",
    paddingTop: 14,
    marginTop: 4,
  },
  macro: { flex: 1, gap: 5, minWidth: 0 },
  macroDot: { width: 16, height: 3, borderRadius: 2 },
  macroLabel: { color: C.muted, fontSize: 11, lineHeight: 16, flexShrink: 1 },
  macroValue: { color: C.text, fontSize: 20, fontWeight: "800" },
  momentMark: {
    width: 36,
    height: 40,
    borderRadius: 9,
    backgroundColor: "#303c29",
    alignItems: "center",
    justifyContent: "center",
  },
  momentMarkText: { color: C.lime, fontSize: 13, fontWeight: "800" },
  groupTitle: { color: C.text, fontSize: 17, fontWeight: "700" },
  addMoment: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: C.lime, fontSize: 26, fontWeight: "500" },
  entryMacros: { color: C.muted, fontSize: 11, lineHeight: 18 },
  remove: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  momentGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  momentOption: {
    flexBasis: "46%",
    flexGrow: 1,
    borderRadius: 10,
    padding: 12,
    minHeight: 70,
    backgroundColor: "#20271f",
    borderWidth: 1,
    borderColor: C.edge,
    justifyContent: "center",
    gap: 4,
  },
  momentSelected: { borderColor: C.lime, backgroundColor: "#304025" },
  momentLabel: { color: C.text, fontSize: 14, fontWeight: "700" },
  momentTime: { color: C.muted, fontSize: 11, lineHeight: 15 },
  fieldRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
});
