import { router, type Href } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Button,
  C,
  Dialog,
  Header,
  HeroBackground,
  Icon,
  s,
  type IconName,
} from "@/components/fitnessity/ui";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import { recommendWorkout, weekHistory } from "@/state/workout";

export default function Dashboard() {
  const { state, update } = useFitnessity();
  const { t } = useLanguage();
  const { height } = useWindowDimensions();
  const [availableHeight, setAvailableHeight] = useState(height - 100);
  const [pulseOpen, setPulseOpen] = useState(false);
  const compact = availableHeight < 650;
  const landscape = availableHeight < 390;
  const week = weekHistory(state);
  const recommendation = recommendWorkout(state);
  const shortcuts: {
    href: Href;
    icon: IconName;
    name: string;
    detail: string;
  }[] = [
    {
      href: "/exercises",
      icon: "exercises",
      name: t("Oefeningen", "Exercises"),
      detail: t("Vind jouw beweging", "Find your movement"),
    },
    {
      href: "/workouts",
      icon: "workouts",
      name: "Workouts",
      detail: t("Kies jouw training", "Choose your training"),
    },
    {
      href: "/progress",
      icon: "progress",
      name: t("Voortgang", "Progress"),
      detail: t("Werk aan je doel", "Work towards your goal"),
    },
    {
      href: "/nutrition",
      icon: "nutrition",
      name: t("Voeding", "Nutrition"),
      detail: t("Jouw dagelijkse energie", "Your daily fuel"),
    },
  ];
  function start() {
    router.navigate(state.session ? "/session" : "/workouts");
  }
  return (
    <View
      style={s.flex}
      onLayout={(e) => setAvailableHeight(e.nativeEvent.layout.height)}
    >
      <View
        style={[
          styles.content,
          { gap: compact ? 8 : 18, paddingVertical: compact ? 8 : 22 },
        ]}
      >
        <Header title={t("Home", "Home")} />
        <View
          style={[
            styles.hero,
            {
              padding: compact ? 12 : 24,
              gap: compact ? 8 : 14,
              minHeight: landscape ? 70 : compact ? 105 : 205,
            },
          ]}
        >
          <HeroBackground />
          {!compact && (
            <Text style={s.eyebrow}>
              {t("JOUW DAG. JOUW TEMPO.", "YOUR DAY. YOUR PACE.")}
            </Text>
          )}
          {!landscape && (
            <Text
              accessibilityRole="header"
              style={[
                styles.heroTitle,
                { fontSize: compact ? 24 : 38, lineHeight: compact ? 27 : 42 },
              ]}
            >
              {t("ELKE REP ", "EVERY REP ")}
              <Text style={{ color: C.lime }}>{t("TELT.", "COUNTS.")}</Text>
            </Text>
          )}
          {!compact && (
            <Text style={s.muted} numberOfLines={1}>
              {t("Hey", "Hey")}{" "}
              {state.profile.name.trim().split(/\s+/)[0] ||
                t("Sporter", "Athlete")}
              , {t("klaar voor vandaag?", "ready for today?")}
            </Text>
          )}
          <View style={s.row}>
            <Button onPress={start} style={{ flex: 1 }}>
              {state.session
                ? t("Verder trainen →", "Resume workout →")
                : t("Start workout →", "Start workout →")}
            </Button>
            <Button
              soft
              onPress={() => setPulseOpen(true)}
              accessibilityLabel={t(
                "Open FIT PULSE aanbeveling",
                "Open FIT PULSE recommendation",
              )}
            >
              {compact ? "PULSE" : "FIT PULSE"}
            </Button>
          </View>
        </View>
        {availableHeight >= 420 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              "Deze week. Bekijk je voortgang",
              "This week. View your progress",
            )}
            onPress={() => router.navigate("/progress")}
            style={[
              styles.week,
              compact && { paddingTop: 17, paddingBottom: 8 },
            ]}
          >
            {[
              { value: week.length, name: t("Workouts", "Workouts") },
              {
                value: week.reduce((n, w) => n + w.minutes, 0),
                name: t("Minuten", "Minutes"),
              },
              {
                value: week.reduce((n, w) => n + w.sets.length, 0),
                name: t("Sets", "Sets"),
              },
            ].map((stat, i) => (
              <View
                key={stat.name}
                style={[styles.metric, i > 0 && styles.divider]}
              >
                <Text
                  style={[styles.metricValue, { fontSize: compact ? 23 : 30 }]}
                >
                  {stat.value}
                </Text>
                <Text style={styles.metricLabel}>{stat.name}</Text>
              </View>
            ))}
            <Text
              style={[
                s.small,
                { position: "absolute", top: 7, right: 10, fontSize: 9 },
              ]}
            >
              {t("DEZE WEEK", "THIS WEEK")}
            </Text>
          </Pressable>
        )}
        <View
          style={[
            styles.shortcuts,
            { minHeight: landscape ? 80 : compact ? 150 : 200 },
          ]}
        >
          {(landscape
            ? [shortcuts]
            : [shortcuts.slice(0, 2), shortcuts.slice(2)]
          ).map((items, row) => (
            <View key={row} style={styles.shortcutRow}>
              {items.map((item) => (
                <Pressable
                  key={String(item.href)}
                  accessibilityRole="button"
                  onPress={() => router.navigate(item.href)}
                  style={({ pressed }) => [
                    styles.shortcut,
                    pressed && s.pressed,
                  ]}
                >
                  <View style={styles.shortcutTop}>
                    <Icon
                      name={item.icon}
                      color={C.lime}
                      size={compact ? 21 : 26}
                    />
                    <Text style={s.small}>↗</Text>
                  </View>
                  <Text
                    style={[
                      styles.shortcutName,
                      { fontSize: compact ? 15 : 18 },
                    ]}
                  >
                    {item.name}
                  </Text>
                  {!compact && (
                    <Text style={s.small} numberOfLines={1}>
                      {item.detail}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </View>
      {pulseOpen && (
        <Dialog title="FIT PULSE" onClose={() => setPulseOpen(false)}>
          <Text style={s.muted}>
            {t(
              "Hoeveel energie heb je vandaag?",
              "How much energy do you have today?",
            )}
          </Text>
          <View style={s.wrap}>
            {(
              [
                { id: "low", name: t("Rustig", "Low") },
                { id: "medium", name: t("Normaal", "Medium") },
                { id: "high", name: t("Veel energie", "High") },
              ] as const
            ).map((p) => (
              <Button
                key={p.id}
                soft
                selected={state.pulse === p.id}
                onPress={() => update((prev) => ({ ...prev, pulse: p.id }))}
              >
                {p.name}
              </Button>
            ))}
          </View>
          <Text style={s.h3}>
            {recommendation.workout?.name ||
              t("Kies jouw workout", "Choose your workout")}
          </Text>
          <Text style={s.muted}>
            {t(
              "Een training op basis van jouw energie en voorkeuren.",
              "A workout based on your energy and preferences.",
            )}
          </Text>
          <Button
            onPress={() => {
              setPulseOpen(false);
              router.navigate(
                state.session
                  ? "/session"
                  : recommendation.workout
                    ? {
                        pathname: "/plan/[id]",
                        params: { id: recommendation.workout.id },
                      }
                    : "/workouts",
              );
            }}
          >
            {state.session
              ? t("Verder trainen →", "Resume workout →")
              : t("Bekijk workout →", "View workout →")}
          </Button>
        </Dialog>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 16,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
  },
  hero: {
    flex: 1,
    justifyContent: "center",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#4c5a36",
    overflow: "hidden",
    backgroundColor: "#20261c",
  },
  heroTitle: {
    fontWeight: "900",
    fontStyle: "italic",
    letterSpacing: -1.2,
    color: C.text,
  },
  week: {
    flexDirection: "row",
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.edge,
    paddingTop: 20,
    paddingBottom: 12,
  },
  metric: { flex: 1, alignItems: "center", gap: 1 },
  divider: { borderLeftWidth: 1, borderLeftColor: C.edge },
  metricValue: {
    color: C.lime,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  metricLabel: { color: C.muted, fontSize: 12 },
  shortcuts: {
    flex: 1,
    maxHeight: 280,
    gap: 10,
  },
  shortcutRow: { flex: 1, flexDirection: "row", gap: 10 },
  shortcut: {
    flex: 1,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    borderRadius: 14,
    padding: 13,
    justifyContent: "center",
    gap: 5,
  },
  shortcutTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  shortcutName: { color: C.text, fontWeight: "700" },
});
