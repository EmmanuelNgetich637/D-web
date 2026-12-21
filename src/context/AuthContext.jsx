
import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("dmoney_demo_user"));
    } catch {
      return null;
    }
  });

  const login = (phone, name = "Utilisateur") => {
    const demoUser = {
      name,
      phone,
      accountNumber: "•••• •••• 4821",
    };

    setUser(demoUser);

    localStorage.setItem(
      "dmoney_demo_user",
      JSON.stringify(demoUser)
    );
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("dmoney_demo_user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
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
