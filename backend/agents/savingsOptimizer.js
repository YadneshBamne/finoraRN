const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');

class SavingsOptimizerAgent {
  constructor() {
    this.model = new ChatOpenAI({
      modelName: 'gpt-4',
      temperature: 0.7,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }

  async generateSavingsRecommendations(transactions, accounts, userGoals = null) {
    const savingsAnalysis = this.analyzeSavingsPotential(transactions, accounts);
    
    const systemPrompt = `You are a personal savings coach AI. Create a personalized savings plan with:
    1. Realistic monthly savings goals
    2. Specific categories to reduce spending
    3. Strategies for irregular income earners
    4. Emergency fund recommendations
    Be motivating, realistic, and specific.`;

    const userMessage = `Create a savings plan based on:

CURRENT FINANCIAL SITUATION:
${savingsAnalysis.summary}

SAVINGS POTENTIAL:
${savingsAnalysis.potential}

${userGoals ? `USER GOALS: ${userGoals}` : ''}

Provide actionable savings recommendations.`;

    try {
      const response = await this.model.invoke([
        new SystemMessage(systemPrompt),
        new HumanMessage(userMessage),
      ]);

      return {
        recommendations: response.content,
        potentialMonthlySavings: savingsAnalysis.potentialSavings,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Savings optimization error:', error);
      throw error;
    }
  }

  analyzeSavingsPotential(transactions, accounts) {
    const monthlyIncome = this.calculateMonthlyIncome(transactions);
    const monthlyExpenses = this.calculateMonthlyExpenses(transactions);
    const discretionarySpending = this.findDiscretionarySpending(transactions);

    const currentBalance = accounts.reduce((sum, acc) => 
      sum + (acc.balances.current || 0), 0);

    const potentialSavings = discretionarySpending * 0.3; // Could save 30% of discretionary

    return {
      summary: `
Monthly Income (avg): $${monthlyIncome.toFixed(2)}
Monthly Expenses: $${monthlyExpenses.toFixed(2)}
Current Total Balance: $${currentBalance.toFixed(2)}
Discretionary Spending: $${discretionarySpending.toFixed(2)}
      `.trim(),
      potential: `
You could potentially save $${potentialSavings.toFixed(2)}/month by optimizing discretionary spending.
      `.trim(),
      potentialSavings: potentialSavings,
    };
  }

  calculateMonthlyIncome(transactions) {
    const incomeTransactions = transactions.filter(tx => tx.amount < 0);
    const totalIncome = incomeTransactions.reduce((sum, tx) => 
      sum + Math.abs(tx.amount), 0);
    
    return totalIncome;
  }

  calculateMonthlyExpenses(transactions) {
    const expenseTransactions = transactions.filter(tx => tx.amount > 0);
    const totalExpenses = expenseTransactions.reduce((sum, tx) => 
      sum + Math.abs(tx.amount), 0);
    
    return totalExpenses;
  }

  findDiscretionarySpending(transactions) {
    const discretionaryCategories = [
      'Food and Drink',
      'Restaurants',
      'Entertainment',
      'Shopping',
      'Recreation',
      'Travel',
    ];

    const discretionary = transactions.filter(tx => {
      const category = tx.category?.[0] || '';
      return tx.amount > 0 && discretionaryCategories.some(cat => 
        category.toLowerCase().includes(cat.toLowerCase())
      );
    });

    return discretionary.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  }
}

module.exports = new SavingsOptimizerAgent();
