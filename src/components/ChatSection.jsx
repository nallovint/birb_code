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
    socket 
  } = useApp();
  
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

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
  }, [socket]); // Remove other dependencies to prevent re-renders

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    console.log('Sending message:', { inputMessage, currentSession, socket: !!socket });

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
      socket.emit('chat-message', {
        message: inputMessage,
        sessionId: currentSession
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

  const quickSuggestions = [
    "What are the main issues in my code?",
    "How can I improve the performance?",
    "Suggest some refactoring improvements",
    "Are there any security vulnerabilities?",
    "What are the best practices for this code?"
  ];

  const MarkdownMessage = ({ content }) => {
    return (
      <div className="prose prose-invert max-w-none prose-sm">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
          // Custom styling for code blocks with syntax highlighting
          code: ({ node, inline, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || '');
            const language = match ? match[1] : '';
            const codeContent = String(children);
            
            // Check if this looks like a filename, module name, or simple reference
            const isSimpleReference = !language && (
              codeContent.includes('.') || // file extensions
              codeContent.includes('/') || // file paths
              codeContent.includes('\\') || // Windows paths
              codeContent.match(/^[a-zA-Z0-9_-]+$/) || // simple identifiers
              codeContent.match(/^[a-zA-Z0-9_.-]+$/) // simple identifiers with dots
            );
            
            if (!inline && !isSimpleReference) {
              // Use Prism.js for syntax highlighting only for actual code
              const highlightedCode = language 
                ? Prism.highlight(codeContent, Prism.languages[language] || Prism.languages.plaintext, language)
                : codeContent;
              
              return (
                <pre className="bg-dark-800 border border-dark-600 rounded-lg p-4 overflow-x-auto my-4 text-sm">
                  <code 
                    className={`language-${language}`}
                    dangerouslySetInnerHTML={{ __html: highlightedCode }}
                    {...props}
                  />
                </pre>
              );
            }
            
            // For inline code or simple references, use inline styling
            return (
              <code className="bg-dark-700 px-1 py-0.5 rounded text-sm font-mono" {...props}>
                {children}
              </code>
            );
          },
          // Override paragraph to handle code blocks properly
          p: ({ children, ...props }) => {
            // Check if any child is a code block (now using pre tags)
            const hasCodeBlock = React.Children.toArray(children).some(
              child => React.isValidElement(child) && child.type === 'pre'
            );
            
            if (hasCodeBlock) {
              // If paragraph contains code blocks, render children directly without p tag
              return <>{children}</>;
            }
            
            return <p className="mb-3 leading-relaxed" {...props}>{children}</p>;
          },
          // Custom styling for links
          a: ({ children, href, ...props }) => (
            <a
              href={href}
              className="text-primary-400 hover:text-primary-300 underline"
              target="_blank"
              rel="noopener noreferrer"
              {...props}
            >
              {children}
            </a>
          ),
          // Custom styling for lists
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
          // Custom styling for blockquotes
          blockquote: ({ children, ...props }) => (
            <blockquote className="border-l-4 border-primary-500 pl-4 italic text-dark-300" {...props}>
              {children}
            </blockquote>
          ),
          // Custom styling for tables
          table: ({ children, ...props }) => (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-dark-600" {...props}>
                {children}
              </table>
            </div>
          ),
          th: ({ children, ...props }) => (
            <th className="border border-dark-600 px-3 py-2 bg-dark-700 font-medium" {...props}>
              {children}
            </th>
          ),
          td: ({ children, ...props }) => (
            <td className="border border-dark-600 px-3 py-2" {...props}>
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
    <div className="card mb-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Chat with AI</h2>
          <p className="text-dark-400">Ask questions about your code and get intelligent responses</p>
        </div>
        <button
          onClick={clearChat}
          className="btn btn-secondary"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Clear Chat
        </button>
      </div>

      {/* Quick Suggestions */}
      <div className="mb-6">
        <p className="text-sm text-dark-400 mb-3">Quick suggestions:</p>
        <div className="flex flex-wrap gap-2">
          {quickSuggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => setInputMessage(suggestion)}
              className="px-3 py-1 bg-dark-700 text-dark-300 text-sm rounded-lg hover:bg-dark-600 hover:text-dark-200 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="bg-dark-700 rounded-lg p-4 mb-6 h-96 overflow-y-auto">
        {chatMessages.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-dark-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-dark-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-white mb-2">Start a conversation</h3>
            <p className="text-dark-400">Ask questions about your code to get started</p>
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
                      ? 'bg-primary-600 text-white'
                      : message.type === 'error'
                      ? 'bg-red-600 text-white'
                      : 'bg-dark-600 text-dark-100'
                  }`}
                >
                  {message.type === 'user' ? (
                    <div className="text-white">
                      {message.content}
                    </div>
                  ) : (
                    <MarkdownMessage content={message.content} />
                  )}
                  <p className="text-xs opacity-70 mt-2">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-dark-600 text-dark-100 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin w-4 h-4 border-2 border-dark-400 border-t-transparent rounded-full"></div>
                    <span>AI is thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex gap-3">
        <div className="flex-1">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask a question about your code..."
            className="input resize-none h-12"
            rows={1}
            disabled={isLoading}
          />
        </div>
        <button
          onClick={handleSendMessage}
          disabled={!inputMessage.trim() || isLoading}
          className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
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
