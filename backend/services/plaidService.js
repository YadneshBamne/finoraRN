const plaidClient = require('../config/plaid');

class PlaidService {
  async createLinkToken(userId) {
    try {
      const request = {
        user: { client_user_id: userId },
        client_name: 'Financial Coach AI',
        products: ['transactions', 'auth'],
        country_codes: ['US'],
        language: 'en',
        webhook: '',
        redirect_uri: '',
      };

      const response = await plaidClient.linkTokenCreate(request);
      return response.data.link_token;
    } catch (error) {
      console.error('Create link token error:', error.response?.data || error);
      throw error;
    }
  }

  async exchangePublicToken(publicToken) {
    try {
      const response = await plaidClient.itemPublicTokenExchange({
        public_token: publicToken,
      });
      return response.data.access_token;
    } catch (error) {
      console.error('Exchange token error:', error.response?.data || error);
      throw error;
    }
  }

  async getAccounts(accessToken) {
    try {
      const response = await plaidClient.accountsGet({
        access_token: accessToken,
      });
      return response.data.accounts;
    } catch (error) {
      console.error('Get accounts error:', error.response?.data || error);
      throw error;
    }
  }

  async getBalances(accessToken) {
    try {
      const response = await plaidClient.accountsBalanceGet({
        access_token: accessToken,
      });
      return response.data.accounts;
    } catch (error) {
      console.error('Get balances error:', error.response?.data || error);
      throw error;
    }
  }

  async getTransactions(accessToken, startDate, endDate) {
    try {
      const request = {
        access_token: accessToken,
        start_date: startDate,
        end_date: endDate,
        options: {
          count: 500,
          offset: 0,
        },
      };

      const response = await plaidClient.transactionsGet(request);
      let transactions = response.data.transactions;

      // Handle pagination if needed
      const totalTransactions = response.data.total_transactions;
      while (transactions.length < totalTransactions) {
        const paginatedRequest = {
          access_token: accessToken,
          start_date: startDate,
          end_date: endDate,
          options: {
            count: 500,
            offset: transactions.length,
          },
        };
        const paginatedResponse = await plaidClient.transactionsGet(paginatedRequest);
        transactions = transactions.concat(paginatedResponse.data.transactions);
      }

      return transactions;
    } catch (error) {
      console.error('Get transactions error:', error.response?.data || error);
      throw error;
    }
  }

  async getAccountBalance(accessToken, accountId) {
    const accounts = await this.getBalances(accessToken);
    return accounts.find(acc => acc.account_id === accountId);
  }
}

module.exports = new PlaidService();
