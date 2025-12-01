const express = require('express');
const router = express.Router();
const plaidService = require('../services/plaidService');
const db = require('../utils/db');

// Create link token for Plaid Link
router.post('/create_link_token', async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    const linkToken = await plaidService.createLinkToken(userId);
    
    res.json({ 
      success: true,
      link_token: linkToken 
    });
  } catch (error) {
    console.error('Error creating link token:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Exchange public token for access token
router.post('/exchange_public_token', async (req, res) => {
  try {
    const { publicToken, userId } = req.body;
    
    if (!publicToken || !userId) {
      return res.status(400).json({ error: 'publicToken and userId are required' });
    }

    const accessToken = await plaidService.exchangePublicToken(publicToken);
    
    // Save access token to database
    await db.saveAccessToken(userId, accessToken);
    
    res.json({ 
      success: true,
      message: 'Bank account linked successfully' 
    });
  } catch (error) {
    console.error('Error exchanging token:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get accounts and balances
router.get('/accounts/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const accessToken = await db.getAccessToken(userId);
    
    if (!accessToken) {
      return res.status(404).json({ 
        success: false,
        error: 'No linked bank account found. Please link your account first.' 
      });
    }

    const accounts = await plaidService.getBalances(accessToken);
    
    res.json({ 
      success: true,
      accounts 
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get transactions
router.get('/transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;
    
    const accessToken = await db.getAccessToken(userId);
    
    if (!accessToken) {
      return res.status(404).json({ 
        success: false,
        error: 'No linked bank account found' 
      });
    }

    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const transactions = await plaidService.getTransactions(
      accessToken,
      startDate,
      endDate
    );
    
    // Save transactions to database
    await db.saveTransactions(userId, transactions);
    
    res.json({ 
      success: true,
      transactions,
      count: transactions.length 
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Get specific account balance
router.get('/balance/:userId/:accountId', async (req, res) => {
  try {
    const { userId, accountId } = req.params;
    
    const accessToken = await db.getAccessToken(userId);
    
    if (!accessToken) {
      return res.status(404).json({ 
        success: false,
        error: 'No linked bank account found' 
      });
    }

    const account = await plaidService.getAccountBalance(accessToken, accountId);
    
    if (!account) {
      return res.status(404).json({ 
        success: false,
        error: 'Account not found' 
      });
    }
    
    res.json({ 
      success: true,
      account 
    });
  } catch (error) {
    console.error('Error fetching balance:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Check if user has linked account
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await db.getUser(userId);
    
    res.json({
      success: true,
      isLinked: !!user?.accessToken,
      linkedAt: user?.linkedAt || null,
    });
  } catch (error) {
    console.error('Error checking status:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

module.exports = router;
