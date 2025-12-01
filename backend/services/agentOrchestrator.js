const spendingAnalyzer = require('../agents/spendingAnalyzer');
const riskDetector = require('../agents/riskDetector');
const savingsOptimizer = require('../agents/savingsOptimizer');

class AgentOrchestrator {
  async runFullAnalysis(transactions, accounts, userGoals = null) {
    try {
      console.log('Running full financial analysis...');

      // Run all agents in parallel for faster results
      const [spendingAnalysis, riskAnalysis, savingsRecommendations] = await Promise.all([
        spendingAnalyzer.analyzeSpending(transactions, accounts),
        riskDetector.detectRisks(transactions, accounts),
        savingsOptimizer.generateSavingsRecommendations(transactions, accounts, userGoals),
      ]);

      return {
        success: true,
        analysis: {
          spending: spendingAnalysis,
          risks: riskAnalysis,
          savings: savingsRecommendations,
          generatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Agent orchestration error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async runSpendingAnalysis(transactions, accounts) {
    try {
      const analysis = await spendingAnalyzer.analyzeSpending(transactions, accounts);
      return { success: true, analysis };
    } catch (error) {
      console.error('Spending analysis error:', error);
      return { success: false, error: error.message };
    }
  }

  async runRiskDetection(transactions, accounts) {
    try {
      const risks = await riskDetector.detectRisks(transactions, accounts);
      return { success: true, risks };
    } catch (error) {
      console.error('Risk detection error:', error);
      return { success: false, error: error.message };
    }
  }

  async runSavingsOptimization(transactions, accounts, userGoals) {
    try {
      const recommendations = await savingsOptimizer.generateSavingsRecommendations(
        transactions,
        accounts,
        userGoals
      );
      return { success: true, recommendations };
    } catch (error) {
      console.error('Savings optimization error:', error);
      return { success: false, error: error.message };
    }
  }

  async detectAnomalies(transactions) {
    try {
      const anomalies = await spendingAnalyzer.detectAnomalies(transactions);
      return { success: true, anomalies };
    } catch (error) {
      console.error('Anomaly detection error:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new AgentOrchestrator();
