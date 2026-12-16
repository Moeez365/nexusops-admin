import api from "./axios";

export const login = async ({ email, password, superAdmin }) => {
  const response = await api.post("/auth/login", { email, password, superAdmin });
  return response.data;
};
