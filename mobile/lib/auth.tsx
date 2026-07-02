import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { apiGet, apiPost, getToken, setToken } from "@/lib/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  markDailyAchievementShown,
  shouldShowDailyAchievement,
  type DailyAchievement,
} from "@/lib/daily-achievement";
import { alertSuccess } from "@/lib/feedback";

const GUEST_KEY = "cbl_guest_mode";

export type User = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  gender?: string | null;
  age?: number | null;
  favoriteFriends?: string[];
  loginStreak?: number;
  lastLoginDay?: string | null;
  totalLoginDays?: number;
  loginDays?: string[];
};

type AuthCtx = {
  user: User | null;
  loading: boolean;
  guestMode: boolean;
  continueAsGuest: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    name?: string,
  ) => Promise<void>;
  refreshUser: () => Promise<void>;
  setUserLocal: (user: User) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

async function persistSession(data: { token: string; user: User }) {
  await setToken(data.token);
  return data.user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const me = await apiGet<{
      user: User;
      newDailyAchievement?: boolean;
      dailyAchievement?: DailyAchievement | null;
    }>("/api/auth/mobile/me");
    setUser(me.user);
    if (
      me.newDailyAchievement &&
      me.dailyAchievement &&
      (await shouldShowDailyAchievement())
    ) {
      await markDailyAchievementShown();
      alertSuccess(
        `${me.dailyAchievement.emoji} ${me.dailyAchievement.title}`,
        me.dailyAchievement.description,
      );
    }
  }, []);

  const setUserLocal = useCallback((u: User) => setUser(u), []);

  useEffect(() => {
    (async () => {
      try {
        const guest = await AsyncStorage.getItem(GUEST_KEY);
        if (guest === "1") setGuestMode(true);
        const token = await getToken();
        if (token) {
          const me = await apiGet<{
            user: User;
            newDailyAchievement?: boolean;
            dailyAchievement?: DailyAchievement | null;
          }>("/api/auth/mobile/me").catch(() => null);
          if (me?.user) {
            setUser(me.user);
            setGuestMode(false);
            if (
              me.newDailyAchievement &&
              me.dailyAchievement &&
              (await shouldShowDailyAchievement())
            ) {
              await markDailyAchievementShown();
              alertSuccess(
                `${me.dailyAchievement.emoji} ${me.dailyAchievement.title}`,
                me.dailyAchievement.description,
              );
            }
          } else await setToken(null);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const continueAsGuest = useCallback(async () => {
    await AsyncStorage.setItem(GUEST_KEY, "1");
    setGuestMode(true);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const data = await apiPost<{ token: string; user: User }>(
      "/api/auth/mobile/login",
      { email, password },
    );
    setUser(await persistSession(data));
    await AsyncStorage.removeItem(GUEST_KEY);
    setGuestMode(false);
    refreshUser().catch(() => {});
  }, [refreshUser]);

  const registerWithEmail = useCallback(
    async (email: string, password: string, name?: string) => {
      const data = await apiPost<{ token: string; user: User }>(
        "/api/auth/mobile/register",
        { email, password, name },
      );
      setUser(await persistSession(data));
      await AsyncStorage.removeItem(GUEST_KEY);
      setGuestMode(false);
      refreshUser().catch(() => {});
    },
    [refreshUser],
  );

  const signOut = useCallback(async () => {
    await setToken(null);
    await AsyncStorage.removeItem(GUEST_KEY);
    setUser(null);
    setGuestMode(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      guestMode,
      continueAsGuest,
      signInWithEmail,
      registerWithEmail,
      refreshUser,
      setUserLocal,
      signOut,
    }),
    [
      user,
      loading,
      guestMode,
      continueAsGuest,
      signInWithEmail,
      registerWithEmail,
      refreshUser,
      setUserLocal,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}
