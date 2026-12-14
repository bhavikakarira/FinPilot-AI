
import api from "./api";

// Fetch all budgets for the authenticated user
export const getBudgets = async () => {
  const response = await api.get("/budgets/");
  return response.data;
};

// Create a new budget
export const createBudget = async (budgetData) => {
  const response = await api.post("/budgets/", {
    category: budgetData.category,
    monthly_limit: budgetData.monthly_limit,
    month: budgetData.month,
  });

  return response.data;
};

export const getBudgetStatus = async (month) => {
  const response = await api.get("/budgets/status", {
    params: { month },
  });
  return response.data;
};

export const getBudgetAlerts = async (month) => {
  const response = await api.get("/budgets/alerts", {
    params: { month },
  });
  return response.data;
};
