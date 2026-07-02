import type { User } from "@prisma/client";
import { parseLoginDays } from "@/lib/achievements";

export function serializeUser(user: User) {
  const favorites = Array.isArray(user.favoriteFriends)
    ? (user.favoriteFriends as string[]).filter((x) => typeof x === "string")
    : [];

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    gender: user.gender,
    age: user.age,
    favoriteFriends: favorites,
    loginStreak: user.loginStreak ?? 0,
    lastLoginDay: user.lastLoginDay,
    totalLoginDays: user.totalLoginDays ?? 0,
    loginDays: parseLoginDays(user.loginDays).slice(0, 30),
  };
}
