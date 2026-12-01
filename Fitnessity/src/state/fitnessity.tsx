import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AppState } from "../data/types";
import {
  addAccount,
  clearAccount,
  initialAccounts,
  removeAccount,
  restoreAccounts,
  selectAccount,
  updateAccount,
} from "./accounts";

const STORAGE_KEY = "fitnessity_native_v2";
const LEGACY_KEY = "fitnessity_native_v1";
type Store = {
  state: AppState;
  ready: boolean;
  loadError: boolean;
  retryLoad: () => void;
  update: (change: (state: AppState) => AppState) => void;
  notice: (message: string) => void;
  message: string;
  accounts: { id: string; name: string }[];
  activeAccountId: string;
  accountRevision: number;
  createAccount: (name: string) => void;
  switchAccount: (id: string) => void;
  deleteAccount: (id: string) => void;
  resetAccount: () => void;
  preference: (
    id: string,
    type: "exercise" | "workout",
    value: "like" | "avoid",
  ) => void;
};
const FitnessityContext = createContext<Store | null>(null);

export function FitnessityProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initialAccounts);
  const [accountRevision, setAccountRevision] = useState(0);
  const revisionRef = useRef(0);
  const state = data.accounts.find((a) => a.id === data.activeId)!.state;
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [message, setMessage] = useState("");
  const writeQueue = useRef(Promise.resolve());
  const canPersist = useRef(false);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  function notice(text: string) {
    clearTimeout(messageTimer.current);
    setMessage(text);
    messageTimer.current = setTimeout(() => setMessage(""), 3200);
  }

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw || AsyncStorage.getItem(LEGACY_KEY))
      .then((raw) => {
        if (!active) return;
        if (raw) setData(restoreAccounts(JSON.parse(raw)));
        canPersist.current = true;
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
      clearTimeout(messageTimer.current);
    };
  }, [loadAttempt]);

  function retryLoad() {
    canPersist.current = false;
    setReady(false);
    setLoadError(false);
    setLoadAttempt((attempt) => attempt + 1);
  }

  useEffect(() => {
    if (!ready || !canPersist.current) return;
    // Serialize writes, including keystroke drafts, so older data cannot overwrite a newer set.
    writeQueue.current = writeQueue.current
      .then(async () => {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        // Only remove the old copy once its complete migration is safely stored.
        await AsyncStorage.removeItem(LEGACY_KEY);
      })
      .catch(() =>
        notice(
          data.accounts.find((account) => account.id === data.activeId)?.state
            .profile.language === "en"
            ? "Saving failed. Check the free space on your device."
            : "Opslaan is mislukt. Controleer de vrije ruimte op je apparaat.",
        ),
      );
  }, [data, ready]);

  function update(change: (state: AppState) => AppState) {
    const id = data.activeId;
    const revision = accountRevision;
    setData((previous) =>
      revisionRef.current === revision
        ? updateAccount(previous, id, change)
        : previous,
    );
  }

  function refreshAccount() {
    revisionRef.current += 1;
    setAccountRevision(revisionRef.current);
  }

  function createAccount(name: string) {
    if (!name.trim()) return;
    setMessage("");
    setData((previous) => addAccount(previous, name));
    refreshAccount();
  }
  function switchAccount(id: string) {
    if (!data.accounts.some((a) => a.id === id) || id === data.activeId) return;
    setMessage("");
    setData((previous) => selectAccount(previous, id));
    refreshAccount();
  }
  function deleteAccount(id: string) {
    setMessage("");
    setData((previous) => removeAccount(previous, id));
    refreshAccount();
  }
  function resetAccount() {
    const id = data.activeId;
    setMessage("");
    setData((previous) => clearAccount(previous, id));
    refreshAccount();
  }

  function preference(
    id: string,
    type: "exercise" | "workout",
    value: "like" | "avoid",
  ) {
    update((previous) => {
      if (type === "workout") {
        const preferences = { ...previous.workoutPreferences };
        if (preferences[id] === value) delete preferences[id];
        else preferences[id] = value;
        return { ...previous, workoutPreferences: preferences };
      }
      const active = (
        value === "like" ? previous.favorites : previous.avoidedExercises
      ).includes(id);
      return {
        ...previous,
        favorites: [
          ...previous.favorites.filter((v) => v !== id),
          ...(!active && value === "like" ? [id] : []),
        ],
        avoidedExercises: [
          ...previous.avoidedExercises.filter((v) => v !== id),
          ...(!active && value === "avoid" ? [id] : []),
        ],
      };
    });
  }

  return (
    <FitnessityContext.Provider
      value={{
        state,
        ready,
        loadError,
        retryLoad,
        update,
        notice,
        message,
        preference,
        activeAccountId: data.activeId,
        accountRevision,
        accounts: data.accounts.map((a) => ({
          id: a.id,
          name: a.state.profile.name,
        })),
        createAccount,
        switchAccount,
        deleteAccount,
        resetAccount,
      }}
    >
      {children}
    </FitnessityContext.Provider>
  );
}

export function useFitnessity() {
  const store = useContext(FitnessityContext);
  if (!store) throw new Error("FitnessityProvider is missing");
  return store;
}
