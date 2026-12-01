import { englishLabels } from '../data/translations';
import { useFitnessity } from './fitnessity';

// Stored values stay stable when the interface language changes.
export function useLanguage() {
  const { state } = useFitnessity();
  const language = state.profile.language === 'en' ? 'en' : 'nl';
  return {
    language,
    locale: language === 'en' ? 'en-GB' : 'nl-NL',
    t: (nl: string, en: string) => (language === 'en' ? en : nl),
    label: (value: string) =>
      language === 'en' ? englishLabels[value] || value : value,
  };
}
