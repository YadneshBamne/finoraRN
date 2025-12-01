const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');

class RiskDetectorAgent {
  constructor() {
    this.model = new ChatOpenAI({
      modelName: 'gpt-4',
      temperature: 0.3,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }

  async detectRisks(transactions, accounts) {
    const risks = {
      overdraftRisk: this.checkOverdraftRisk(accounts),
      irregularIncome: this.detectIrregularIncome(transactions),
      highSpendingCategories: this.findHighSpendingCategories(transactions),
      timestamp: new Date().toISOString(),
    };

    // Get AI insights on risks
    const aiInsights = await this.getAIRiskAnalysis(risks, transactions, accounts);
    
    return {
      ...risks,
      aiInsights,
    };
  }

  checkOverdraftRisk(accounts) {
    const lowBalanceAccounts = accounts.filter(acc => {
      return acc.balances.current < 100 && acc.type === 'depository';
    });

    return {
      hasRisk: lowBalanceAccounts.length > 0,
      accounts: lowBalanceAccounts.map(acc => ({
        name: acc.name,
        balance: acc.balances.current,
      })),
    };
  }

  detectIrregularIncome(transactions) {
    // Find income transactions (negative amounts in Plaid)
    const incomeTransactions = transactions.filter(tx => tx.amount < 0);
    
    if (incomeTransactions.length < 2) {
      return { detected: false };
    }

    const amounts = incomeTransactions.map(tx => Math.abs(tx.amount));
    const avgIncome = amounts.reduce((a, b) => a + b, 0) / amounts.length;
    const variance = amounts.reduce((sum, amount) => 
      sum + Math.pow(amount - avgIncome, 2), 0) / amounts.length;
    const coefficientOfVariation = Math.sqrt(variance) / avgIncome;

    return {
      detected: coefficientOfVariation > 0.3,
      averageIncome: avgIncome,
      variability: coefficientOfVariation,
      message: coefficientOfVariation > 0.3 
        ? 'Irregular income pattern detected - consider building emergency fund'
        : 'Income appears stable',
    };
  }

  findHighSpendingCategories(transactions) {
    const categorySpending = {};
    let totalSpending = 0;

    transactions.forEach(tx => {
      if (tx.amount > 0) {
        const category = tx.category?.[0] || 'Other';
        const amount = Math.abs(tx.amount);
        categorySpending[category] = (categorySpending[category] || 0) + amount;
        totalSpending += amount;
      }
    });

    const highSpenders = Object.entries(categorySpending)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: (amount / totalSpending) * 100,
      }))
      .filter(item => item.percentage > 20)
      .sort((a, b) => b.amount - a.amount);

    return highSpenders;
  }

  async getAIRiskAnalysis(risks, transactions, accounts) {
    const systemPrompt = `You are a financial risk assessment AI. Analyze the detected risks and provide:
    1. Risk level (Low/Medium/High)
    2. Priority actions to mitigate risks
    3. Specific recommendations for irregular income situations
    Be concise and actionable.`;

    const userMessage = `Financial Risk Assessment:

OVERDRAFT RISK: ${risks.overdraftRisk.hasRisk ? 'YES' : 'NO'}
${risks.overdraftRisk.hasRisk ? `Low balance accounts: ${JSON.stringify(risks.overdraftRisk.accounts, null, 2)}` : ''}

IRREGULAR INCOME: ${risks.irregularIncome.detected ? 'YES' : 'NO'}
${risks.irregularIncome.detected ? `Income variability: ${(risks.irregularIncome.variability * 100).toFixed(1)}%` : ''}

HIGH SPENDING CATEGORIES:
${risks.highSpendingCategories.map(cat => `- ${cat.category}: $${cat.amount.toFixed(2)} (${cat.percentage.toFixed(1)}%)`).join('\n')}

Provide risk level and recommendations.`;

    try {
      const response = await this.model.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userMessage),
      ]);

      return response.content;
    } catch (error) {
      console.error('Risk AI analysis error:', error);
      return 'Risk analysis temporarily unavailable';
    }
  }
}

module.exports = new RiskDetectorAgent();
