import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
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
import type { Workout } from "@/data/types";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import {
  allExercises,
  allWorkouts,
  availableExercises,
  uid,
} from "@/state/workout";
import {
  estimatedMinutes,
  filterWorkouts,
  type WorkoutFilters,
} from "./library-model";
import { CategoryTile, LibraryPagination } from "./library-ui";

const categories = ["Gym", "Thuis", "Bekende namen", "Eigen"];
const emptyFilters: WorkoutFilters = {
  query: "",
  category: "",
  equipment: "",
  duration: "",
  preference: "",
};
const categoryCopy: Record<string, [string, string]> = {
  Gym: ["Kracht & machines", "Strength & machines"],
  Thuis: ["Jouw ruimte, jouw tempo", "Your space, your pace"],
  "Bekende namen": ["Geïnspireerde schema’s", "Inspired routines"],
  Eigen: ["Zelf samengesteld", "Created by you"],
};

function NewWorkout({ onClose }: { onClose: () => void }) {
  const { state, update, notice } = useFitnessity();
  const { t, label } = useLanguage();
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("");
  function save() {
    if (!name.trim() || !chosen.length) {
      notice(
        t(
          "Vul een naam in en kies minstens één oefening.",
          "Enter a name and choose at least one exercise.",
        ),
      );
      return;
    }
    update((prev) => ({
      ...prev,
      customWorkouts: [
        ...prev.customWorkouts,
        {
          id: uid(),
          name: name.trim(),
          category: "Eigen",
          description: "Jouw eigen schema",
          ids: chosen,
        },
      ],
    }));
    notice(t("Schema opgeslagen.", "Workout saved."));
    onClose();
  }
  const exercises = allExercises(state).filter(
    (ex) =>
      (!group || ex.group === group) &&
      `${ex.name} ${label(ex.group)}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <Dialog title={t("Eigen schema", "Custom workout")} onClose={onClose}>
      <Field
        label={t("Naam van het schema", "Workout name")}
        value={name}
        onChangeText={setName}
        maxLength={60}
        placeholder={t("Bijv. Push day", "E.g. Push day")}
      />
      <Select
        label={t("Spiergroep", "Muscle group")}
        value={group}
        onChange={setGroup}
        options={[
          { value: "", label: t("Alle spiergroepen", "All muscle groups") },
          ...["Borst", "Rug", "Benen", "Schouders", "Armen", "Buik"].map(
            (value) => ({ value, label: label(value) }),
          ),
        ]}
      />
      <Field
        label={`${t("Kies oefeningen", "Choose exercises")} · ${chosen.length} ${t("geselecteerd", "selected")}`}
        value={search}
        onChangeText={setSearch}
        placeholder={t("Zoek oefening", "Search exercises")}
      />
      <ScrollView
        style={{ maxHeight: 260 }}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
      >
        {exercises.map((ex) => (
          <Pressable
            key={ex.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: chosen.includes(ex.id) }}
            onPress={() =>
              setChosen((prev) =>
                prev.includes(ex.id)
                  ? prev.filter((id) => id !== ex.id)
                  : [...prev, ex.id],
              )
            }
            style={s.listLine}
          >
            <Text style={{ color: C.lime, fontSize: 22 }}>
              {chosen.includes(ex.id) ? "☑" : "□"}
            </Text>
            <View style={s.flex}>
              <Text style={s.body}>{ex.name}</Text>
              <Text style={s.small}>
                {label(ex.group)} · {label(ex.equipment)}
              </Text>
            </View>
          </Pressable>
        ))}
        {!exercises.length && (
          <Text style={s.muted}>
            {t("Geen oefeningen gevonden.", "No exercises found.")}
          </Text>
        )}
      </ScrollView>
      <Button onPress={save}>{t("Schema opslaan", "Save workout")}</Button>
    </Dialog>
  );
}

export function WorkoutHistory() {
  const { state } = useFitnessity();
  const { t, locale } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  return (
    <Panel style={{ padding: 14 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((v) => !v)}
        style={[s.row, { minHeight: 44, justifyContent: "space-between" }]}
      >
        <View style={s.flex}>
          <Text style={s.body}>
            {t("Laatste trainingen", "Recent workouts")}
          </Text>
          <Text style={s.small}>
            {state.history.length}{" "}
            {t("workouts afgerond", "workouts completed")}
          </Text>
        </View>
        <Text style={{ color: C.lime }}>{expanded ? "⌃" : "⌄"}</Text>
      </Pressable>
      {expanded &&
        (state.history.length ? (
          state.history
            .slice(-5)
            .reverse()
            .map((w) => (
              <View style={s.listLine} key={w.id}>
                <View style={s.flex}>
                  <Text style={[s.body, { fontWeight: "700" }]}>{w.name}</Text>
                  <Text style={s.small}>
                    {new Date(w.date).toLocaleDateString(locale)} · {w.minutes}{" "}
                    min · {w.sets.length} sets
                  </Text>
                </View>
                <View style={s.tag}>
                  <Text style={s.tagText}>{t("Voltooid", "Completed")}</Text>
                </View>
              </View>
            ))
        ) : (
          <Text style={s.muted}>
            {t(
              "Je hebt nog geen workouts afgerond.",
              "You have not completed a workout yet.",
            )}
          </Text>
        ))}
    </Panel>
  );
}

function WorkoutCard({ workout: w }: { workout: Workout }) {
  const { state, preference } = useFitnessity();
  const { t, label } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const selected = availableExercises(state, w);
  const liked = state.workoutPreferences[w.id] === "like";
  const avoided = state.workoutPreferences[w.id] === "avoid";
  return (
    <Panel style={[styles.card, avoided && { borderColor: "#ad7e70" }]}>
      <View style={s.row}>
        <View style={styles.symbol}>
          {w.initials ? (
            <Text style={{ color: C.lime, fontWeight: "800" }}>
              {w.initials}
            </Text>
          ) : (
            <Icon name="workouts" color={C.lime} />
          )}
        </View>
        <View style={s.flex}>
          <Text style={s.small}>{label(w.category)}</Text>
          <Text style={styles.name}>{w.name}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            liked
              ? t("Verwijder uit favorieten", "Remove from favourites")
              : t("Voeg toe aan favorieten", "Add to favourites")
          }
          accessibilityState={{ selected: liked }}
          onPress={() => preference(w.id, "workout", "like")}
          style={styles.favorite}
        >
          <Icon name="heart" color={liked ? C.lime : C.muted} />
        </Pressable>
      </View>
      <Text style={s.small}>
        {selected.length} {t("oefeningen", "exercises")} ·{" "}
        {selected.reduce((n, ex) => n + ex.sets, 0)} sets · ≈{" "}
        {estimatedMinutes(selected)} min
      </Text>
      <View style={[s.row, { justifyContent: "space-between" }]}>
        <Button
          style={{ flex: 1 }}
          icon="workouts"
          onPress={() =>
            router.push(
              state.session
                ? "/session"
                : { pathname: "/plan/[id]", params: { id: w.id } },
            )
          }
        >
          {state.session
            ? t("Verder trainen", "Resume workout")
            : t("Kies workout", "Choose workout")}{" "}
          →
        </Button>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${t("Details van", "Details for")} ${w.name}`}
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
            gap: 12,
            borderTopWidth: 1,
            borderTopColor: C.edge,
            paddingTop: 12,
          }}
        >
          <Text style={s.muted}>{label(w.description)}</Text>
          {w.person && (
            <Text style={s.small}>
              {w.person} · {t("Fitnessity-variant", "Fitnessity adaptation")}
            </Text>
          )}
          <Text style={s.small}>
            {selected.map((ex) => ex.name).join(" · ")}
          </Text>
          <Preferences id={w.id} type="workout" />
          <Text style={s.small}>
            {avoided
              ? t(
                  "Wordt niet aanbevolen in FIT PULSE.",
                  "Will not be recommended by FIT PULSE.",
                )
              : liked
                ? t(
                    "Favoriet · krijgt voorrang in FIT PULSE.",
                    "Favourite · prioritised in FIT PULSE.",
                  )
                : t(
                    "Je voorkeuren tellen mee in FIT PULSE.",
                    "FIT PULSE takes your preferences into account.",
                  )}
          </Text>
          {w.ids.length !== selected.length && (
            <Text style={s.small}>
              {w.ids.length - selected.length}{" "}
              {t("oefening(en) overgeslagen.", "exercise(s) skipped.")}
            </Text>
          )}
          <Text style={s.small}>
            {t(
              "Tijdsduur is een schatting op basis van sets, herhalingen en rust.",
              "Duration is an estimate based on sets, repetitions and rest.",
            )}
          </Text>
        </View>
      )}
    </Panel>
  );
}

export default function WorkoutsScreen() {
  const { state } = useFitnessity();
  const { t, label } = useLanguage();
  const [filters, setFilters] = useState<WorkoutFilters>(emptyFilters);
  const [browse, setBrowse] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [create, setCreate] = useState(false);
  const [page, setPage] = useState(0);
  const listRef = useRef<FlatList<Workout>>(null);
  const workouts = allWorkouts(state);
  const filtered = filterWorkouts(state, workouts, filters);
  const resultMode = browse || Object.values(filters).some((v) => v.trim());
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 6) - 1),
  );
  const visible = resultMode
    ? filtered.slice(currentPage * 6, currentPage * 6 + 6)
    : [];
  const filterCount = [
    filters.category,
    filters.equipment,
    filters.duration,
    filters.preference,
  ].filter(Boolean).length;
  const durationOptions = [
    { value: "", label: t("Elke duur", "Any duration") },
    { value: "short", label: t("Kort · t/m 20 min", "Short · up to 20 min") },
    { value: "medium", label: "20–40 min" },
    {
      value: "long",
      label: t("Langer · meer dan 40 min", "Long · over 40 min"),
    },
  ];
  function change<K extends keyof WorkoutFilters>(
    key: K,
    value: WorkoutFilters[K],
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
    filters.category && label(filters.category),
    filters.equipment && label(filters.equipment),
    filters.duration &&
      durationOptions.find((d) => d.value === filters.duration)?.label,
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
        keyExtractor={(w) => w.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        ListHeaderComponent={
          <View style={{ gap: resultMode ? 12 : 18, marginBottom: 4 }}>
            <Header title="Workouts" />
            {!resultMode && (
              <Heading
                title={t("Jouw volgende training.", "Your next workout.")}
                description={t(
                  "Thuis of in de gym. Kies wat bij je dag past.",
                  "At home or at the gym. Find what fits your day.",
                )}
              />
            )}
            {state.session && (
              <Panel
                style={{
                  borderColor: "#687e46",
                  backgroundColor: "#252e1f",
                  padding: 14,
                }}
              >
                <Text style={s.eyebrow}>
                  {t("GA VERDER WAAR JE BLEEF", "PICK UP WHERE YOU LEFT OFF")}
                </Text>
                <Text style={s.body}>{state.session.name}</Text>
                <Button onPress={() => router.push("/session")}>
                  ▶ {t("Verder trainen", "Resume workout")}
                </Button>
              </Panel>
            )}
            <Field
              label={t("Zoek een workout", "Search workouts")}
              value={filters.query}
              onChangeText={(v) => change("query", v)}
              placeholder={t("Naam, type of sporter", "Name, type or athlete")}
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
                {t("Favorieten", "Favourites")}
              </Button>
              <Button
                soft
                selected={filterCount > 0}
                onPress={() => setFilterOpen(true)}
              >
                Filters{filterCount ? ` (${filterCount})` : ""} ⌄
              </Button>
            </View>
            {!resultMode ? (
              <>
                <Text style={s.eyebrow}>
                  {t("KIES JE TRAININGSSTIJL", "CHOOSE YOUR TRAINING STYLE")}
                </Text>
                <View style={[s.grid, { gap: 10 }]}>
                  {categories.map((category) => (
                    <CategoryTile
                      key={category}
                      title={label(category)}
                      description={t(...categoryCopy[category])}
                      count={
                        workouts.filter((w) => w.category === category).length
                      }
                      icon={
                        category === "Thuis"
                          ? "home"
                          : category === "Bekende namen"
                            ? "profile"
                            : "workouts"
                      }
                      onPress={() => change("category", category)}
                    />
                  ))}
                </View>
                <Button soft onPress={() => setBrowse(true)}>
                  {t("Bekijk alle workouts", "Browse all workouts")} (
                  {workouts.length}) →
                </Button>
                <Button onPress={() => setCreate(true)}>
                  + {t("Eigen schema", "Custom workout")}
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
                    {filters.category
                      ? label(filters.category)
                      : t("Jouw selectie", "Your selection")}
                  </Text>
                  {summary ? <Text style={s.small}>{summary}</Text> : null}
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[s.small, { marginTop: 3 }]}
                  >
                    {filtered.length} workouts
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
        renderItem={({ item }) => <WorkoutCard workout={item} />}
        ListEmptyComponent={
          resultMode ? (
            <Panel>
              <Heading
                title={t("Geen workouts gevonden", "No workouts found")}
                description={
                  filters.category === "Eigen"
                    ? t(
                        "Maak je eerste eigen schema met je favoriete oefeningen.",
                        "Create your first custom workout with your favourite exercises.",
                      )
                    : t(
                        "Probeer andere filters of een kortere zoekterm.",
                        "Try different filters or a shorter search.",
                      )
                }
              />
              <Button
                soft
                onPress={
                  filters.category === "Eigen" ? () => setCreate(true) : reset
                }
              >
                {filters.category === "Eigen"
                  ? t("Maak een schema", "Create a workout")
                  : t("Filters wissen", "Clear filters")}
              </Button>
            </Panel>
          ) : undefined
        }
        ListFooterComponent={
          <View style={{ gap: 18 }}>
            {resultMode && (
              <LibraryPagination
                page={currentPage}
                total={filtered.length}
                onChange={changePage}
              />
            )}
            <WorkoutHistory />
          </View>
        }
      />
      {filterOpen && (
        <Dialog
          title={t("Verfijn je workouts", "Refine your workouts")}
          onClose={() => setFilterOpen(false)}
        >
          <Select
            label={t("Trainingsstijl", "Training style")}
            value={filters.category}
            options={[
              { value: "", label: t("Alle workouts", "All workouts") },
              ...categories.map((value) => ({ value, label: label(value) })),
            ]}
            onChange={(v) => change("category", v)}
          />
          <Select
            label={t("Bevat materiaal", "Includes equipment")}
            value={filters.equipment}
            options={[
              { value: "", label: t("Alle materialen", "All equipment") },
              ...[
                ...new Set(allExercises(state).map((ex) => ex.equipment)),
              ].map((value) => ({ value, label: label(value) })),
            ]}
            onChange={(v) => change("equipment", v)}
          />
          <Select
            label={t("Geschatte tijdsduur", "Estimated duration")}
            value={filters.duration}
            options={durationOptions}
            onChange={(v) => change("duration", v)}
          />
          <Select
            label={t("Jouw voorkeur", "Your preference")}
            value={filters.preference}
            options={[
              { value: "", label: t("Alle workouts", "All workouts") },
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
            {t("Toon", "Show")} {filtered.length} workouts
          </Button>
          <Button soft onPress={reset}>
            {t("Filters wissen", "Clear filters")}
          </Button>
        </Dialog>
      )}
      {create && <NewWorkout onClose={() => setCreate(false)} />}
    </>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: "#191f1b", borderRadius: 14, padding: 15, gap: 12 },
  symbol: {
    width: 41,
    height: 41,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#c3ff4d10",
  },
  name: { color: C.text, fontSize: 17, fontWeight: "800" },
  favorite: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  details: { minHeight: 44, paddingHorizontal: 6, justifyContent: "center" },
  detailText: { color: C.lime, fontWeight: "700", fontSize: 12 },
});
