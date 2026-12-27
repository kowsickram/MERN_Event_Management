import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // undefined while the session is being checked, null when signed out
  const [user, setUser] = useState(undefined);
  // The open pop-up: { mode: "login" | "register" | "admin", next?: path to visit afterwards }
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    api("/auth/me").then(
      ({ user }) => setUser(user),
      () => setUser(null),
    );
  }, []);

  const value = useMemo(
    () => ({
      user,
      setUser,
      dialog,
      openAuth: (mode, next) => setDialog({ mode, next }),
      closeAuth: () => setDialog(null),
      signOut: async () => {
        await api("/auth/logout", { method: "POST" });
        setUser(null);
      },
    }),
    [user, dialog],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
