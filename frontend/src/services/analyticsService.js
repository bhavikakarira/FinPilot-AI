
import api from "./api";

// Fetch overall financial summary
export const getFinancialSummary = async () => {
  const response = await api.get("/analytics/summary");
  return response.data;
};

// Fetch monthly income and expense analytics
export const getMonthlyAnalytics = async () => {
  const response = await api.get("/analytics/monthly");
  return response.data;
};

// Fetch expense breakdown by category
export const getExpenseCategoryAnalytics = async () => {
  const response = await api.get("/analytics/expenses/by-category");
  return response.data;
};
