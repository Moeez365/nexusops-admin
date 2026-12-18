import api from "./axios";

export const getAnalyticsData = async (params, { signal } = {}) => {
  const response = await api.get("/analytics", { params, signal });
  return response.data;
};

export const getAnalyticsDetails = async (params) => {
  const response = await api.get("/analytics/details", { params });
  return response.data;
};
