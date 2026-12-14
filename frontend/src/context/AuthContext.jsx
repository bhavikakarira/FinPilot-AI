
import { useState } from "react";
import { AuthContext } from "./AuthContext";
import {
  loginUser,
  registerUser,
  logoutUser,
} from "../services/authService";

// Decode the email claim from the JWT payload.
// This does not verify the token's signature.
function getEmailFromToken(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const decoded = JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split("")
          .map((char) =>
            "%" + char.charCodeAt(0).toString(16).padStart(2, "0")
          )
          .join("")
      )
    );

    return decoded.email || null;
  } catch {
    return null;
  }
}


export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("access_token")
  );

  const [email, setEmail] = useState(() =>
    getEmailFromToken(sessionStorage.getItem("access_token") || "")
  );

  const login = async (credentials) => {
    const data = await loginUser(credentials);

    setToken(data.access_token);
    setEmail(getEmailFromToken(data.access_token));

    return data;
  };

  const register = async (userData) => {
    return await registerUser(userData);
  };

  const logout = () => {
    logoutUser();
    setToken(null);
    setEmail(null);
  };

  const value = {
    token,
    email,
    isAuthenticated: Boolean(token),
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
