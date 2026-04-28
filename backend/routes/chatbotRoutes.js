const express = require('express');
const router = express.Router();
const {
  handleChat,
  handleSIPCalculator,
  handleStockPrice,
  handleInvestmentSuggestions,
  handleBasics,
  handleAllTopics,
} = require('../controllers/chatbotController');

// ============================================================================
// CHATBOT ROUTES
// ============================================================================

// 1. General AI Chat
// POST /api/chatbot/chat
// Body: { message, context?: { riskLevel, budget, goal } }
router.post('/chat', handleChat);

// 2. SIP / Compound Interest Calculator
// POST /api/chatbot/sip-calculator
// Body: { monthlyInvestment, durationYears, expectedReturn }
router.post('/sip-calculator', handleSIPCalculator);

// 3. Stock Price Lookup
// GET /api/chatbot/stock-price/:symbol
// Example: /api/chatbot/stock-price/AAPL
router.get('/stock-price/:symbol', handleStockPrice);

// 4. Investment Suggestions
// POST /api/chatbot/investment-suggestions
// Body: { budget, riskLevel: 'low|medium|high' }
router.post('/investment-suggestions', handleInvestmentSuggestions);

// 5. Investment Basics
// GET /api/chatbot/basics/:topic
// Topics: sip, stocks, mutual_funds, bonds, etf, compound
router.get('/basics/:topic', handleBasics);

// 6. All Available Topics
// GET /api/chatbot/all-topics
router.get('/all-topics', handleAllTopics);

// ============================================================================
// HEALTH CHECK
// ============================================================================
router.get('/health', (req, res) => {
  res.json({ status: 'Chatbot service is running', timestamp: new Date() });
});

module.exports = router;
