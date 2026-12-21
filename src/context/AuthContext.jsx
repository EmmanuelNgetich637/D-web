import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { apiRequest } from "../lib/api";

const AuthContext = createContext(null);
const TOKEN_KEY = "dmoney_auth_token";

function getStoredToken() {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem(TOKEN_KEY)
  );
}

function formatUser(user) {
  const firstName = user.firstName || "";
  const lastName = user.lastName || "";

  return {
    id: user.id,
    firstName,
    lastName,
    name: `${firstName} ${lastName}`.trim() || "Utilisateur",
    phone: user.phone,
    accountNumber: "•••• •••• 4821",
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const storedToken = getStoredToken();

      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await apiRequest("/api/auth/me", {
          token: storedToken,
        });

        if (!active) return;

        setToken(storedToken);
        setUser(formatUser(response.user));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(TOKEN_KEY);

        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const establishSession = (response, remember = false) => {
    if (!response?.token || !response?.user) {
      throw new Error("Impossible d'établir la session utilisateur.");
    }

    const storage = remember ? localStorage : sessionStorage;
    const otherStorage = remember ? sessionStorage : localStorage;

    storage.setItem(TOKEN_KEY, response.token);
    otherStorage.removeItem(TOKEN_KEY);

    setToken(response.token);
    setUser(formatUser(response.user));
  };

  const login = async (phone, pin, remember = false) => {
    const response = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ phone, pin }),
    });

    if (response.requiresVerification) {
      return response;
    }

    establishSession(response, remember);

    return response;
  };

  const verifyTestOTP = async (
    challengeToken,
    phone,
    pin,
    otp,
    remember = false
  ) => {
    const response = await apiRequest("/api/auth/test/verify-otp", {
      method: "POST",
      body: JSON.stringify({
        challengeToken,
        phone,
        pin,
        otp,
      }),
    });

    establishSession(response, remember);

    return response.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);

    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        verifyTestOTP,
        logout,
        establishSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth doit être utilisé à l'intérieur de AuthProvider"
    );
  }

  return context;
}
