const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');

class SpendingAnalyzerAgent {
  constructor() {
    this.model = new ChatOpenAI({
      modelName: 'gpt-4',
      temperature: 0.7,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }

  async analyzeSpending(transactions, accounts) {
    const systemPrompt = `You are a financial advisor AI analyzing spending patterns. 
    Provide personalized insights about:
    1. Spending trends and categories
    2. Unusual or high-risk spending patterns
    3. Areas where user can save money
    4. Specific actionable recommendations
    
    Be concise, actionable, and empathetic. Focus on irregular income patterns if detected.`;

    const transactionSummary = this.summarizeTransactions(transactions);
    const accountSummary = this.summarizeAccounts(accounts);

    const userMessage = `Analyze these financial details:

ACCOUNTS:
${accountSummary}

RECENT TRANSACTIONS (Last 30 days):
${transactionSummary}

Provide insights and recommendations.`;

    try {
      const response = await this.model.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userMessage),
      ]);

      return {
        analysis: response.content,
        timestamp: new Date().toISOString(),
        transactionCount: transactions.length,
      };
    } catch (error) {
      console.error('Spending analysis error:', error);
      throw error;
    }
  }

  summarizeTransactions(transactions) {
    if (!transactions || transactions.length === 0) {
      return 'No transactions available yet.';
    }

    // Group by category
    const categorySpending = {};
    let totalSpending = 0;

    transactions.forEach(tx => {
      const category = tx.category?.[0] || 'Other';
      const amount = Math.abs(tx.amount);
      
      if (tx.amount > 0) { // Positive amount = money out
        categorySpending[category] = (categorySpending[category] || 0) + amount;
        totalSpending += amount;
      }
    });

    let summary = `Total Spending: $${totalSpending.toFixed(2)}\n`;
    summary += `Transaction Count: ${transactions.length}\n\n`;
    summary += 'Spending by Category:\n';

    Object.entries(categorySpending)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([category, amount]) => {
        const percentage = ((amount / totalSpending) * 100).toFixed(1);
        summary += `- ${category}: $${amount.toFixed(2)} (${percentage}%)\n`;
      });

    return summary;
  }

  summarizeAccounts(accounts) {
    if (!accounts || accounts.length === 0) {
      return 'No accounts linked yet.';
    }

    let summary = '';
    accounts.forEach(acc => {
      summary += `${acc.name} (${acc.type}): $${acc.balances.current.toFixed(2)}\n`;
    });

    return summary;
  }

  async detectAnomalies(transactions) {
    // Simple anomaly detection - unusually large transactions
    const amounts = transactions.map(tx => Math.abs(tx.amount));
    const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const stdDev = Math.sqrt(
      amounts.reduce((sq, n) => sq + Math.pow(n - avgAmount, 2), 0) / amounts.length
    );

    const anomalies = transactions.filter(tx => {
      const amount = Math.abs(tx.amount);
      return amount > avgAmount + (2 * stdDev); // 2 standard deviations
    });

    return anomalies;
  }
}

module.exports = new SpendingAnalyzerAgent();
