import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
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

WebBrowser.maybeCompleteAuthSession();

type User = {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
};

type AuthCtx = {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId,
    iosClientId: webClientId,
    androidClientId: webClientId,
  });

  const finishGoogle = useCallback(async (idToken?: string, accessToken?: string) => {
    if (!idToken && !accessToken) return;

    let email = "user@gmail.com";
    let googleId = "google-unknown";
    let name: string | null = null;
    let image: string | null = null;

    if (accessToken) {
      const infoRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (infoRes.ok) {
        const info = (await infoRes.json()) as {
          sub: string;
          email: string;
          name?: string;
          picture?: string;
        };
        email = info.email;
        googleId = info.sub;
        name = info.name ?? null;
        image = info.picture ?? null;
      }
    }

    const data = await apiPost<{
      token: string;
      user: User;
    }>("/api/auth/mobile/google", {
      idToken,
      email,
      googleId,
      name,
      image,
    });

    await setToken(data.token);
    setUser(data.user);
  }, []);

  useEffect(() => {
    if (response?.type === "success") {
      const idToken = response.authentication?.idToken ?? undefined;
      const accessToken = response.authentication?.accessToken ?? undefined;
      finishGoogle(idToken, accessToken).catch(console.error);
    }
  }, [response, finishGoogle]);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (token) {
          const me = await apiGet<{ user: User }>("/api/auth/mobile/me").catch(
            () => null,
          );
          if (me?.user) setUser(me.user);
          else await setToken(null);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!request) throw new Error("Google auth not ready");
    await promptAsync();
  }, [request, promptAsync]);

  const signOut = useCallback(async () => {
    await setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signInWithGoogle, signOut }),
    [user, loading, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}
