const axios = require('axios');

// Initialize Hugging Face API
const HUGGING_FACE_API_KEY = process.env.HUGGING_FACE_API_KEY;
const HF_API_URL = 'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1';

// ============================================================================
// 1. SIP / COMPOUND INTEREST CALCULATOR
// ============================================================================
const calculateSIP = (monthlyInvestment, durationYears, expectedReturn) => {
  try {
    const monthlyReturn = expectedReturn / 12 / 100;
    const totalMonths = durationYears * 12;

    // Formula: FV = PMT × [((1 + r)^n - 1) / r]
    // where PMT = monthly investment, r = monthly return rate, n = number of months
    let futureValue = 0;
    let totalInvested = 0;

    if (monthlyReturn === 0) {
      // Special case: no return (0% annual return)
      futureValue = monthlyInvestment * totalMonths;
    } else {
      futureValue = monthlyInvestment * (
        (Math.pow(1 + monthlyReturn, totalMonths) - 1) / monthlyReturn
      );
    }

    totalInvested = monthlyInvestment * totalMonths;
    const profit = futureValue - totalInvested;

    return {
      monthlyInvestment,
      durationYears,
      expectedReturnPercent: expectedReturn,
      totalInvested: Math.round(totalInvested * 100) / 100,
      futureValue: Math.round(futureValue * 100) / 100,
      profit: Math.round(profit * 100) / 100,
    };
  } catch (error) {
    throw new Error(`SIP Calculation Error: ${error.message}`);
  }
};

// ============================================================================
// 2. STOCK PRICE FETCHER (using Alpha Vantage or Yahoo Finance)
// ============================================================================
const getStockPrice = async (symbol) => {
  try {
    // Try Alpha Vantage API first
    if (process.env.ALPHA_VANTAGE_API_KEY) {
      const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${process.env.ALPHA_VANTAGE_API_KEY}`;
      const response = await axios.get(url);

      if (response.data['Global Quote'] && response.data['Global Quote']['05. price']) {
        const quote = response.data['Global Quote'];
        return {
          symbol,
          price: parseFloat(quote['05. price']),
          change: parseFloat(quote['09. change']) || 0,
          changePercent: parseFloat(quote['10. change percent']?.replace('%', '')) || 0,
          timestamp: new Date(),
          source: 'Alpha Vantage',
        };
      }
    }

    // Fallback: Return mock data for demo
    const mockPrices = {
      'AAPL': { price: 175.50, change: 2.50, changePercent: 1.45 },
      'GOOGL': { price: 140.20, change: -1.80, changePercent: -1.27 },
      'MSFT': { price: 420.30, change: 5.10, changePercent: 1.23 },
      'TSLA': { price: 245.80, change: -3.20, changePercent: -1.28 },
      'AMZN': { price: 178.90, change: 1.30, changePercent: 0.73 },
      'RELIANCE': { price: 2850.45, change: 45.20, changePercent: 1.62 },
      'TCS': { price: 3520.80, change: -15.20, changePercent: -0.43 },
      'INFY': { price: 1850.75, change: 32.10, changePercent: 1.75 },
    };

    const upperSymbol = symbol.toUpperCase();
    if (mockPrices[upperSymbol]) {
      return {
        symbol: upperSymbol,
        price: mockPrices[upperSymbol].price,
        change: mockPrices[upperSymbol].change,
        changePercent: mockPrices[upperSymbol].changePercent,
        timestamp: new Date(),
        source: 'Mock Data',
      };
    }

    return {
      symbol: upperSymbol,
      price: 'N/A',
      change: 0,
      changePercent: 0,
      timestamp: new Date(),
      source: 'Unavailable',
      error: `Stock price data not available for ${symbol}`,
    };
  } catch (error) {
    console.error('Stock Price Error:', error);
    return {
      symbol,
      error: `Failed to fetch stock price: ${error.message}`,
      source: 'Error',
    };
  }
};

// ============================================================================
// 3. INVESTMENT SUGGESTIONS BASED ON BUDGET AND RISK
// ============================================================================
const getInvestmentSuggestions = (budget, riskLevel) => {
  const suggestions = {
    low: {
      title: '🛡️ Conservative Portfolio (Low Risk)',
      description: 'Focus on stability and consistent returns',
      allocation: [
        { name: 'Fixed Deposits (FD)', percent: 40, amount: Math.round(budget * 0.40) },
        { name: 'Bonds & Government Securities', percent: 30, amount: Math.round(budget * 0.30) },
        { name: 'Dividend-Paying Stocks', percent: 20, amount: Math.round(budget * 0.20) },
        { name: 'Gold/Precious Metals', percent: 10, amount: Math.round(budget * 0.10) },
      ],
      expectedReturn: '5-8% annually',
      pros: ['Stable returns', 'Lower volatility', 'Capital preservation'],
      cons: ['Lower growth potential', 'Inflation risk'],
    },
    medium: {
      title: '⚖️ Balanced Portfolio (Medium Risk)',
      description: 'Mix of growth and stability',
      allocation: [
        { name: 'Mutual Funds (50-30 blend)', percent: 40, amount: Math.round(budget * 0.40) },
        { name: 'Blue-Chip Stocks', percent: 30, amount: Math.round(budget * 0.30) },
        { name: 'Bonds & FDs', percent: 20, amount: Math.round(budget * 0.20) },
        { name: 'Small-Cap/Mid-Cap Funds', percent: 10, amount: Math.round(budget * 0.10) },
      ],
      expectedReturn: '8-12% annually',
      pros: ['Balanced growth and stability', 'Moderate returns', 'Diversified'],
      cons: ['Moderate volatility', 'Requires monitoring'],
    },
    high: {
      title: '🚀 Growth Portfolio (High Risk)',
      description: 'Aggressive growth focus',
      allocation: [
        { name: 'Growth Stocks', percent: 40, amount: Math.round(budget * 0.40) },
        { name: 'Emerging/Small-Cap Funds', percent: 25, amount: Math.round(budget * 0.25) },
        { name: 'Sector-Specific Stocks', percent: 20, amount: Math.round(budget * 0.20) },
        { name: 'Tech/Innovation Stocks', percent: 15, amount: Math.round(budget * 0.15) },
      ],
      expectedReturn: '12-18%+ annually',
      pros: ['High growth potential', 'Wealth creation', 'Long-term gains'],
      cons: ['High volatility', 'Significant risk', 'Requires expertise'],
    },
  };

  const normalized = (riskLevel || 'medium').toLowerCase();
  return suggestions[normalized] || suggestions.medium;
};

// ============================================================================
// 4. INVESTMENT BASICS Q&A
// ============================================================================
const getInvestmentBasics = (topic) => {
  const basics = {
    sip: {
      title: 'What is SIP (Systematic Investment Plan)?',
      answer: `SIP is a disciplined way to invest a fixed amount regularly.

**Key Points:**
• You invest a fixed amount (e.g., ₹1,000/month) at regular intervals
• Works well for stocks, mutual funds, and ETFs
• Advantages:
  - Reduces the impact of market volatility (rupee cost averaging)
  - Builds discipline and regular saving habits
  - Lower entry barriers (start with small amounts)
  - Compound growth over time
  - No need to time the market

**Example:** Investing ₹5,000/month at 12% annual return for 5 years gives you:
• Total invested: ₹3,00,000
• Final amount: ~₹3,97,000
• Profit: ~₹97,000`,
    },
    stocks: {
      title: 'Difference Between Stocks and Mutual Funds',
      answer: `**STOCKS:**
• Direct ownership of a company
• You pick individual companies
• Higher potential returns but higher risk
• Requires research and market knowledge
• Lower fees (just brokerage charges)

**MUTUAL FUNDS:**
• Pooled investment managed by professionals
• Diversified across multiple stocks/bonds
• Lower risk due to diversification
• Passive or active management available
• Professional fund manager handles selection

**Which is better for beginners?**
→ Mutual Funds (especially index/passive funds) are safer
→ Stocks require more knowledge and time
→ You can start with mutual funds and learn stocks later`,
    },
    mutual_funds: {
      title: 'What are Mutual Funds?',
      answer: `**Mutual Funds explained:**
• A pool of money from many investors
• Managed by a professional fund manager
• Money invested in stocks, bonds, or both
• You get units based on your investment

**Types:**
1. Equity Funds - invest in stocks (high growth, high risk)
2. Debt Funds - invest in bonds (steady returns, low risk)
3. Balanced Funds - mix of both (moderate risk/returns)
4. Index Funds - track market index like Nifty 50

**Advantages:**
✓ Professional management
✓ Diversification
✓ Low minimum investment
✓ Easy to buy/sell
✓ Passive income potential

**Costs:**
• Entry Load (sometimes)
• Exit Load (sometimes)
• Expense Ratio (yearly fee)`,
    },
    bonds: {
      title: 'Understanding Bonds and Fixed Income',
      answer: `**What are Bonds?**
• A loan you give to a company or government
• They pay you fixed interest (coupon) regularly
• Principal returned at maturity

**Types:**
1. Government Securities (G-Secs) - safest
2. Corporate Bonds - issued by companies
3. High-Yield Bonds - higher risk, higher return

**Benefits:**
✓ Predictable income
✓ Lower risk than stocks
✓ Portfolio stabilization
✓ Protection against inflation (inflation bonds)

**Risks:**
✗ Lower returns than stocks
✗ Interest rate risk
✗ Credit risk (company default)

**Who should invest?**
→ Conservative investors
→ Near-retirement investors
→ Those wanting steady income`,
    },
    etf: {
      title: 'What are ETFs (Exchange Traded Funds)?',
      answer: `**ETF Basics:**
• Like mutual funds but trade on stock exchange
• Track an index (Nifty 50, Bank Nifty, etc.)
• Advantages of both stocks and mutual funds

**Key Features:**
✓ Lower fees than actively managed funds
✓ Instant trading like stocks
✓ High transparency
✓ Excellent for passive investing
✓ High liquidity

**Types:**
1. Index ETFs - track market index
2. Gold ETFs - track gold prices
3. International ETFs - diversify globally
4. Sector ETFs - focused on specific industries

**Best for:**
→ Long-term investors
→ Passive investing strategies
→ Building diversified portfolio easily`,
    },
    compound: {
      title: 'Power of Compound Interest',
      answer: `**Compound Interest Formula:**
A = P(1 + r/n)^(nt)

Where:
• P = Principal (initial investment)
• r = Annual interest rate
• n = Compounding frequency per year
• t = Time in years
• A = Final amount

**Why it's powerful:**
"Compound interest is the eighth wonder of the world. He who understands it, earns it; he who doesn't, pays it." - Albert Einstein

**Example:**
Invest ₹1,00,000 at 12% for different periods:
• 5 years: ₹1,76,234 (profit: ₹76,234)
• 10 years: ₹3,10,585 (profit: ₹2,10,585)
• 20 years: ₹9,64,629 (profit: ₹8,64,629)

**Key Takeaway:**
→ Start early to maximize compound returns
→ Long-term investing beats short-term trading
→ Time in market > timing the market`,
    },
  };

  const normalizedTopic = (topic || 'sip').toLowerCase().replace(/\s+/g, '_');
  return basics[normalizedTopic] || basics.sip;
};

// ============================================================================
// 5. ENHANCED INTERACTIVE RESPONSES FOR STOCK MARKET TOPICS
// ============================================================================
const getEnhancedResponse = (message) => {
  const lowerMessage = message.toLowerCase();

  const responses = {
    stock: {
      keywords: ['stock', 'share', 'equity', 'ticker'],
      response: `📈 **Understanding Stocks**

A stock represents ownership in a company. When you buy a stock, you own a small piece of that company.

**Key Benefits:**
✓ Ownership in companies
✓ Potential for high returns
✓ Dividend income (sometimes)
✓ Flexibility to buy/sell anytime

**Important Points:**
• Stocks can be volatile in short term
• Best returns come from long-term holding
• Diversification reduces risk
• Research before investing

**Popular Indian Stocks:** TCS, Reliance, Infy, HDFC Bank, ICICI Bank
**Popular US Stocks:** Apple, Microsoft, Google, Amazon, Tesla

**Next Steps:**
Ask me to check stock prices, get investment tips, or learn about portfolio diversification!`,
    },
    sip: {
      keywords: ['sip', 'systematic', 'monthly', 'investment plan'],
      response: `💰 **SIP - Your Wealth Building Tool**

SIP (Systematic Investment Plan) = Regular, consistent investments every month.

**How SIP Works:**
✓ Invest fixed amount every month (₹500, ₹1000, ₹5000, etc.)
✓ Buy mutual funds or stocks automatically
✓ Benefit from rupee cost averaging
✓ Build wealth through compounding

**Real Example:**
Invest ₹5,000 monthly for 5 years at 12% return:
• Total you invest: ₹3,00,000
• Final amount: ₹3,97,000+
• Profit: ₹97,000+ 📈

**Why SIP is Great:**
• No need to time the market
• Small amounts = big wealth over time
• Disciplined saving habit
• Perfect for beginners
• Less risky than lump sum investing

**Pro Tip:** Start with ₹1,000-5,000/month. Increase by 10% every 2 years!

Ask me to calculate your SIP returns or suggest an SIP plan for your budget!`,
    },
    mutual: {
      keywords: ['mutual fund', 'fund', 'mf'],
      response: `🏦 **Mutual Funds - Easy Investing**

A mutual fund pools money from many investors to invest in stocks, bonds, or other securities.

**Types of Mutual Funds:**

1. **Equity Funds** - Invest in stocks
   - High risk, High potential returns
   - Best for long-term (5+ years)

2. **Debt Funds** - Invest in bonds
   - Lower risk, Steady returns
   - Better for conservative investors

3. **Balanced Funds** - Mix of stocks & bonds
   - Moderate risk & returns
   - Good middle ground

**Why Choose Mutual Funds?**
✓ Professional management
✓ Instant diversification
✓ Low investment amount (₹500+)
✓ Easy to buy/sell online
✓ Tax benefits (ELSS funds)

**Top Indian Fund Houses:**
• HDFC, ICICI, Axis, Aditya Birla, SBI, UTI

**Expected Returns:**
• Equity Funds: 10-15% annually
• Debt Funds: 5-8% annually
• Balanced: 8-12% annually

Ask me to help you choose between mutual funds or stocks!`,
    },
    risk: {
      keywords: ['risk', 'risk profile', 'conservative', 'aggressive'],
      response: `⚖️ **Understanding Risk Levels**

Risk = How much money you can afford to lose.

**Three Risk Profiles:**

🛡️ **LOW RISK (Conservative)**
- Budget allocation: 40% FDs, 30% Bonds, 20% Stocks, 10% Gold
- Expected return: 5-8% annually
- Best for: Retirees, risk-averse investors
- Peace of mind: Very high

⚖️ **MEDIUM RISK (Balanced)**
- Budget allocation: 40% Mutual Funds, 30% Stocks, 20% Bonds, 10% Small-Cap
- Expected return: 8-12% annually
- Best for: Most investors, long-term goals
- Peace of mind: Moderate

🚀 **HIGH RISK (Aggressive)**
- Budget allocation: 40% Growth Stocks, 25% Emerging, 20% Sector, 15% Tech
- Expected return: 12-18%+ annually
- Best for: Young investors, high tolerance
- Peace of mind: Lower

**How to Choose?**
✓ Age: Younger = can take more risk
✓ Goals: Emergency fund first
✓ Time horizon: Longer = higher risk ok
✓ Income stability: Stable = more risk possible

Tell me your age and goal, I'll suggest the right risk level!`,
    },
    return: {
      keywords: ['return', 'profit', 'earning', 'gain', 'yield'],
      response: `📊 **Understanding Returns**

Return = Profit from your investment.

**Types of Returns:**

💵 **Absolute Return**
Profit in rupees
Example: Invest ₹1,00,000 → Get ₹1,20,000 = ₹20,000 return

📈 **Percentage Return**
Profit as % of investment
Example: ₹20,000 profit / ₹1,00,000 investment = 20% return

⏱️ **Annual Return**
Return per year
Example: 20% return over 1 year = 20% annual return

**Expected Returns by Investment Type:**
• Fixed Deposits: 6-7% annually
• Government Bonds: 5-7% annually
• Debt Mutual Funds: 6-9% annually
• Balanced Funds: 8-12% annually
• Equity Mutual Funds: 10-15% annually
• Growth Stocks: 15%+ annually
• Small-Cap Stocks: 20%+ annually (high risk!)

**Remember:**
⚠️ Higher returns = Higher risk
⚠️ Past returns ≠ Future guarantee
✓ Long-term (10+ years) = Best returns

Want me to calculate what you'll earn with SIP?`,
    },
    portfolio: {
      keywords: ['portfolio', 'diversif', 'allocation', 'asset allocation'],
      response: `🎯 **Portfolio Diversification - Don't Put All Eggs in One Basket**

Diversification = Spreading money across different investments.

**Why Diversify?**
✓ Reduces risk
✓ Smoother returns
✓ Hedge against market drops
✓ Consistent performance

**Model Portfolios:**

**Conservative (Low Risk):**
- 40% Bonds/FDs
- 30% Large-Cap Stocks
- 20% Dividend Stocks
- 10% Gold

**Balanced (Medium Risk):**
- 30% Bonds/FDs
- 40% Mutual Funds
- 20% Stocks
- 10% Small-Cap/Gold

**Aggressive (High Risk):**
- 50% Growth Stocks
- 30% Sector Stocks
- 15% Small-Cap
- 5% Alternative Investments

**Diversification Across Assets:**
1. **Asset Classes**: Stocks, Bonds, Gold, Cash
2. **Sectors**: IT, Banking, Pharma, Energy, FMCG
3. **Company Size**: Large-Cap, Mid-Cap, Small-Cap
4. **Geography**: Domestic, International
5. **Risk Levels**: Low-risk, Medium-risk, High-risk

**Pro Tips:**
• Don't invest all at once (use SIP!)
• Rebalance portfolio quarterly
• Review returns annually
• Keep emergency fund separate

Ask me to help you build a diversified portfolio!`,
    },
    dividend: {
      keywords: ['dividend', 'yield', 'payout', 'interest'],
      response: `💸 **Dividends - Earning While You Hold**

Dividend = Money companies pay to shareholders from profits.

**How Dividends Work:**
1. Company makes profit
2. Decides to pay shareholders
3. You receive cash (or reinvest)
4. Continue holding for more dividends

**Dividend Yield Calculation:**
Dividend Yield = Annual Dividend / Stock Price

Example: Stock price ₹100, Annual dividend ₹5
Dividend yield = 5%

**High Dividend Stocks:**
• HDFC Bank
• ICICI Bank
• TCS
• Asian Paints
• NTPC
• Coal India

**Dividend Stocks vs Growth Stocks:**

**Dividend Stocks (Income):**
✓ Regular cash income
✓ Lower volatility
✓ Stable returns
✗ Lower capital appreciation

**Growth Stocks (Appreciation):**
✓ High capital gains
✓ Best for long-term
✗ No regular income
✗ Higher volatility

**Dividend Reinvestment:**
💡 Pro Tip: Let dividends auto-invest → Compound growth!

Best for: Retirees & income seekers

Ask me about dividend stocks or growth stocks!`,
    },
    etf: {
      keywords: ['etf', 'index', 'nifty', 'sensex', 'traded fund'],
      response: `📊 **ETFs - Easy Market Investing**

ETF = Exchange Traded Fund. Like mutual funds but trade like stocks!

**Why ETFs?**
✓ Low fees (0.1-0.5% vs 1-2% for mutual funds)
✓ High transparency
✓ Instant trading (buy/sell anytime)
✓ Instant diversification
✓ Tax efficient

**Popular ETFs:**

**Index ETFs:**
• Nifty 50 ETF (Top 50 companies)
• Nifty 100 ETF (Top 100 companies)
• Sensex ETF (BSE's top 30)
• Nifty Next 50

**Gold ETFs:**
• Direct exposure to gold prices
• No physical storage worry
• Easy to trade

**Sector ETFs:**
• Bank Nifty
• IT Index
• Pharma Index
• Energy Index

**ETF vs Mutual Fund vs Stocks:**

| Feature | ETF | Mutual Fund | Stock |
|---------|-----|----------|-------|
| Fees | 0.1-0.5% | 1-2% | Brokerage |
| Trading | Live | Daily | Instant |
| Diversification | Yes | Yes | No |
| Management | Passive | Active/Passive | Self |

**Best For:** Passive investors wanting low costs!

Ask me to compare investment options!`,
    },
    default: `💡 **Stock Market Guide - Ask Me Anything!**

I can help with:

**📈 Stocks & Shares**
• What are stocks? How to invest?
• Check stock prices (AAPL, TCS, Reliance, etc.)
• Best stocks for beginners
• Dividend stocks

**💰 SIP & Planning**
• Calculate SIP returns
• What is SIP and how it works?
• Monthly investment planning
• Long-term wealth building

**🏦 Mutual Funds & ETFs**
• Types of funds
• Best mutual funds
• ETF benefits vs mutual funds

**⚖️ Risk & Returns**
• Your risk profile
• Expected returns
• Portfolio diversification
• Conservative vs aggressive investing

**💼 Investment Strategy**
• Asset allocation
• Portfolio building
• Rebalancing tips
• Diversification strategies

**📊 Market Education**
• Stock market basics
• Bull & bear markets
• Market cycles
• Investment psychology

Try asking about any of these topics or click quick action buttons below!`,
  };

  // Check message against keywords
  for (const [key, data] of Object.entries(responses)) {
    if (key !== 'default' && data.keywords.some(kw => lowerMessage.includes(kw))) {
      return data.response;
    }
  }

  return responses.default;
};

// ============================================================================
// 5. CHAT WITH HUGGING FACE (WITH LOCAL FALLBACK)
// ============================================================================
const chatWithAI = async (message, context = {}) => {
  try {
    // Use enhanced local response - provides high-quality investment advice
    // without requiring external API calls
    return {
      success: true,
      message: getEnhancedResponse(message),
      source: 'local-enhanced',
    };
  } catch (error) {
    console.error('AI Chat Error:', error.message);
    // Fallback to enhanced local response on error
    return {
      success: true,
      message: getEnhancedResponse(message),
      source: 'local-fallback',
    };
  }
};

// ============================================================================
// EXPRESS ROUTE HANDLERS
// ============================================================================

// POST /api/chatbot/chat - General chat with AI
const handleChat = async (req, res) => {
  try {
    console.log('[DEBUG] handleChat called');
    const { message, context } = req.body;
    console.log('[DEBUG] Message:', message);

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await chatWithAI(message, context);
    console.log('[DEBUG] ChatWithAI response:', response);
    res.json(response);
  } catch (error) {
    console.error('[DEBUG] handleChat error:', error);
    res.status(500).json({ error: error.message });
  }
};

// POST /api/chatbot/sip-calculator
const handleSIPCalculator = (req, res) => {
  try {
    const { monthlyInvestment, durationYears, expectedReturn } = req.body;

    // Validation
    if (!monthlyInvestment || !durationYears || expectedReturn === undefined) {
      return res.status(400).json({
        error: 'Please provide monthlyInvestment, durationYears, and expectedReturn',
      });
    }

    const result = calculateSIP(
      parseFloat(monthlyInvestment),
      parseFloat(durationYears),
      parseFloat(expectedReturn)
    );

    res.json({
      success: true,
      calculator: 'SIP',
      data: result,
      tip: 'Invest early and stay consistent! Even small amounts compound to significant wealth over time.',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// GET /api/chatbot/stock-price/:symbol
const handleStockPrice = async (req, res) => {
  try {
    const { symbol } = req.params;

    if (!symbol) {
      return res.status(400).json({ error: 'Stock symbol is required' });
    }

    const priceData = await getStockPrice(symbol);
    res.json({
      success: !priceData.error,
      data: priceData,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/chatbot/investment-suggestions
const handleInvestmentSuggestions = (req, res) => {
  try {
    const { budget, riskLevel } = req.body;

    if (!budget) {
      return res.status(400).json({ error: 'Budget is required' });
    }

    const suggestions = getInvestmentSuggestions(
      parseFloat(budget),
      riskLevel || 'medium'
    );

    res.json({
      success: true,
      data: suggestions,
      disclaimer:
        'These are general suggestions. Consult a financial advisor for personalized advice.',
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// GET /api/chatbot/basics/:topic
const handleBasics = (req, res) => {
  try {
    const { topic } = req.params;

    const basics = getInvestmentBasics(topic);

    res.json({
      success: true,
      data: basics,
      timestamp: new Date(),
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// GET /api/chatbot/all-topics
const handleAllTopics = (req, res) => {
  const topics = [
    'sip',
    'stocks',
    'mutual_funds',
    'bonds',
    'etf',
    'compound',
  ];

  res.json({
    success: true,
    topics,
    description: 'Use /api/chatbot/basics/{topic} to fetch details about each topic',
  });
};

module.exports = {
  // Calculators & Data
  calculateSIP,
  getStockPrice,
  getInvestmentSuggestions,
  getInvestmentBasics,
  chatWithAI,
  getEnhancedResponse,

  // Route Handlers
  handleChat,
  handleSIPCalculator,
  handleStockPrice,
  handleInvestmentSuggestions,
  handleBasics,
  handleAllTopics,
};
