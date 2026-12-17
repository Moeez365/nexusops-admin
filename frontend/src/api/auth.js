import api from "./axios.js";

export const login = async ({ email, password, superAdmin }) => {
  const response = await api.post("/auth/login", { email, password, superAdmin });
  return response.data;
};

export const getSession = async (signal) => {
  const response = await api.get("/auth/me", { signal });
  return response.data.data.user;
};

export const logout = async () => {
  await api.post("/auth/logout");
};
