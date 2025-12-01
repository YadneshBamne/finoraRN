import axios from 'axios';
import { CONFIG } from '../config';

const api = axios.create({
  baseURL: CONFIG.API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Plaid API calls
export const plaidAPI = {
  createLinkToken: async (userId: string) => {
    const response = await api.post('/plaid/create_link_token', { userId });
    return response.data;
  },

  exchangePublicToken: async (publicToken: string, userId: string) => {
    const response = await api.post('/plaid/exchange_public_token', {
      publicToken,
      userId,
    });
    return response.data;
  },

  getAccounts: async (userId: string) => {
    const response = await api.get(`/plaid/accounts/${userId}`);
    return response.data;
  },

  getTransactions: async (userId: string, days: number = 30) => {
    const response = await api.get(`/plaid/transactions/${userId}?days=${days}`);
    return response.data;
  },

  getStatus: async (userId: string) => {
    const response = await api.get(`/plaid/status/${userId}`);
    return response.data;
  },
};

// Agent API calls
export const agentAPI = {
  runFullAnalysis: async (userId: string, userGoals?: string) => {
    const response = await api.post(`/agents/analyze/${userId}`, { userGoals });
    return response.data;
  },

  getSpendingAnalysis: async (userId: string) => {
    const response = await api.get(`/agents/spending/${userId}`);
    return response.data;
  },

  getRiskAnalysis: async (userId: string) => {
    const response = await api.get(`/agents/risks/${userId}`);
    return response.data;
  },

  getSavingsRecommendations: async (userId: string, userGoals?: string) => {
    const response = await api.post(`/agents/savings/${userId}`, { userGoals });
    return response.data;
  },

  getAnomalies: async (userId: string) => {
    const response = await api.get(`/agents/anomalies/${userId}`);
    return response.data;
  },
};

export default api;
