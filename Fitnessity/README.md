# Fitnessity mobile

React Native / Expo SDK 58 version of the original Fitnessity app in the parent folder (`../index.html`, `../style.css`, and `../script.js`). The native screens reuse the original dark green palette, lime accents, Dutch copy, icons, exercise catalog, and workout templates.

## Try it on your phone

```sh
npm install
npx expo start
```

Keep the phone and computer on the same Wi-Fi network. Open the QR code with Expo Go on Android, or scan it with the Camera app on iPhone and open it in Expo Go. Use an Expo Go version compatible with SDK 58. The app's storage and SVG packages are included in Expo Go.

On a physical iPhone, Expo CLI and Expo Go must be signed in to the same Expo account. Run `npx expo login` on the computer if needed, then sign in to that account in Expo Go. See [Expo's device instructions](https://docs.expo.dev/get-started/start-developing/).

For a browser preview, press `w` in the Expo terminal or run `npm run web`. This is useful for checking responsive layouts; native keyboard, gestures, and safe areas still need a real-device check.

## Included

- Fixed, non-scrolling home with direct shortcuts, weekly totals, and FIT PULSE recommendations in a dialog. Small screens use a compact layout; weekly totals remain available under Progress.
- All 42 original exercises, visual muscle categories, combined equipment/movement/preference filters, bilingual search, favorites, alternatives, and custom exercises. Results are paginated six at a time.
- All 12 original workout templates, visual training categories, equipment and estimated-duration filters, custom workouts, and saved exercise choices. Equipment filtering means the plan includes that equipment; duration is an estimate from the selected exercises, repetitions, sets, and rest.
- Workout sessions with reps/seconds, kg/lbs, set logging, rest timers, resume, and completion history. Swapping or avoiding exercises preserves completed sets.
- Progress chart, personal weight records, and a configurable workout/minute/set goal since a chosen date. Three totals sit side by side and expand to show individual training details.
- Manual calorie/protein/carbohydrate/fat tracking, six meal occasions, and an explicit meal time. Older meals keep their original values; previously unrecorded carbs and fat count as zero.
- Multiple local accounts with separate profile information, preferences, goals, meals, workouts, active sessions, and Dutch/English language settings. Create, switch, clear, or delete a profile under Profile. Deletion requires confirmation and only affects the selected profile.
- Local device storage only: these accounts do not use passwords, authenticate users, or sync across devices. Browser and phone data are separate; existing data from the original HTML app is not automatically imported. The previous native app's single profile is migrated automatically to the first local account. The original saved copy is removed only after the migrated collection has been saved successfully.

## Project structure

`src/app/` contains Expo Router screens. Shared native UI is in `src/components/fitnessity/`, larger screens in `src/features/`, the original catalog in `src/data/`, and storage/workout logic in `src/state/`.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npx expo export --platform all
```

The tests cover workout planning, recommendations, unit conversion, input validation, session serialization, exercise swaps, completion, combined library filters, goal calculations, nutrition validation, and account migration/isolation/deletion. Export checks JavaScript and Hermes bundles for Android, iOS, and web; it does not replace running the app on a physical device.
