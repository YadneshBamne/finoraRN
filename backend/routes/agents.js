const express = require('express');
const router = express.Router();
const agentOrchestrator = require('../services/agentOrchestrator');
const plaidService = require('../services/plaidService');
const db = require('../utils/db');

// Helper function to get user's financial data
async function getUserFinancialData(userId) {
  const accessToken = await db.getAccessToken(userId);
  
  if (!accessToken) {
    throw new Error('No linked bank account found');
  }

  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  const [accounts, transactions] = await Promise.all([
    plaidService.getBalances(accessToken),
    plaidService.getTransactions(accessToken, startDate, endDate),
  ]);

  return { accounts, transactions };
}

// Run full financial analysis
router.post('/analyze/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { userGoals } = req.body;

    const { accounts, transactions } = await getUserFinancialData(userId);

    const result = await agentOrchestrator.runFullAnalysis(
      transactions,
      accounts,
      userGoals
    );

    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get spending analysis only
router.get('/spending/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const { accounts, transactions } = await getUserFinancialData(userId);

    const result = await agentOrchestrator.runSpendingAnalysis(
      transactions,
      accounts
    );

    res.json(result);
  } catch (error) {
    console.error('Spending analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get risk detection analysis
router.get('/risks/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const { accounts, transactions } = await getUserFinancialData(userId);

    const result = await agentOrchestrator.runRiskDetection(
      transactions,
      accounts
    );

    res.json(result);
  } catch (error) {
    console.error('Risk detection error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Get savings recommendations
router.post('/savings/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { userGoals } = req.body;

    const { accounts, transactions } = await getUserFinancialData(userId);

    const result = await agentOrchestrator.runSavingsOptimization(
      transactions,
      accounts,
      userGoals
    );

    res.json(result);
  } catch (error) {
    console.error('Savings optimization error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Detect spending anomalies
router.get('/anomalies/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const { transactions } = await getUserFinancialData(userId);

    const result = await agentOrchestrator.detectAnomalies(transactions);

    res.json(result);
  } catch (error) {
    console.error('Anomaly detection error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;
