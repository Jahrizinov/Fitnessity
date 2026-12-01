import { useState } from "react";
import { Text } from "react-native";
import { exerciseTip, movementOf, movements } from "@/data/catalog";
import type { Exercise } from "@/data/types";
import { useFitnessity } from "@/state/fitnessity";
import { useLanguage } from "@/state/language";
import { alternatives } from "@/state/workout";
import { Button, Dialog, Panel, Select, s } from "./ui";

export function Alternatives({
  exercise,
  onClose,
  onChoose,
}: {
  exercise: Exercise;
  onClose: () => void;
  onChoose?: (ex: Exercise) => void;
}) {
  const { state } = useFitnessity();
  const { t, label } = useLanguage();
  const [equipment, setEquipment] = useState("");
  const options = alternatives(state, exercise);
  return (
    <Dialog
      title={`${t("Alternatief voor", "Alternative to")} ${exercise.name}`}
      onClose={onClose}
    >
      <Text style={s.eyebrow}>
        {t("JOUW TRAINING. JOUW KEUZE.", "YOUR TRAINING. YOUR CHOICE.")}
      </Text>
      <Text style={s.muted}>
        {t(
          "Kies een vergelijkbare beweging die bij je past.",
          "Choose a similar movement that suits you.",
        )}
      </Text>
      <Select
        label={t("Filter op materiaal", "Filter by equipment")}
        value={equipment}
        onChange={setEquipment}
        options={[
          { value: "", label: t("Alle materialen", "All equipment") },
          ...[...new Set(options.map((ex) => ex.equipment))].map((value) => ({
            value,
            label: label(value),
          })),
        ]}
      />
      {options
        .filter((ex) => !equipment || ex.equipment === equipment)
        .map((ex) => (
          <Panel key={ex.id} style={{ backgroundColor: "#121914" }}>
            <Text style={s.eyebrow}>
              {movementOf(ex) === movementOf(exercise)
                ? t("VERGELIJKBARE BEWEGING", "SIMILAR MOVEMENT")
                : t("ZELFDE SPIERGROEP", "SAME MUSCLE GROUP")}
            </Text>
            <Text style={s.h3}>{ex.name}</Text>
            <Text style={s.muted}>
              {label(ex.equipment)} ·{" "}
              {label(movements[movementOf(ex)]?.label || "")}
            </Text>
            <Text style={s.small}>{label(exerciseTip(ex))}</Text>
            {onChoose && (
              <Button
                onPress={() => {
                  onChoose(ex);
                  onClose();
                }}
              >
                {t("Kies deze oefening", "Choose this exercise")}
              </Button>
            )}
          </Panel>
        ))}
      {!options.filter((ex) => !equipment || ex.equipment === equipment)
        .length && (
        <Text style={s.muted}>
          {t(
            "Geen passende alternatieven. Probeer een ander materiaal of pas je voorkeuren aan.",
            "No matching alternatives. Try different equipment or update your preferences.",
          )}
        </Text>
      )}
      <Text style={s.small}>
        {t(
          "Kies een uitvoering en gewicht die bij je passen. Aantallen en rust worden aangepast aan je nieuwe oefening.",
          "Choose a variation and weight that suit you. Repetitions and rest adapt to your new exercise.",
        )}
      </Text>
    </Dialog>
  );
}
