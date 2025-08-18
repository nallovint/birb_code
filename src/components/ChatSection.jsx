import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useApp } from '../contexts/AppContext';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-go';

export default function ChatSection() {
  const { 
    currentSession, 
    chatMessages, 
    addChatMessage, 
    clearChat, 
    socket,
    theme
  } = useApp();
  
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatMode, setChatMode] = useState('fix'); // 'fix' or 'learn'
  const [chatHistory, setChatHistory] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  useEffect(() => {
    if (socket) {
      console.log('Setting up Socket.IO event listeners');
      
      const handleChatResponse = (data) => {
        console.log('Received chat-response:', data);
        addChatMessage({
          id: Date.now(),
          type: 'assistant',
          content: data.response,
          timestamp: new Date().toISOString()
        });
        setIsLoading(false);
      };

      const handleError = (data) => {
        console.log('Received error:', data);
        addChatMessage({
          id: Date.now(),
          type: 'error',
          content: data.message,
          timestamp: new Date().toISOString()
        });
        setIsLoading(false);
      };

      socket.on('chat-response', handleChatResponse);
      socket.on('error', handleError);

      return () => {
        socket.off('chat-response', handleChatResponse);
        socket.off('error', handleError);
      };
    }
  }, [socket]);

  // Generate chat history summary for context
  const generateChatHistory = () => {
    if (chatMessages.length === 0) return [];
    
    // Take the last 5 messages for context
    const recentMessages = chatMessages.slice(-5);
    return recentMessages.map(msg => ({
      type: msg.type,
      content: msg.content.substring(0, 200) // Limit content length
    }));
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    console.log('Sending message:', { inputMessage, currentSession, socket: !!socket, chatMode });

    const message = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString()
    };

    addChatMessage(message);
    setInputMessage('');
    setIsLoading(true);

    if (socket) {
      console.log('Emitting chat-message event');
      
      // Prepare context information to send with the message
      const contextInfo = {
        chatMode,
        chatHistory: generateChatHistory()
      };

      socket.emit('chat-message', {
        message: inputMessage,
        sessionId: currentSession?.sessionId,
        messageType: chatMode,
        context: contextInfo
      });
    } else {
      console.error('No socket connection available');
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    clearChat();
    setChatMode('fix');
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        card: 'bg-darkBg-800/50 border-darkBlue-600/50',
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        icon: 'text-darkBlue-400',
        chatContainer: 'bg-darkBg-700/80 border-darkBlue-500/30',
        messageUser: 'bg-darkBlue-600 text-white',
        messageAssistant: 'bg-darkBg-600 text-white',
        messageError: 'bg-red-600/20 border border-red-500/30 text-red-300',
        input: 'bg-darkBg-700 border-darkBlue-500 text-white placeholder-darkBlue-300',
        button: 'bg-darkBlue-600 hover:bg-darkBlue-700 text-white',
        buttonSecondary: 'bg-darkBg-600 hover:bg-darkBg-500 text-white border border-darkBlue-500/30',
        modeButton: {
          active: 'bg-darkBlue-600 text-white',
          inactive: 'bg-darkBg-600 text-darkBlue-300 hover:bg-darkBg-500'
        },
        prose: {
          headings: 'prose-headings:text-white',
          paragraphs: 'prose-p:text-darkBlue-200',
          strong: 'prose-strong:text-white',
          emphasis: 'prose-em:text-darkBlue-300',
          code: 'prose-code:text-darkBlue-200',
          pre: 'prose-pre:bg-darkBg-700 prose-pre:border-darkBlue-600',
          blockquote: 'prose-blockquote:border-darkBlue-500 prose-blockquote:text-darkBlue-300',
          links: 'prose-a:text-darkBlue-400'
        }
      };
    } else {
      return {
        card: 'bg-white/90 border-forest-200/80',
        title: 'text-bark-800',
        subtitle: 'text-bark-600',
        icon: 'text-forest-500',
        chatContainer: 'bg-white border-forest-300/50',
        messageUser: 'bg-forest-600 text-white',
        messageAssistant: 'bg-forest-50 text-bark-800',
        messageError: 'bg-red-50 border border-red-200 text-red-700',
        input: 'bg-white border-forest-300 text-bark-800 placeholder-bark-500',
        button: 'bg-forest-600 hover:bg-forest-700 text-white',
        buttonSecondary: 'bg-forest-50 hover:bg-forest-100 text-bark-700 border border-forest-300',
        modeButton: {
          active: 'bg-forest-600 text-white',
          inactive: 'bg-forest-50 text-bark-700 hover:bg-forest-100'
        },
                  prose: {
            headings: 'prose-headings:text-bark-800',
            paragraphs: 'prose-p:text-bark-700',
            strong: 'prose-strong:text-bark-800',
            emphasis: 'prose-em:text-bark-600',
            code: 'prose-code:text-bark-800',
            pre: 'prose-pre:bg-gray-800 prose-pre:border-gray-600 prose-pre:text-gray-100',
            blockquote: 'prose-blockquote:border-forest-400 prose-blockquote:text-bark-700',
            links: 'prose-a:text-forest-600'
          }
      };
    }
  };

  const classes = getThemeClasses();

  const MarkdownMessage = ({ content }) => {
    return (
      <div className={`prose max-w-none prose-sm ${classes.prose.headings} ${classes.prose.paragraphs} ${classes.prose.strong} ${classes.prose.emphasis} ${classes.prose.code} ${classes.prose.pre} ${classes.prose.blockquote} ${classes.prose.links} ${theme === 'dark' ? 'prose-invert' : ''}`}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code: ({ node, inline, className, children, ...props }) => {
              const match = /language-(\w+)/.exec(className || '');
              const language = match ? match[1] : '';
              const codeContent = String(children);
              
              const isSimpleReference = !language && (
                codeContent.includes('.') || 
                codeContent.includes('/') || 
                codeContent.includes('\\') || 
                codeContent.match(/^[a-zA-Z0-9_-]+$/) || 
                codeContent.match(/^[a-zA-Z0-9_.-]+$/)
              );
              
              if (!inline && !isSimpleReference) {
                const highlightedCode = language 
                  ? Prism.highlight(codeContent, Prism.languages[language] || Prism.languages.plaintext, language)
                  : codeContent;
                
                return (
                  <pre className={`${theme === 'dark' ? 'bg-darkBg-800 border-darkBlue-600' : 'bg-gray-800 border-gray-600'} border rounded-lg p-4 overflow-x-auto my-4 text-sm`}>
                    <code 
                      className={`language-${language}`}
                      dangerouslySetInnerHTML={{ __html: highlightedCode }}
                      {...props}
                    />
                  </pre>
                );
              }
              
              return (
                <code className={`${theme === 'dark' ? 'bg-darkBg-600 text-darkBlue-200' : 'bg-gray-100 text-gray-800'} px-1 py-0.5 rounded text-sm font-mono`} {...props}>
                  {children}
                </code>
              );
            },
            p: ({ children, ...props }) => {
              const hasCodeBlock = React.Children.toArray(children).some(
                child => React.isValidElement(child) && child.type === 'pre'
              );
              
              if (hasCodeBlock) {
                return <>{children}</>;
              }
              
              return <p className="mb-3 leading-relaxed" {...props}>{children}</p>;
            },
            a: ({ children, href, ...props }) => (
              <a
                href={href}
                className={`${theme === 'dark' ? 'text-darkBlue-400 hover:text-darkBlue-300' : 'text-forest-600 hover:text-forest-700'} underline`}
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            ),
            ul: ({ children, ...props }) => (
              <ul className="list-disc list-inside space-y-1" {...props}>
                {children}
              </ul>
            ),
            ol: ({ children, ...props }) => (
              <ol className="list-decimal list-inside space-y-1" {...props}>
                {children}
              </ol>
            ),
            blockquote: ({ children, ...props }) => (
              <blockquote className={`border-l-4 ${theme === 'dark' ? 'border-darkBlue-500 text-darkBlue-300' : 'border-forest-400 text-bark-700'} pl-4 italic`} {...props}>
                {children}
              </blockquote>
            ),
            table: ({ children, ...props }) => (
              <div className="overflow-x-auto">
                <table className={`min-w-full border-collapse border ${theme === 'dark' ? 'border-darkBlue-600' : 'border-forest-200'}`} {...props}>
                  {children}
                </table>
              </div>
            ),
            th: ({ children, ...props }) => (
              <th className={`border ${theme === 'dark' ? 'border-darkBlue-600 bg-darkBg-700' : 'border-forest-200 bg-forest-50'} px-3 py-2 font-medium`} {...props}>
                {children}
              </th>
            ),
            td: ({ children, ...props }) => (
              <td className={`border ${theme === 'dark' ? 'border-darkBlue-600' : 'border-forest-200'} px-3 py-2`} {...props}>
                {children}
              </td>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  };

  return (
    <div className={`card mb-8 ${classes.card} backdrop-blur-sm`}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className={`text-2xl font-bold mb-2 flex items-center gap-2 ${classes.title}`}>
            <svg className={`w-6 h-6 ${classes.icon}`} fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            Chat with Birb
          </h2>
          <p className={classes.subtitle}>
            {chatMode === 'learn' 
              ? 'I\'ll guide you through concepts and help you learn!' 
              : 'I\'ll help you fix and improve your code!'
            }
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={clearChat}
            className={`btn ${classes.buttonSecondary}`}
            title="Clear chat messages"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear
          </button>
          <button
            onClick={handleResetChat}
            className={`btn ${classes.buttonSecondary}`}
            title="Reset chat context and start fresh"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset
          </button>
        </div>
      </div>

      {/* Chat Mode Selector */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <p className={`text-sm ${classes.subtitle}`}>Chat mode:</p>
          <div className="flex gap-1">
            {[
              { key: 'fix', label: 'Fix Code', icon: '🔧' },
              { key: 'learn', label: 'Learn', icon: '📚' }
            ].map((mode) => (
              <button
                key={mode.key}
                onClick={() => setChatMode(mode.key)}
                className={`px-3 py-1 text-sm rounded transition-colors flex items-center gap-1 ${
                  chatMode === mode.key
                    ? classes.modeButton.active
                    : classes.modeButton.inactive
                }`}
                title={`Switch to ${mode.label} mode`}
              >
                <span>{mode.icon}</span>
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <div className={`rounded-lg p-4 mb-6 h-[600px] overflow-y-auto shadow-sm border-2 ${classes.chatContainer} bg-gradient-to-br ${theme === 'dark' ? 'from-darkBg-700/80 to-darkBg-800/40' : 'from-white to-forest-50/30'}`}>
        {chatMessages.length === 0 ? (
          <div className="text-center py-8">
            <div className={`w-16 h-16 ${theme === 'dark' ? 'bg-darkBg-600' : 'bg-forest-100'} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <svg className={`w-8 h-8 ${classes.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className={`text-lg font-medium mb-2 ${classes.title}`}>Start a conversation</h3>
            <p className={classes.subtitle}>
              {chatMode === 'learn' 
                ? 'Ask me about programming concepts and I\'ll guide you through learning them!' 
                : 'Ask me anything about your code and I\'ll help you fix and improve it!'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {chatMessages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.type === 'user'
                      ? classes.messageUser
                      : message.type === 'error'
                      ? classes.messageError
                      : classes.messageAssistant
                  }`}
                >
                  {message.type === 'user' ? (
                    <div className="text-white">
                      {message.content}
                    </div>
                  ) : (
                    <div className={theme === 'dark' ? 'text-white' : 'text-bark-800'}>
                      <MarkdownMessage content={message.content} />
                    </div>
                  )}
                  <p className="text-xs opacity-70 mt-2">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className={`${classes.messageAssistant} rounded-lg p-3`}>
                  <div className="flex items-center gap-2">
                    <div className={`animate-spin w-4 h-4 border-2 ${theme === 'dark' ? 'border-darkBlue-400' : 'border-forest-400'} border-t-transparent rounded-full`}></div>
                    <span>Birb is thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Visual separator */}
      <div className={`h-px mb-4 ${theme === 'dark' ? 'bg-gradient-to-r from-transparent via-darkBlue-500/30 to-transparent' : 'bg-gradient-to-r from-transparent via-forest-300/50 to-transparent'}`}></div>

      {/* Input Area */}
      <div className={`flex gap-3 p-4 ${theme === 'dark' ? 'bg-darkBg-600/80 border-t-2 border-darkBlue-500/40' : 'bg-forest-50/80 border-t-2 border-forest-300/60'} rounded-lg shadow-inner ${theme === 'dark' ? 'shadow-darkBlue-900/20' : 'shadow-forest-900/10'}`} ref={inputRef}>
        <div className="flex-1">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={chatMode === 'learn' 
              ? "Ask me about programming concepts..." 
              : "Ask me anything about your code..."
            }
            className={`w-full ${classes.input} resize-none h-12 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-offset-2 ${theme === 'dark' ? 'focus:ring-darkBlue-500 focus:ring-offset-darkBg-900' : 'focus:ring-forest-500 focus:ring-offset-white'}`}
            rows={1}
            disabled={isLoading}
          />
        </div>
        <button
          onClick={handleSendMessage}
          disabled={!inputMessage.trim() || isLoading}
          className={`btn ${classes.button} disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          Send
        </button>
      </div>
    </div>
  );
}
