import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { 
  Send, 
  X, 
  MessageCircle, 
  Loader, 
  TrendingUp, 
  DollarSign, 
  BookOpen,
  Zap,
  ChevronDown
} from 'lucide-react';
import './FloatingChatbot.css';

const FloatingChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "👋 Hi! I'm your Investment Assistant. I can help you with stock prices, SIP calculations, investment advice, and market education. What would you like to know?",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [riskLevel, setRiskLevel] = useState('medium');
  const [budget, setBudget] = useState('50000');
  const messagesEndRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/chatbot';

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMessage = (text, sender) => {
    const newMessage = {
      id: messages.length + 1,
      text,
      sender,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, newMessage]);
  };

  // Send message to chatbot
  const sendMessage = async (message = inputValue) => {
    if (!message.trim()) return;

    setInputValue('');
    addMessage(message, 'user');
    setLoading(true);

    try {
      const response = await axios.post(`${API_URL}/chat`, {
        message: message,
        context: { riskLevel, budget },
      });

      // Format response with emojis and better readability
      let formattedResponse = response.data.message;
      
      // Add emojis to common topics
      if (message.toLowerCase().includes('stock')) {
        formattedResponse = `📈 ${formattedResponse}`;
      }
      if (message.toLowerCase().includes('sip')) {
        formattedResponse = `💰 ${formattedResponse}`;
      }
      if (message.toLowerCase().includes('risk')) {
        formattedResponse = `⚖️ ${formattedResponse}`;
      }
      if (message.toLowerCase().includes('return')) {
        formattedResponse = `📊 ${formattedResponse}`;
      }

      addMessage(formattedResponse, 'bot');
    } catch (error) {
      addMessage(
        '❌ Sorry, I encountered an error. Please try again.',
        'bot'
      );
    } finally {
      setLoading(false);
    }
  };

  // Quick action buttons
  const quickActions = [
    {
      label: '📈 Stock Price',
      action: () => sendMessage('What is the current price of AAPL stock?'),
    },
    {
      label: '💹 Calculate SIP',
      action: () => sendMessage('How much will I earn with ₹5000/month SIP for 5 years at 12% return?'),
    },
    {
      label: '💡 Investment Advice',
      action: () => sendMessage('What investment should I do with ₹100,000 with medium risk?'),
    },
    {
      label: '📚 Learn Basics',
      action: () => sendMessage('What is the difference between stocks and mutual funds?'),
    },
    {
      label: '🎯 Risk Profile',
      action: () => sendMessage('What portfolio allocation would you suggest for a conservative investor?'),
    },
    {
      label: '💼 Diversification',
      action: () => sendMessage('How should I diversify my investment portfolio?'),
    },
  ];

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          className="floating-chat-button"
          onClick={() => setIsOpen(true)}
          title="Open Investment Chatbot"
        >
          <MessageCircle size={28} />
          <span className="pulse-dot"></span>
        </button>
      )}

      {/* Chat Widget */}
      {isOpen && (
        <div className="floating-chat-widget">
          {/* Header */}
          <div className="chat-widget-header">
            <div className="header-content">
              <h3>💰 Investment Chatbot</h3>
              <p>Your personal stock market guide</p>
            </div>
            <button
              className="close-button"
              onClick={() => setIsOpen(false)}
              title="Close chatbot"
            >
              <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="chat-widget-messages">
            {messages.map((message) => (
              <div key={message.id} className={`widget-message ${message.sender}`}>
                <div className="message-bubble">
                  <p>{message.text}</p>
                </div>
                <span className="message-time">
                  {message.timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
            {loading && (
              <div className="widget-message bot">
                <div className="message-bubble loading">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Actions Grid */}
          {messages.length <= 1 && (
            <div className="quick-actions-grid">
              {quickActions.map((action, index) => (
                <button
                  key={index}
                  className="quick-action-btn"
                  onClick={action.action}
                  disabled={loading}
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}

          {/* Input Area */}
          <div className="chat-widget-input">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !loading) {
                  sendMessage();
                }
              }}
              placeholder="Ask about stocks, SIP, returns..."
              disabled={loading}
              className="widget-input"
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !inputValue.trim()}
              className="widget-send-btn"
            >
              {loading ? <Loader size={18} /> : <Send size={18} />}
            </button>
          </div>

          {/* Footer Info */}
          <div className="chat-widget-footer">
            <p>💡 Tip: Ask about stocks, SIP, returns, risk, diversification, or market basics!</p>
          </div>
        </div>
      )}
    </>
  );
};

export default FloatingChatbot;
