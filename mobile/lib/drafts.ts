import AsyncStorage from "@react-native-async-storage/async-storage";

const EXPENSE_DRAFT = "cbl_draft_expense";
const COMMUNITY_DRAFT = "cbl_draft_community";

export type ExpenseDraft = {
  title: string;
  amount: string;
  /** @deprecated legacy comma-separated string */
  companions?: string;
  people?: string[];
};

export async function saveExpenseDraft(draft: ExpenseDraft) {
  await AsyncStorage.setItem(EXPENSE_DRAFT, JSON.stringify(draft));
}

export async function loadExpenseDraft(): Promise<ExpenseDraft | null> {
  const raw = await AsyncStorage.getItem(EXPENSE_DRAFT);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ExpenseDraft;
  } catch {
    return null;
  }
}

export async function clearExpenseDraft() {
  await AsyncStorage.removeItem(EXPENSE_DRAFT);
}

export async function saveCommunityDraft(
  tag: string,
  content: string,
  location?: string,
) {
  await AsyncStorage.setItem(
    COMMUNITY_DRAFT,
    JSON.stringify({ tag, content, location: location ?? "" }),
  );
}

export async function loadCommunityDraft(): Promise<{
  tag: string;
  content: string;
  location?: string;
} | null> {
  const raw = await AsyncStorage.getItem(COMMUNITY_DRAFT);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function clearCommunityDraft() {
  await AsyncStorage.removeItem(COMMUNITY_DRAFT);
}
