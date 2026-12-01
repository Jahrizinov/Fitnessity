import { useState } from "react";
import { Text, View } from "react-native";
import {
  Button,
  C,
  Confirm,
  Dialog,
  Field,
  Heading,
  Panel,
  Screen,
  Select,
  s,
} from "@/components/fitnessity/ui";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import { numberValue } from "@/state/workout";

export default function ProfileScreen() {
  const {
    state,
    update,
    notice,
    accounts,
    activeAccountId,
    createAccount,
    switchAccount,
    deleteAccount,
    resetAccount,
  } = useFitnessity();
  const { language, t } = useLanguage();
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState(state.profile.email || "");
  const [age, setAge] = useState(
    state.profile.age ? String(state.profile.age) : "",
  );
  const [height, setHeight] = useState(
    state.profile.heightCm ? String(state.profile.heightCm) : "",
  );
  const [weight, setWeight] = useState(
    state.profile.weightKg ? String(state.profile.weightKg) : "",
  );
  const [goal, setGoal] = useState(state.profile.goal);
  const [kcal, setKcal] = useState(String(state.profile.kcal));
  const [unit, setUnit] = useState(state.profile.unit);
  const [confirmation, setConfirmation] = useState<"clear" | "delete" | null>(
    null,
  );
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");

  function save() {
    const calories = numberValue(kcal);
    const optional = (text: string) =>
      text.trim() ? numberValue(text) : undefined;
    const ageValue = optional(age),
      heightValue = optional(height),
      weightValue = optional(weight);
    if (
      !name.trim() ||
      !Number.isInteger(calories) ||
      calories < 500 ||
      calories > 10000
    ) {
      notice(
        t(
          "Vul een naam en een dagdoel van 500–10000 kcal in.",
          "Enter a name and a daily target of 500–10000 kcal.",
        ),
      );
      return;
    }
    if (
      (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) ||
      (ageValue !== undefined &&
        (!Number.isInteger(ageValue) || ageValue < 1 || ageValue > 120)) ||
      (heightValue !== undefined &&
        (!Number.isFinite(heightValue) ||
          heightValue < 30 ||
          heightValue > 300)) ||
      (weightValue !== undefined &&
        (!Number.isFinite(weightValue) ||
          weightValue < 10 ||
          weightValue > 500))
    ) {
      notice(
        t(
          "Controleer je e-mailadres, leeftijd (1–120), lengte (30–300 cm) en gewicht (10–500 kg).",
          "Check your email, age (1–120), height (30–300 cm), and weight (10–500 kg).",
        ),
      );
      return;
    }
    update((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: name.trim(),
        email: email.trim(),
        age: ageValue,
        heightCm: heightValue,
        weightKg: weightValue,
        goal,
        kcal: calories,
        unit,
      },
    }));
    notice(t("Profiel opgeslagen.", "Profile saved."));
  }

  return (
    <Screen title={t("Profiel", "Profile")}>
      <View style={[s.row, { gap: 16 }]}>
        <View style={[s.avatar, { width: 60, height: 60, borderRadius: 20 }]}>
          <Text style={[s.avatarText, { fontSize: 25 }]}>
            {state.profile.name.trim().charAt(0).toUpperCase() || "F"}
          </Text>
        </View>
        <View style={s.flex}>
          <Text style={s.title}>{state.profile.name}</Text>
          <Text style={[s.small, { color: C.lime }]}>
            {t(
              "Persoonlijk profiel · op dit apparaat",
              "Personal profile · on this device",
            )}
          </Text>
        </View>
      </View>

      <Panel>
        <Heading title={t("Jouw accounts", "Your accounts")} />
        <Text style={s.muted}>
          {t(
            "Iedereen heeft eigen workouts, voeding, doelen en instellingen. Je profielen worden op dit apparaat bewaard.",
            "Everyone has their own workouts, meals, goals, and settings. Your profiles are saved on this device.",
          )}
        </Text>
        <Select
          label={t("Actief profiel", "Active profile")}
          value={activeAccountId}
          options={accounts.map((a) => ({ value: a.id, label: a.name }))}
          onChange={switchAccount}
        />
        <Button
          soft
          onPress={() => {
            setNewName("");
            setCreating(true);
          }}
        >
          {t("+ Account aanmaken", "+ Create account")}
        </Button>
      </Panel>

      <Panel>
        <Heading title={t("Algemene informatie", "General information")} />
        <Field
          label={t("Naam", "Name")}
          value={name}
          onChangeText={setName}
          maxLength={40}
          autoCapitalize="words"
        />
        <Field
          label={t("E-mailadres (optioneel)", "Email address (optional)")}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          maxLength={120}
        />
        <Text style={s.small}>
          {t(
            "Dit e-mailadres is alleen profielinformatie.",
            "This email address is for your profile information only.",
          )}
        </Text>
        <View style={[s.row, { alignItems: "flex-start" }]}>
          <View style={s.flex}>
            <Field
              label={t("Leeftijd", "Age")}
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              maxLength={3}
              placeholder={t("Optioneel", "Optional")}
            />
          </View>
          <View style={s.flex}>
            <Field
              label={t("Lengte (cm)", "Height (cm)")}
              value={height}
              onChangeText={setHeight}
              keyboardType="decimal-pad"
              maxLength={5}
              placeholder={t("Optioneel", "Optional")}
            />
          </View>
        </View>
        <Field
          label={t("Lichaamsgewicht (kg)", "Body weight (kg)")}
          value={weight}
          onChangeText={setWeight}
          keyboardType="decimal-pad"
          maxLength={6}
          placeholder={t("Optioneel", "Optional")}
        />
        <Select
          label={t("Trainingsdoel", "Training goal")}
          value={goal}
          onChange={setGoal}
          options={[
            { value: "Spieropbouw", label: t("Spieropbouw", "Build muscle") },
            { value: "Afvallen", label: t("Afvallen", "Lose weight") },
            { value: "Conditie", label: t("Conditie", "Fitness") },
            {
              value: "Gezond blijven",
              label: t("Gezond blijven", "Stay healthy"),
            },
          ]}
        />
        <Field
          label={t("Dagdoel calorieën (kcal)", "Daily calorie target (kcal)")}
          value={kcal}
          onChangeText={setKcal}
          keyboardType="number-pad"
        />
        <Select
          label={t("Gewichtseenheid bij trainen", "Training weight unit")}
          value={unit}
          onChange={(v) => setUnit(v as "kg" | "lbs")}
          options={[
            { value: "kg", label: "Kilogram (kg)" },
            { value: "lbs", label: t("Pond (lbs)", "Pounds (lbs)") },
          ]}
        />
        <Button onPress={save}>{t("Profiel opslaan", "Save profile")}</Button>
      </Panel>

      <Panel>
        <Heading title={t("Taal", "Language")} />
        <Select
          label={t("Taal van de app", "App language")}
          value={language}
          options={[
            { value: "nl", label: "Nederlands" },
            { value: "en", label: "English" },
          ]}
          onChange={(value) =>
            update((prev) => ({
              ...prev,
              profile: { ...prev.profile, language: value as "nl" | "en" },
            }))
          }
        />
        <Text style={s.small}>
          {t(
            "Je taalkeuze wordt direct opgeslagen voor dit profiel.",
            "Your language preference is saved immediately for this profile.",
          )}
        </Text>
      </Panel>

      <Panel>
        <Heading title={t("Jouw gegevens beheren", "Manage your data")} />
        <Text style={s.muted}>
          {t(
            "Wis de trainingsgegevens van dit profiel of verwijder het hele account. Andere profielen blijven bewaard.",
            "Clear this profile’s training data or delete the entire account. Other profiles are kept.",
          )}
        </Text>
        <Button soft onPress={() => setConfirmation("clear")}>
          {t("Gegevens van dit profiel wissen", "Clear this profile’s data")}
        </Button>
        <Button danger onPress={() => setConfirmation("delete")}>
          {t("Dit account verwijderen", "Delete this account")}
        </Button>
      </Panel>

      {creating && (
        <Dialog
          title={t("Account aanmaken", "Create account")}
          onClose={() => setCreating(false)}
        >
          <Text style={s.muted}>
            {t(
              "Maak een apart persoonlijk profiel op dit apparaat.",
              "Create a separate personal profile on this device.",
            )}
          </Text>
          <Field
            label={t("Naam van het profiel", "Profile name")}
            value={newName}
            onChangeText={setNewName}
            maxLength={40}
            autoCapitalize="words"
          />
          <Button
            disabled={!newName.trim()}
            onPress={() => {
              createAccount(newName);
              setCreating(false);
            }}
          >
            {t("Account aanmaken", "Create account")}
          </Button>
        </Dialog>
      )}

      {confirmation && (
        <Confirm
          title={
            confirmation === "delete"
              ? t("Dit account verwijderen?", "Delete this account?")
              : t("Profielgegevens wissen?", "Clear profile data?")
          }
          description={
            confirmation === "delete"
              ? t(
                  `Het account van ${state.profile.name} met alle workouts, maaltijden, doelen en persoonlijke informatie wordt verwijderd. Dit kan niet ongedaan worden gemaakt. Andere accounts blijven bewaard.`,
                  `${state.profile.name}’s account, workouts, meals, goals, and personal information will be deleted. This cannot be undone. Other accounts are kept.`,
                )
              : t(
                  "Alle workouts, maaltijden, doelen, voorkeuren en persoonlijke informatie van dit profiel worden gewist. Alleen de profielnaam en taal blijven bewaard. Dit kan niet ongedaan worden gemaakt.",
                  "All workouts, meals, goals, preferences, and personal information for this profile will be cleared. Only its name and language are kept. This cannot be undone.",
                )
          }
          confirm={
            confirmation === "delete"
              ? t("Account verwijderen", "Delete account")
              : t("Gegevens wissen", "Clear data")
          }
          onClose={() => setConfirmation(null)}
          onConfirm={() =>
            confirmation === "delete"
              ? deleteAccount(activeAccountId)
              : resetAccount()
          }
        />
      )}
    </Screen>
  );
}
