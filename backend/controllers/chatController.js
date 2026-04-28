const axios = require('axios');
const Portfolio = require('../models/Portfolio');
const { getEnhancedResponse } = require('./chatbotController');

// Initialize Hugging Face API
const HUGGING_FACE_API_KEY = process.env.HUGGING_FACE_API_KEY;
const HF_API_URL = 'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1';

const buildFallbackAdvice = (message, riskLevel, investmentGoal, userPortfolio) => {
  const normalizedRisk = (riskLevel || 'moderate').toLowerCase();
  const lowerMessage = (message || '').toLowerCase();

  // If the user asks general questions, try the enhanced keyword response first
  const isPortfolioQuery = lowerMessage.includes('portfolio') || lowerMessage.includes('allocation') || lowerMessage.includes('diversify') || lowerMessage.includes('my investments');
  
  if (!isPortfolioQuery && getEnhancedResponse) {
    const enhancedResponse = getEnhancedResponse(message);
    // If it's not the generic default guide, return it
    if (!enhancedResponse.includes('Stock Market Guide - Ask Me Anything!')) {
      return enhancedResponse;
    }
  }

  const allocationsByRisk = {
    low: [
      { asset: 'Bonds / Debt Funds', percentage: 50 },
      { asset: 'Broad Market ETFs', percentage: 30 },
      { asset: 'Large-Cap Stocks', percentage: 15 },
      { asset: 'Gold / Defensive Assets', percentage: 5 },
    ],
    moderate: [
      { asset: 'Broad Market ETFs', percentage: 40 },
      { asset: 'Large/Mid-Cap Stocks', percentage: 30 },
      { asset: 'Bonds / Debt Funds', percentage: 20 },
      { asset: 'High-Risk (Crypto/Thematic)', percentage: 10 },
    ],
    high: [
      { asset: 'Stocks (Diversified)', percentage: 55 },
      { asset: 'Growth ETFs', percentage: 20 },
      { asset: 'Bonds / Cash Buffer', percentage: 15 },
      { asset: 'High-Risk (Crypto/Thematic)', percentage: 10 },
    ],
  };

  const chosen =
    allocationsByRisk[normalizedRisk] ||
    allocationsByRisk.moderate;

  const hasPortfolio = userPortfolio && Array.isArray(userPortfolio.investments);
  const portfolioHint = hasPortfolio
    ? `I analyzed your current holdings and built suggestions for your ${investmentGoal || 'long-term growth'} goal.`
    : `I do not have your portfolio data right now, so this is a baseline allocation for ${investmentGoal || 'long-term growth'}.`;

  const focusTip = lowerMessage.includes('crypto')
    ? '\n\nCrypto tip: keep crypto exposure capped at 5-10% unless you can handle high volatility.'
    : '';

  const bullets = chosen
    .map((item) => `- ${item.asset}: ${item.percentage}%`)
    .join('\n');

  return `Here is a practical diversification plan:\n\n${portfolioHint}\n\nSuggested Allocation:\n${bullets}\n\nWhy this works:\n- Spreads risk across multiple asset classes\n- Balances growth and stability for your risk profile\n- Keeps high-volatility assets limited to control drawdowns${focusTip}\n\nIf you want, I can also provide a step-by-step monthly investment plan (SIP style) based on your budget.`;
};

const generateChatResponse = async (req, res) => {
  try {
    const { message, riskLevel, investmentGoal, portfolio } = req.body;
    const userId = req.userId;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Fetch user's portfolio if not provided
    let userPortfolio = portfolio;
    if (!userPortfolio && userId) {
      userPortfolio = await Portfolio.findOne({ userId }).populate('investments');
    }

    // Build context for the AI
    let portfolioContext = '';
    if (userPortfolio && userPortfolio.investments) {
      const totalValue = userPortfolio.investments.reduce((sum, inv) => {
        const unitPrice = inv.currentPrice > 0 ? inv.currentPrice : inv.buyPrice;
        const amount = unitPrice * inv.quantity;
        return sum + amount;
      }, 0);
      const allocation = userPortfolio.investments.map(inv => ({
        symbol: inv.symbol,
        amount: (inv.currentPrice > 0 ? inv.currentPrice : inv.buyPrice) * inv.quantity,
        percentage: totalValue > 0
          ? ((((inv.currentPrice > 0 ? inv.currentPrice : inv.buyPrice) * inv.quantity) / totalValue) * 100).toFixed(2)
          : '0.00'
      }));
      portfolioContext = `\nUser's Current Portfolio:\n${JSON.stringify(allocation, null, 2)}\nTotal Portfolio Value: $${totalValue}`;
    }

    // Graceful fallback when Hugging Face is not configured
    if (!HUGGING_FACE_API_KEY) {
      return res.json({
        success: true,
        message: buildFallbackAdvice(message, riskLevel, investmentGoal, userPortfolio),
        source: 'fallback',
        timestamp: new Date()
      });
    }

    // System prompt following the project's 3-step flow
    const systemPrompt = `You are a Smart Investment Diversification Assistant. Your role is to analyze portfolios and suggest diversification strategies.

FOLLOW THIS 3-STEP FLOW:
Step 1: Recommend Tools/Assets (stocks, bonds, ETFs, crypto, etc.)
Step 2: Consider Real-Time Market Data and Trends
Step 3: Personalize Strategy Based on User's Risk Profile and Goals

User Profile:
- Risk Level: ${riskLevel || 'moderate'}
- Investment Goal: ${investmentGoal || 'long-term growth'}
${portfolioContext}

Guidelines:
- Keep responses clear and structured
- Use bullet points for recommendations
- Include suggested allocation percentages
- Explain the "why" behind your recommendations
- Be beginner-friendly
- Always consider diversification principles`;

    // Call Hugging Face API
    const prompt = `${systemPrompt}\n\nUser: ${message}\nAssistant:`;
    
    const response = await axios.post(
      HF_API_URL,
      {
        inputs: prompt,
        parameters: {
          max_new_tokens: 800,
          temperature: 0.7,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${HUGGING_FACE_API_KEY}`,
        },
      }
    );

    const aiMessage = response.data[0]?.generated_text?.split('Assistant:')[1]?.trim() || buildFallbackAdvice(message, riskLevel, investmentGoal, userPortfolio);

    // Log chat interaction (optional)
    console.log(`Chat with user ${userId}: ${message}`);

    res.json({
      success: true,
      message: aiMessage,
      source: 'hugging-face',
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Chat Error:', error.message);
    
    // Fallback to local advice on any error
    const { message, riskLevel, investmentGoal, portfolio } = req.body || {};
    let userPortfolio = portfolio;
    if (!userPortfolio && req.userId) {
      userPortfolio = await Portfolio.findOne({ userId: req.userId }).populate('investments');
    }

    return res.json({
      success: true,
      message: buildFallbackAdvice(message, riskLevel, investmentGoal, userPortfolio),
      source: 'fallback',
      timestamp: new Date()
    });
  }
};

module.exports = {
  generateChatResponse
};
