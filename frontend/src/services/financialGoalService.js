
import api from "./api";

// Retrieve all financial goals
export const getFinancialGoals = async () => {
  const response = await api.get("/financial-goals/");
  return response.data;
};

// Create a financial goal
export const createFinancialGoal = async (goalData) => {
  const response = await api.post("/financial-goals/", {
    goal_name: goalData.goal_name,
    target_amount: goalData.target_amount,
    current_amount: goalData.current_amount ?? 0,
    target_date: goalData.target_date || null,
  });

  return response.data;
};

// Add a contribution to a financial goal
export const contributeToGoal = async (goalId, amount) => {
  const response = await api.post(
    `/financial-goals/${goalId}/contribute`,
    { amount }
  );

  return response.data;
};
