
import api from "./api";

// Fetch all transactions
export const getTransactions = async () => {
  const response = await api.get("/transactions/");
  return response.data;
};

// Create a transaction
export const createTransaction = async (transactionData) => {
  const response = await api.post("/transactions/", transactionData);
  return response.data;
};

// Update an existing transaction
export const updateTransaction = async (transactionId, transactionData) => {
  const response = await api.put(
    `/transactions/${transactionId}`,
    transactionData
  );

  return response.data;
};
// Delete a transaction
export const deleteTransaction = async (transactionId) => {
  const response = await api.delete(`/transactions/${transactionId}`);
  return response.data;
};