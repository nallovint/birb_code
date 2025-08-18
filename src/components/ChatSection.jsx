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
        console.log('Response content:', data.response);
        console.log('Contains code blocks:', data.response.includes('```'));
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

  const handleSendMessage = async (messageType = 'fix') => {
    if (!inputMessage.trim() || isLoading) return;

    console.log('Sending message:', { inputMessage, currentSession, socket: !!socket, messageType });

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
        sessionId: currentSession?.sessionId,
        messageType: messageType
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
      <div className="prose max-w-none prose-sm prose-headings:text-bark-900 prose-p:text-bark-800 prose-strong:text-bark-900 prose-em:text-bark-700 prose-code:text-bark-800 prose-pre:bg-bark-800 prose-pre:border prose-pre:border-bark-600 prose-pre:text-bark-100 prose-blockquote:border-forest-400 prose-blockquote:text-bark-700 prose-a:text-forest-600 prose-a:hover:text-forest-700">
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
                <pre className="bg-bark-800 border border-bark-600 rounded-lg p-4 overflow-x-auto my-4 text-sm">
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
              <code className="bg-forest-100 px-1 py-0.5 rounded text-sm font-mono text-bark-800" {...props}>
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
              className="text-forest-600 hover:text-forest-700 underline"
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
            <blockquote className="border-l-4 border-forest-400 pl-4 italic text-bark-700" {...props}>
              {children}
            </blockquote>
          ),
          // Custom styling for tables
          table: ({ children, ...props }) => (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-forest-200" {...props}>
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
          <h2 className="text-2xl font-bold text-bark-900 mb-2 flex items-center gap-2">
            <svg className="w-6 h-6 text-forest-600" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            Chat with Birb
          </h2>
          <p className="text-bark-600">Ask questions about your code and get intelligent responses</p>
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
        <p className="text-sm text-bark-600 mb-3">Quick suggestions:</p>
        <div className="flex flex-wrap gap-2">
          {quickSuggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => {
                setInputMessage(suggestion);
                // Scroll to input area after a short delay to ensure state update
                setTimeout(() => {
                  inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 100);
              }}
              className="px-3 py-1 bg-forest-100 text-bark-700 text-sm rounded-lg hover:bg-forest-200 hover:text-bark-800 transition-colors border border-forest-200"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="bg-white rounded-lg p-4 mb-6 h-[600px] overflow-y-auto border border-forest-200 shadow-sm">
        {chatMessages.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-forest-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-forest-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-bark-900 mb-2">Start a conversation</h3>
            <p className="text-bark-600">Ask questions about your code to get started</p>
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
                      ? 'bg-forest-600 text-white'
                      : message.type === 'error'
                      ? 'bg-red-600 text-white'
                      : 'bg-forest-50 text-bark-800 border border-forest-200'
                  }`}
                >
                  {message.type === 'user' ? (
                    <div className="text-white">
                      {message.content}
                    </div>
                  ) : (
                    <div className="text-bark-800">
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
                <div className="bg-forest-50 text-bark-800 rounded-lg p-3 border border-forest-200">
                  <div className="flex items-center gap-2">
                    <div className="animate-spin w-4 h-4 border-2 border-forest-400 border-t-transparent rounded-full"></div>
                    <span>Birb is thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex gap-3" ref={inputRef}>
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
          onClick={() => handleSendMessage('learn')}
          disabled={!inputMessage.trim() || isLoading}
          className="btn bg-moss-600 hover:bg-moss-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          Learn
        </button>
        <button
          onClick={() => handleSendMessage('fix')}
          disabled={!inputMessage.trim() || isLoading}
          className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          Fix
        </button>
      </div>
    </div>
  );
}
