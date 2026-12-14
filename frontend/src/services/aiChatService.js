
import api from "./api";

export const sendAIMessage = async (question, history = []) => {
  const response = await api.post("/ai/chat", {
    question: question.trim(),
    history,
  });

  return response.data;
};
