import type { AppState } from "../data/types";
import { defaultState, uid } from "./workout";

export type LocalAccounts = {
  version: 2;
  activeId: string;
  accounts: { id: string; state: AppState }[];
};

function normalizeState(value: unknown): AppState {
  const saved = value as AppState;
  if (
    !saved ||
    typeof saved.profile?.name !== "string" ||
    !Array.isArray(saved.history) ||
    !Array.isArray(saved.meals)
  ) {
    throw new Error("Invalid account data");
  }
  return {
    ...defaultState(),
    ...saved,
    profile: { ...defaultState().profile, ...saved.profile },
  };
}

export function initialAccounts(state = defaultState()): LocalAccounts {
  const id = uid();
  return { version: 2, activeId: id, accounts: [{ id, state }] };
}

/** Accept the original single-person state without losing workouts or meals. */
export function restoreAccounts(value: unknown): LocalAccounts {
  const saved = value as LocalAccounts;
  if (saved?.version !== 2) return initialAccounts(normalizeState(value));
  if (!Array.isArray(saved.accounts) || !saved.accounts.length) {
    throw new Error("Invalid account collection");
  }
  const ids = new Set<string>();
  const accounts = saved.accounts.map((account) => {
    if (typeof account.id !== "string" || !account.id || ids.has(account.id)) {
      throw new Error("Invalid account ID");
    }
    ids.add(account.id);
    return { id: account.id, state: normalizeState(account.state) };
  });
  return {
    version: 2,
    accounts,
    activeId: ids.has(saved.activeId) ? saved.activeId : accounts[0].id,
  };
}

export function addAccount(data: LocalAccounts, name: string): LocalAccounts {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) return data;
  const id = uid();
  const state = defaultState();
  // Preserve the app language, while starting all personal data from zero.
  state.profile = {
    ...state.profile,
    name: trimmed,
    language:
      data.accounts.find((a) => a.id === data.activeId)?.state.profile
        .language || "nl",
  };
  return { ...data, activeId: id, accounts: [...data.accounts, { id, state }] };
}

export function selectAccount(data: LocalAccounts, id: string): LocalAccounts {
  return data.accounts.some((a) => a.id === id)
    ? { ...data, activeId: id }
    : data;
}

export function removeAccount(data: LocalAccounts, id: string): LocalAccounts {
  if (!data.accounts.some((a) => a.id === id)) return data;
  const accounts = data.accounts.filter((a) => a.id !== id);
  if (!accounts.length) return initialAccounts();
  return {
    ...data,
    accounts,
    activeId: data.activeId === id ? accounts[0].id : data.activeId,
  };
}

export function updateAccount(
  data: LocalAccounts,
  id: string,
  change: (state: AppState) => AppState,
): LocalAccounts {
  // An old screen's callback must never write into a newly selected account.
  if (data.activeId !== id) return data;
  return {
    ...data,
    accounts: data.accounts.map((a) =>
      a.id === id ? { ...a, state: change(a.state) } : a,
    ),
  };
}

export function clearAccount(data: LocalAccounts, id: string): LocalAccounts {
  return updateAccount(data, id, (previous) => ({
    ...defaultState(),
    profile: {
      ...defaultState().profile,
      name: previous.profile.name,
      language: previous.profile.language || "nl",
    },
  }));
}
