import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, Loader, TrendingUp, DollarSign, BookOpen, Zap } from 'lucide-react';
import './InvestmentChatbot.css';

const InvestmentChatbot = () => {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "👋 Welcome to Investment Chatbot! I'm here to help you understand investing and make smart financial decisions.\n\nI can help you with:\n• 📚 Investment Basics (SIP, Stocks, Mutual Funds)\n• 💹 Stock Price Lookup\n• 📊 SIP Calculator\n• 💡 Investment Suggestions\n• 🤖 AI-Powered Investment Advice\n\nWhat would you like to explore?",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);

  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [riskLevel, setRiskLevel] = useState('medium');
  const [budget, setBudget] = useState('50000');
  const [showSIPCalculator, setShowSIPCalculator] = useState(false);
  const [showInvestmentSuggestions, setShowInvestmentSuggestions] = useState(false);
  const [showStockLookup, setShowStockLookup] = useState(false);

  const messagesEndRef = useRef(null);

  // ============================================================================
  // AUTO-SCROLL TO LATEST MESSAGE
  // ============================================================================
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ============================================================================
  // ADD MESSAGE TO CHAT
  // ============================================================================
  const addMessage = (text, sender, isMarkdown = false) => {
    const newMessage = {
      id: messages.length + 1,
      text,
      sender,
      timestamp: new Date(),
      isMarkdown,
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  // ============================================================================
  // API CALLS
  // ============================================================================
  const API_URL = 'http://localhost:5000/api/chatbot';

  const sendMessage = async (message = inputValue) => {
    if (!message.trim()) return;

    // Clear input
    setInputValue('');

    // Add user message
    addMessage(message, 'user');

    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/chat`, {
        message: message,
        context: { riskLevel, budget },
      });

      addMessage(response.data.message, 'bot', true);
    } catch (error) {
      addMessage(
        '❌ Error: ' + (error.response?.data?.message || error.message),
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // 1. SIP CALCULATOR
  // ============================================================================
  const handleSIPCalculator = async (monthly, years, rate) => {
    addMessage(
      `📊 Calculating SIP: Monthly: ₹${monthly}, Duration: ${years} years, Return: ${rate}%`,
      'user'
    );
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/sip-calculator`, {
        monthlyInvestment: monthly,
        durationYears: years,
        expectedReturn: rate,
      });

      const data = response.data.data;
      const result = `
📈 **SIP Calculation Results**

**Investment Details:**
• Monthly Investment: ₹${data.monthlyInvestment.toLocaleString()}
• Duration: ${data.durationYears} years
• Expected Annual Return: ${data.expectedReturnPercent}%

**Results:**
• Total Amount Invested: ₹${data.totalInvested.toLocaleString()}
• Future Value: ₹${data.futureValue.toLocaleString()}
• Profit Earned: ₹${data.profit.toLocaleString()}
• Return on Investment: ${((data.profit / data.totalInvested) * 100).toFixed(2)}%

💡 **Tip:** Even small monthly investments can turn into substantial wealth over time due to compound interest. Start early and stay consistent!`;

      addMessage(result, 'bot', true);
    } catch (error) {
      addMessage(
        '❌ Error: ' + (error.response?.data?.error || error.message),
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // 2. STOCK PRICE LOOKUP
  // ============================================================================
  const handleStockLookup = async (symbol) => {
    addMessage(`💹 Checking stock price for ${symbol}...`, 'user');
    setLoading(true);

    try {
      const response = await axios.get(`${API_URL}/stock-price/${symbol}`);
      const data = response.data.data;

      let result = '';
      if (data.error) {
        result = `❌ Error: ${data.error}`;
      } else {
        const changeColor = data.change >= 0 ? '📈' : '📉';
        result = `
${changeColor} **${data.symbol} Stock Price**

• **Current Price:** ₹${typeof data.price === 'number' ? data.price.toFixed(2) : data.price}
• **Change:** ${data.change >= 0 ? '+' : ''}${data.change.toFixed(2)} (${data.changePercent >= 0 ? '+' : ''}${data.changePercent.toFixed(2)}%)
• **Data Source:** ${data.source}
• **Last Updated:** ${new Date(data.timestamp).toLocaleString()}`;
      }

      addMessage(result, 'bot', true);
    } catch (error) {
      addMessage(
        '❌ Error: ' + (error.response?.data?.error || error.message),
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // 3. INVESTMENT SUGGESTIONS
  // ============================================================================
  const handleInvestmentSuggestions = async (budgetAmount, riskLvl) => {
    addMessage(
      `💡 Getting investment suggestions for budget: ₹${budgetAmount}, Risk Level: ${riskLvl}`,
      'user'
    );
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/investment-suggestions`, {
        budget: budgetAmount,
        riskLevel: riskLvl,
      });

      const data = response.data.data;
      const allocations = data.allocation
        .map((item) => `• ${item.name}: ₹${item.amount.toLocaleString()} (${item.percent}%)`)
        .join('\n');

      const result = `
${data.title}

**Description:** ${data.description}

**Recommended Allocation:**
${allocations}

**Expected Return:** ${data.expectedReturn}

**Pros:**
${data.pros.map((p) => `✅ ${p}`).join('\n')}

**Cons:**
${data.cons.map((c) => `⚠️ ${c}`).join('\n')}

**Disclaimer:** These are general suggestions. Consult a financial advisor for personalized advice.`;

      addMessage(result, 'bot', true);
    } catch (error) {
      addMessage(
        '❌ Error: ' + (error.response?.data?.error || error.message),
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // 4. INVESTMENT BASICS
  // ============================================================================
  const handleBasicsTopic = async (topic) => {
    addMessage(`📚 Learning about: ${topic}`, 'user');
    setLoading(true);

    try {
      const response = await axios.get(`${API_URL}/basics/${topic}`);
      const data = response.data.data;

      const result = `
**${data.title}**

${data.answer}`;

      addMessage(result, 'bot', true);
    } catch (error) {
      addMessage(
        '❌ Error: ' + (error.response?.data?.error || error.message),
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================================
  // QUICK ACTION BUTTONS
  // ============================================================================
  const QuickActions = () => (
    <div className="quick-actions">
      <button
        className="action-btn"
        onClick={() => setShowStockLookup(!showStockLookup)}
        title="Check Stock Prices"
      >
        <TrendingUp size={18} />
        <span>Check Stock</span>
      </button>

      <button
        className="action-btn"
        onClick={() => setShowSIPCalculator(!showSIPCalculator)}
        title="Calculate SIP Returns"
      >
        <DollarSign size={18} />
        <span>Calculate SIP</span>
      </button>

      <button
        className="action-btn"
        onClick={() => setShowInvestmentSuggestions(!showInvestmentSuggestions)}
        title="Get Investment Suggestions"
      >
        <Zap size={18} />
        <span>Investment Advice</span>
      </button>

      <button
        className="action-btn"
        onClick={() => handleBasicsTopic('sip')}
        title="Learn Investment Basics"
      >
        <BookOpen size={18} />
        <span>Learn Basics</span>
      </button>
    </div>
  );

  // ============================================================================
  // STOCK LOOKUP FORM
  // ============================================================================
  const StockLookupForm = () => (
    <div className="form-section">
      <h3>💹 Check Stock Price</h3>
      <input
        type="text"
        placeholder="Enter stock symbol (e.g., AAPL, RELIANCE, TCS)"
        onKeyPress={(e) => {
          if (e.key === 'Enter' && e.target.value.trim()) {
            handleStockLookup(e.target.value.trim());
            e.target.value = '';
            setShowStockLookup(false);
          }
        }}
      />
      <p className="form-hint">Available: AAPL, GOOGL, MSFT, TSLA, AMZN, RELIANCE, TCS, INFY</p>
    </div>
  );

  // ============================================================================
  // SIP CALCULATOR FORM
  // ============================================================================
  const SIPCalculatorForm = () => {
    const [monthly, setMonthly] = useState('5000');
    const [years, setYears] = useState('5');
    const [rate, setRate] = useState('12');

    return (
      <div className="form-section">
        <h3>📊 SIP Calculator</h3>
        <div className="form-grid">
          <div>
            <label>Monthly Investment (₹)</label>
            <input
              type="number"
              value={monthly}
              onChange={(e) => setMonthly(e.target.value)}
              placeholder="5000"
            />
          </div>
          <div>
            <label>Duration (Years)</label>
            <input
              type="number"
              value={years}
              onChange={(e) => setYears(e.target.value)}
              placeholder="5"
            />
          </div>
          <div>
            <label>Expected Return (%)</label>
            <input
              type="number"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="12"
              step="0.5"
            />
          </div>
        </div>
        <button
          className="submit-btn"
          onClick={() => {
            handleSIPCalculator(monthly, years, rate);
            setShowSIPCalculator(false);
          }}
        >
          Calculate
        </button>
      </div>
    );
  };

  // ============================================================================
  // INVESTMENT SUGGESTIONS FORM
  // ============================================================================
  const InvestmentSuggestionsForm = () => (
    <div className="form-section">
      <h3>💡 Get Investment Suggestions</h3>
      <div className="form-grid">
        <div>
          <label>Budget (₹)</label>
          <input
            type="number"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="50000"
          />
        </div>
        <div>
          <label>Risk Level</label>
          <select value={riskLevel} onChange={(e) => setRiskLevel(e.target.value)}>
            <option value="low">🛡️ Low Risk (Conservative)</option>
            <option value="medium">⚖️ Medium Risk (Balanced)</option>
            <option value="high">🚀 High Risk (Aggressive)</option>
          </select>
        </div>
      </div>
      <button
        className="submit-btn"
        onClick={() => {
          handleInvestmentSuggestions(budget, riskLevel);
          setShowInvestmentSuggestions(false);
        }}
      >
        Get Suggestions
      </button>
    </div>
  );

  // ============================================================================
  // MESSAGE DISPLAY WITH MARKDOWN SUPPORT (SIMPLE)
  // ============================================================================
  const MessageBubble = ({ message }) => {
    // Simple markdown-like rendering
    const renderText = (text) => {
      return text.split('\n').map((line, i) => {
        // Bold text
        line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Handle code blocks and other formatting
        return (
          <div key={i} dangerouslySetInnerHTML={{ __html: line }} />
        );
      });
    };

    return (
      <div className={`message ${message.sender}`}>
        {message.isMarkdown ? renderText(message.text) : <p>{message.text}</p>}
        <span className="timestamp">
          {message.timestamp.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    );
  };

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <div className="inv-chatbot-container">
      <div className="inv-chatbot-header">
        <h1>📈 Investment Chatbot</h1>
        <p>Learn investing, get advice, and make smart financial decisions</p>
      </div>

      <div className="inv-chatbot-content">
        {/* Messages Container */}
        <div className="messages-container">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
          {loading && (
            <div className="message bot loading-message">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <p>Thinking...</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Forms Container */}
        {showStockLookup && <StockLookupForm />}
        {showSIPCalculator && <SIPCalculatorForm />}
        {showInvestmentSuggestions && <InvestmentSuggestionsForm />}

        {/* Quick Actions */}
        {!showStockLookup &&
          !showSIPCalculator &&
          !showInvestmentSuggestions && <QuickActions />}

        {/* Input Area */}
        <div className="input-area">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && !loading) {
                sendMessage();
              }
            }}
            placeholder="Ask me anything about investing..."
            disabled={loading}
            className="chat-input"
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !inputValue.trim()}
            className="send-btn"
          >
            {loading ? <Loader size={20} /> : <Send size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InvestmentChatbot;
