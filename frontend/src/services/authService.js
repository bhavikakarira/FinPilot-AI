
import api from "./api";

// Register a new user
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", {
    email: userData.email,
    password: userData.password,
  });

  return response.data;
};

// Login an existing user
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", {
    email: credentials.email,
    password: credentials.password,
  });

  const { access_token } = response.data;

  sessionStorage.setItem("access_token", access_token);

  return response.data;
};

// Logout the current user
export const logoutUser = () => {
  sessionStorage.removeItem("access_token");
};
