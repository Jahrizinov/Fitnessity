import { useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Alternatives } from "@/components/fitnessity/alternatives";
import {
  Button,
  C,
  Dialog,
  Field,
  Header,
  Heading,
  Icon,
  Panel,
  Preferences,
  Select,
  s,
} from "@/components/fitnessity/ui";
import { exerciseTip, movementOf, movements, repUnit } from "@/data/catalog";
import type { Exercise } from "@/data/types";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import { allExercises, numberValue, uid } from "@/state/workout";
import { filterExercises, type ExerciseFilters } from "./library-model";
import { CategoryTile, LibraryPagination } from "./library-ui";

const groups = ["Borst", "Rug", "Benen", "Schouders", "Armen", "Buik"];
const emptyFilters: ExerciseFilters = {
  query: "",
  group: "",
  equipment: "",
  movement: "",
  preference: "",
};
const groupCopy: Record<string, [string, string]> = {
  Borst: ["Duwen & fly", "Press & fly"],
  Rug: ["Trekken & roeien", "Pull & row"],
  Benen: ["Squat, heupen & billen", "Squat, hips & glutes"],
  Schouders: ["Duwen & heffen", "Press & raise"],
  Armen: ["Biceps & triceps", "Biceps & triceps"],
  Buik: ["Core & stabiliteit", "Core & stability"],
};

function ExerciseCard({
  exercise: ex,
  onAlternatives,
}: {
  exercise: Exercise;
  onAlternatives: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { state, preference } = useFitnessity();
  const { t, label } = useLanguage();
  const avoided = state.avoidedExercises.includes(ex.id);
  const liked = state.favorites.includes(ex.id);
  return (
    <Panel style={[styles.card, avoided && { borderColor: "#ad7e70" }]}>
      <View style={s.row}>
        <View style={styles.symbol}>
          <Icon
            name={ex.group === "Buik" ? "progress" : "exercises"}
            color={C.lime}
          />
        </View>
        <View style={s.flex}>
          <Text style={styles.name}>{ex.name}</Text>
          <Text style={s.small}>
            {label(ex.group)} · {label(ex.equipment)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            liked
              ? t("Verwijder uit favorieten", "Remove from favourites")
              : t("Voeg toe aan favorieten", "Add to favourites")
          }
          accessibilityState={{ selected: liked }}
          onPress={() => preference(ex.id, "exercise", "like")}
          style={styles.favorite}
        >
          <Icon name="heart" color={liked ? C.lime : C.muted} size={21} />
        </Pressable>
      </View>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Text style={s.small}>
          {ex.sets} × {ex.reps} {repUnit(ex)} · {ex.rest}s {t("rust", "rest")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${t("Details van", "Details for")} ${ex.name}`}
          onPress={() => setExpanded((v) => !v)}
          style={styles.details}
        >
          <Text style={styles.detailText}>
            {t("Details", "Details")} {expanded ? "−" : "+"}
          </Text>
        </Pressable>
      </View>
      {expanded && (
        <View
          style={{
            gap: 13,
            borderTopWidth: 1,
            borderTopColor: C.edge,
            paddingTop: 12,
          }}
        >
          <Text style={s.small}>
            {label(movements[movementOf(ex)]?.label || "")}
          </Text>
          <Text style={s.muted}>{label(exerciseTip(ex))}</Text>
          <Preferences id={ex.id} />
          {avoided && (
            <Text style={s.small}>
              {t(
                "Wordt overgeslagen in je workouts.",
                "Skipped in your workouts.",
              )}
            </Text>
          )}
          <Button soft icon="swap" onPress={onAlternatives}>
            {t("Bekijk alternatieven", "View alternatives")}
          </Button>
        </View>
      )}
    </Panel>
  );
}

function NewExercise({ onClose }: { onClose: () => void }) {
  const { update, notice } = useFitnessity();
  const { t, label } = useLanguage();
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Borst");
  const [movement, setMovement] = useState("");
  const [equipment, setEquipment] = useState("Eigen gewicht");
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("10");
  const [rest, setRest] = useState("60");
  function save() {
    const a = numberValue(sets),
      b = numberValue(reps),
      c = numberValue(rest);
    if (
      !name.trim() ||
      !Number.isInteger(a) ||
      a < 1 ||
      a > 10 ||
      !Number.isInteger(b) ||
      b < 1 ||
      b > 100 ||
      !Number.isInteger(c) ||
      c < 0 ||
      c > 600
    ) {
      notice(
        t(
          "Vul een naam, 1–10 sets, 1–100 reps en 0–600 sec rust in.",
          "Enter a name, 1–10 sets, 1–100 reps and 0–600 seconds of rest.",
        ),
      );
      return;
    }
    update((prev) => ({
      ...prev,
      customExercises: [
        ...prev.customExercises,
        {
          id: uid(),
          name: name.trim(),
          group,
          equipment,
          sets: a,
          reps: b,
          rest: c,
          movement,
        },
      ],
    }));
    notice(t("Oefening opgeslagen.", "Exercise saved."));
    onClose();
  }
  return (
    <Dialog title={t("Eigen oefening", "Custom exercise")} onClose={onClose}>
      <Field
        label={t("Naam", "Name")}
        value={name}
        onChangeText={setName}
        maxLength={60}
        placeholder={t("Bijv. Cable fly", "E.g. cable fly")}
      />
      <Select
        label={t("Spiergroep", "Muscle group")}
        value={group}
        options={groups.map((value) => ({ value, label: label(value) }))}
        onChange={(value) => {
          setGroup(value);
          setMovement("");
        }}
      />
      <Select
        label={t("Beweging", "Movement")}
        value={movement}
        options={[
          { value: "", label: t("Zelfde spiergroep", "Same muscle group") },
          ...Object.entries(movements)
            .filter(([, m]) => m.label.startsWith(group))
            .map(([value, m]) => ({ value, label: label(m.label) })),
        ]}
        onChange={setMovement}
      />
      <Select
        label={t("Materiaal", "Equipment")}
        value={equipment}
        options={[
          "Eigen gewicht",
          "Barbell",
          "Dumbbells",
          "Machine",
          "Kabel",
          "Weerstandsband",
          "Optrekstang",
        ].map((value) => ({ value, label: label(value) }))}
        onChange={setEquipment}
      />
      <View style={[s.row, { alignItems: "flex-start" }]}>
        <View style={s.flex}>
          <Field
            label="Sets"
            keyboardType="number-pad"
            value={sets}
            onChangeText={setSets}
          />
        </View>
        <View style={s.flex}>
          <Field
            label="Reps"
            keyboardType="number-pad"
            value={reps}
            onChangeText={setReps}
          />
        </View>
        <View style={s.flex}>
          <Field
            label={t("Rust (s)", "Rest (s)")}
            keyboardType="number-pad"
            value={rest}
            onChangeText={setRest}
          />
        </View>
      </View>
      <Button onPress={save}>{t("Oefening opslaan", "Save exercise")}</Button>
    </Dialog>
  );
}

export default function ExercisesScreen() {
  const { state } = useFitnessity();
  const { t, label } = useLanguage();
  const [filters, setFilters] = useState<ExerciseFilters>(emptyFilters);
  const [browse, setBrowse] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [create, setCreate] = useState(false);
  const [alternative, setAlternative] = useState<Exercise | null>(null);
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<Exercise>>(null);
  const exercises = allExercises(state);
  const filtered = filterExercises(state, exercises, filters);
  const resultMode = browse || Object.values(filters).some((v) => v.trim());
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 6) - 1),
  );
  const visible = resultMode
    ? filtered.slice(currentPage * 6, currentPage * 6 + 6)
    : [];
  const filterCount = [
    filters.group,
    filters.equipment,
    filters.movement,
    filters.preference,
  ].filter(Boolean).length;
  function change<K extends keyof ExerciseFilters>(
    key: K,
    value: ExerciseFilters[K],
  ) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(0);
  }
  function reset() {
    setFilters(emptyFilters);
    setBrowse(false);
    setPage(0);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }
  function changePage(next: number) {
    setPage(next);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }
  const summary = [
    filters.group && label(filters.group),
    filters.equipment && label(filters.equipment),
    filters.movement && label(movements[filters.movement]?.label || ""),
    filters.preference === "like"
      ? t("Favorieten", "Favourites")
      : filters.preference === "avoid"
        ? t("Liever niet", "Avoided")
        : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <FlatList
        ref={listRef}
        style={s.flex}
        contentContainerStyle={[s.content, { gap: 12 }]}
        data={visible}
        keyExtractor={(ex) => ex.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        ListHeaderComponent={
          <View style={{ gap: resultMode ? 12 : 18, marginBottom: 4 }}>
            <Header title={t("Oefeningen", "Exercises")} />
            {!resultMode && (
              <Heading
                title={t("Wat wil je trainen?", "What will you train?")}
                description={t(
                  "Kies je focus. Vind een beweging die bij je past.",
                  "Choose your focus. Find a movement that suits you.",
                )}
              />
            )}
            <Field
              label={t("Zoek een oefening", "Search exercises")}
              value={filters.query}
              onChangeText={(v) => change("query", v)}
              placeholder={t(
                "Naam, spiergroep of materiaal",
                "Name, muscle group or equipment",
              )}
              autoCorrect={false}
            />
            <View style={s.row}>
              <Button
                soft
                selected={filters.preference === "like"}
                icon="heart"
                style={s.flex}
                onPress={() =>
                  change(
                    "preference",
                    filters.preference === "like" ? "" : "like",
                  )
                }
              >
                {t("Favorieten", "Favourites")} ({state.favorites.length})
              </Button>
              <Button
                soft
                selected={filterCount > 0}
                onPress={() => setFilterOpen(true)}
              >
                {t("Filters", "Filters")}
                {filterCount ? ` (${filterCount})` : ""} ⌄
              </Button>
            </View>
            {!resultMode ? (
              <>
                <Text style={s.eyebrow}>
                  {t("ONTDEK PER SPIERGROEP", "BROWSE BY MUSCLE GROUP")}
                </Text>
                <View style={[s.grid, { gap: 10 }]}>
                  {groups.map((group) => (
                    <CategoryTile
                      key={group}
                      title={label(group)}
                      description={t(...groupCopy[group])}
                      count={
                        exercises.filter((ex) => ex.group === group).length
                      }
                      icon={group === "Buik" ? "progress" : "exercises"}
                      onPress={() => change("group", group)}
                    />
                  ))}
                </View>
                <Button soft onPress={() => setBrowse(true)}>
                  {t("Bekijk alle oefeningen", "Browse all exercises")} (
                  {exercises.length}) →
                </Button>
                <Button onPress={() => setCreate(true)}>
                  + {t("Eigen oefening", "Custom exercise")}
                </Button>
              </>
            ) : (
              <>
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <Button soft onPress={reset}>
                    ← {t("Overzicht", "Overview")}
                  </Button>
                  <Button soft onPress={() => setCreate(true)}>
                    + {t("Toevoegen", "Add")}
                  </Button>
                </View>
                <View>
                  <Text style={s.h3}>
                    {filters.group
                      ? label(filters.group)
                      : t("Jouw selectie", "Your selection")}
                  </Text>
                  {summary ? <Text style={s.small}>{summary}</Text> : null}
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[s.small, { marginTop: 3 }]}
                  >
                    {filtered.length} {t("oefeningen", "exercises")}
                    {filtered.length
                      ? ` · ${currentPage * 6 + 1}–${Math.min((currentPage + 1) * 6, filtered.length)}`
                      : ""}
                  </Text>
                </View>
                <LibraryPagination
                  page={currentPage}
                  total={filtered.length}
                  onChange={changePage}
                />
              </>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <ExerciseCard
            exercise={item}
            onAlternatives={() => setAlternative(item)}
          />
        )}
        ListEmptyComponent={
          resultMode ? (
            <Panel>
              <Heading
                title={t("Geen oefeningen gevonden", "No exercises found")}
                description={t(
                  "Kies ander materiaal of maak je filters wat ruimer.",
                  "Try different equipment or broaden your filters.",
                )}
              />
              <Button soft onPress={reset}>
                {t("Filters wissen", "Clear filters")}
              </Button>
            </Panel>
          ) : undefined
        }
        ListFooterComponent={
          resultMode && filtered.length > 0 ? (
            <LibraryPagination
              page={currentPage}
              total={filtered.length}
              onChange={changePage}
            />
          ) : undefined
        }
      />
      {filterOpen && (
        <Dialog
          title={t("Verfijn je oefeningen", "Refine your exercises")}
          onClose={() => setFilterOpen(false)}
        >
          <Select
            label={t("Spiergroep", "Muscle group")}
            value={filters.group}
            options={[
              { value: "", label: t("Alle spiergroepen", "All muscle groups") },
              ...groups.map((value) => ({ value, label: label(value) })),
            ]}
            onChange={(v) => {
              change("group", v);
              change("movement", "");
            }}
          />
          <Select
            label={t("Materiaal", "Equipment")}
            value={filters.equipment}
            options={[
              { value: "", label: t("Alle materialen", "All equipment") },
              ...[...new Set(exercises.map((ex) => ex.equipment))].map(
                (value) => ({ value, label: label(value) }),
              ),
            ]}
            onChange={(v) => change("equipment", v)}
          />
          <Select
            label={t("Soort beweging", "Movement pattern")}
            value={filters.movement}
            options={[
              { value: "", label: t("Alle bewegingen", "All movements") },
              ...Object.entries(movements)
                .filter(
                  ([, m]) =>
                    !filters.group || m.label.startsWith(filters.group),
                )
                .map(([value, m]) => ({ value, label: label(m.label) })),
            ]}
            onChange={(v) => change("movement", v)}
          />
          <Select
            label={t("Jouw voorkeur", "Your preference")}
            value={filters.preference}
            options={[
              { value: "", label: t("Alle oefeningen", "All exercises") },
              { value: "like", label: t("Favorieten", "Favourites") },
              { value: "avoid", label: t("Liever niet", "Avoided") },
            ]}
            onChange={(v) => change("preference", v)}
          />
          <Button
            onPress={() => {
              setBrowse(true);
              setFilterOpen(false);
            }}
          >
            {t("Toon", "Show")} {filtered.length} {t("oefeningen", "exercises")}
          </Button>
          <Button soft onPress={reset}>
            {t("Filters wissen", "Clear filters")}
          </Button>
        </Dialog>
      )}
      {create && <NewExercise onClose={() => setCreate(false)} />}
      {alternative && (
        <Alternatives
          exercise={alternative}
          onClose={() => setAlternative(null)}
        />
      )}
    </>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: "#191f1b", borderRadius: 14, padding: 14, gap: 7 },
  symbol: {
    width: 39,
    height: 39,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c3ff4d0d",
  },
  name: { color: C.text, fontSize: 16, fontWeight: "800" },
  favorite: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  details: { minHeight: 44, paddingHorizontal: 8, justifyContent: "center" },
  detailText: { color: C.lime, fontWeight: "700", fontSize: 12 },
});
