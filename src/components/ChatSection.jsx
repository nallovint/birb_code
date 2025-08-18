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
  const [conversationContext, setConversationContext] = useState('general');
  const [showContextSelector, setShowContextSelector] = useState(false);
  const [chatMode, setChatMode] = useState('assistant'); // assistant, mentor, pair-programmer, code-reviewer
  const [conversationSummary, setConversationSummary] = useState('');
  const [showSummary, setShowSummary] = useState(false);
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
      
      // Prepare context information to send with the message
      const contextInfo = {
        chatMode,
        conversationContext,
        conversationSummary: conversationSummary || 'New conversation',
        recentMessages: chatMessages.slice(-3).map(m => ({
          type: m.type,
          content: m.content.substring(0, 200) // Limit content length
        }))
      };

      socket.emit('chat-message', {
        message: inputMessage,
        sessionId: currentSession?.sessionId,
        messageType: messageType,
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
    setConversationContext('general');
    setChatMode('assistant');
    setConversationSummary('');
  };

  // Generate conversation summary
  const generateConversationSummary = (messages) => {
    if (messages.length === 0) return '';
    
    const userMessages = messages.filter(m => m.type === 'user').map(m => m.content);
    const assistantMessages = messages.filter(m => m.type === 'assistant').map(m => m.content);
    
    // Extract key topics and themes
    const allText = messages.map(m => m.content.toLowerCase()).join(' ');
    const topics = [];
    
    if (allText.includes('react') || allText.includes('component')) topics.push('React/Components');
    if (allText.includes('function') || allText.includes('method')) topics.push('Functions/Methods');
    if (allText.includes('error') || allText.includes('bug')) topics.push('Debugging/Errors');
    if (allText.includes('performance') || allText.includes('optimize')) topics.push('Performance');
    if (allText.includes('test') || allText.includes('testing')) topics.push('Testing');
    if (allText.includes('deploy') || allText.includes('hosting')) topics.push('Deployment');
    if (allText.includes('architecture') || allText.includes('structure')) topics.push('Architecture');
    if (allText.includes('security') || allText.includes('vulnerability')) topics.push('Security');
    
    // Create a summary based on conversation length
    let summary = '';
    if (messages.length <= 4) {
      summary = `Brief conversation about ${topics.length > 0 ? topics.join(', ') : 'code'}.`;
    } else if (messages.length <= 10) {
      const recentTopics = userMessages.slice(-3).join(' ').toLowerCase();
      summary = `Ongoing discussion about ${topics.length > 0 ? topics.join(', ') : 'code'}. Recent focus: ${recentTopics.substring(0, 100)}...`;
    } else {
      const keyPoints = userMessages.slice(-5).map(msg => msg.substring(0, 50)).join('; ');
      summary = `Extended conversation about ${topics.length > 0 ? topics.join(', ') : 'code'}. Key recent points: ${keyPoints}...`;
    }
    
    return summary;
  };

  // Update summary when messages change
  useEffect(() => {
    if (chatMessages.length > 0) {
      const summary = generateConversationSummary(chatMessages);
      setConversationSummary(summary);
    }
  }, [chatMessages]);

  // Calculate conversation statistics
  const conversationStats = {
    totalMessages: chatMessages.length,
    userMessages: chatMessages.filter(m => m.type === 'user').length,
    assistantMessages: chatMessages.filter(m => m.type === 'assistant').length,
    averageResponseTime: chatMessages.length > 1 ? 
      Math.round((new Date(chatMessages[chatMessages.length - 1]?.timestamp) - new Date(chatMessages[0]?.timestamp)) / (chatMessages.length * 1000)) : 0
  };

  // Get chat mode description
  const getChatModeDescription = () => {
    const descriptions = {
      'assistant': 'I\'m here to help with any questions about your code!',
      'mentor': 'I\'ll guide you through concepts and help you learn!',
      'pair-programmer': 'Let\'s code together and solve problems as a team!',
      'code-reviewer': 'I\'ll review your code and provide detailed feedback!'
    };
    return descriptions[chatMode] || descriptions.assistant;
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        icon: 'text-darkBlue-400',
        chatContainer: 'bg-darkBg-700 border-darkBlue-600',
        messageUser: 'bg-darkBlue-600 text-white',
        messageAssistant: 'bg-darkBg-600 text-white border-darkBlue-500',
        messageError: 'bg-red-600 text-white',
        suggestionButton: 'bg-darkBg-600 text-darkBlue-200 border-darkBlue-500 hover:bg-darkBg-500 hover:text-darkBlue-100',
                 input: 'bg-darkBg-600 border-darkBlue-500 text-white placeholder-darkBlue-400',
         prose: {
           headings: 'prose-headings:text-white',
           paragraphs: 'prose-p:text-white',
           strong: 'prose-strong:text-white',
           emphasis: 'prose-em:text-darkBlue-200',
           code: 'prose-code:text-white',
           pre: 'prose-pre:bg-darkBg-800 prose-pre:border-darkBlue-600 prose-pre:text-white',
           blockquote: 'prose-blockquote:border-darkBlue-500 prose-blockquote:text-darkBlue-200',
           links: 'prose-a:text-darkBlue-400 prose-a:hover:text-darkBlue-300'
         }
      };
    } else {
      return {
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        icon: 'text-forest-600',
        chatContainer: 'bg-white border-forest-200 shadow-sm',
         messageUser: 'bg-forest-600 text-white',
         messageAssistant: 'bg-forest-50 text-bark-800 border-forest-200 shadow-sm',
        messageError: 'bg-red-600 text-white',
        suggestionButton: 'bg-forest-100 text-bark-700 border-forest-200 hover:bg-forest-200 hover:text-bark-800',
        input: 'bg-white border-forest-300 text-bark-900 placeholder-bark-500 shadow-sm',
        prose: {
          headings: 'prose-headings:text-bark-900',
          paragraphs: 'prose-p:text-bark-800',
          strong: 'prose-strong:text-bark-900',
          emphasis: 'prose-em:text-bark-700',
          code: 'prose-code:text-bark-800',
          pre: 'prose-pre:bg-bark-800 prose-pre:border-bark-600 prose-pre:text-bark-100',
          blockquote: 'prose-blockquote:border-forest-400 prose-blockquote:text-bark-700',
          links: 'prose-a:text-forest-600 prose-a:hover:text-forest-700'
        }
      };
    }
  };

  const classes = getThemeClasses();

  // Dynamic suggestion sets based on conversation context
  const suggestionSets = {
    general: [
      "What are the main issues in my code?",
      "How can I improve the performance?",
      "Suggest some refactoring improvements",
      "Are there any security vulnerabilities?",
      "What are the best practices for this code?"
    ],
    explanation: [
      "Explain this code to me",
      "How does this function work?",
      "What's the purpose of this component?",
      "Can you help me understand this pattern?",
      "What would you change about this approach?"
    ],
    debugging: [
      "Why is this code not working?",
      "What's causing this error?",
      "How can I debug this issue?",
      "What's wrong with this logic?",
      "Can you help me troubleshoot this?"
    ],
    optimization: [
      "How can I make this faster?",
      "What's the most efficient way to do this?",
      "Are there any performance bottlenecks?",
      "How can I optimize this algorithm?",
      "What's the best approach for this?"
    ],
    learning: [
      "Teach me about this concept",
      "What should I learn next?",
      "Can you explain this pattern?",
      "What are the fundamentals here?",
      "How does this technology work?"
    ],
    creative: [
      "What's a cool way to solve this?",
      "Show me some creative approaches",
      "What would be the most elegant solution?",
      "How could I make this more interesting?",
      "What's a fun way to implement this?"
    ],
    architecture: [
      "How should I structure this project?",
      "What's the best architecture for this?",
      "How can I organize this code better?",
      "What design patterns would work here?",
      "How should I break this into modules?"
    ],
    testing: [
      "How should I test this code?",
      "What test cases should I write?",
      "How can I make this more testable?",
      "What edge cases should I consider?",
      "How do I mock this dependency?"
    ],
    deployment: [
      "How should I deploy this?",
      "What's the best hosting option?",
      "How can I optimize for production?",
      "What environment variables do I need?",
      "How do I set up CI/CD for this?"
    ]
  };

  // Function to detect conversation context based on recent messages
  const detectConversationContext = (messages) => {
    if (messages.length === 0) return 'general';
    
    const recentMessages = messages.slice(-3); // Look at last 3 messages
    const allText = recentMessages.map(m => m.content.toLowerCase()).join(' ');
    
    if (allText.includes('explain') || allText.includes('how does') || allText.includes('what is') || allText.includes('understand')) {
      return 'explanation';
    } else if (allText.includes('error') || allText.includes('bug') || allText.includes('not working') || allText.includes('debug')) {
      return 'debugging';
    } else if (allText.includes('performance') || allText.includes('optimize') || allText.includes('faster') || allText.includes('efficient')) {
      return 'optimization';
    } else if (allText.includes('learn') || allText.includes('teach') || allText.includes('concept') || allText.includes('fundamental')) {
      return 'learning';
    } else if (allText.includes('creative') || allText.includes('cool') || allText.includes('elegant') || allText.includes('fun') || allText.includes('interesting')) {
      return 'creative';
    } else if (allText.includes('architecture') || allText.includes('structure') || allText.includes('organize') || allText.includes('design pattern') || allText.includes('module')) {
      return 'architecture';
    } else if (allText.includes('test') || allText.includes('testing') || allText.includes('mock') || allText.includes('edge case')) {
      return 'testing';
    } else if (allText.includes('deploy') || allText.includes('hosting') || allText.includes('production') || allText.includes('ci/cd') || allText.includes('environment')) {
      return 'deployment';
    }
    
    return 'general';
  };

  // Update context when messages change
  useEffect(() => {
    const newContext = detectConversationContext(chatMessages);
    setConversationContext(newContext);
  }, [chatMessages]);

  const quickSuggestions = suggestionSets[conversationContext] || suggestionSets.general;

  const MarkdownMessage = ({ content }) => {
    return (
      <div className={`prose max-w-none prose-sm ${classes.prose.headings} ${classes.prose.paragraphs} ${classes.prose.strong} ${classes.prose.emphasis} ${classes.prose.code} ${classes.prose.pre} ${classes.prose.blockquote} ${classes.prose.links} ${theme === 'dark' ? 'prose-invert' : ''}`}>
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
                 <pre className={`${theme === 'dark' ? 'bg-darkBg-800 border-darkBlue-600' : 'bg-bark-800 border-bark-600'} border rounded-lg p-4 overflow-x-auto my-4 text-sm`}>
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
              <code className={`${theme === 'dark' ? 'bg-darkBg-600 text-darkBlue-200' : 'bg-forest-100 text-bark-800'} px-1 py-0.5 rounded text-sm font-mono`} {...props}>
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
              className={`${theme === 'dark' ? 'text-darkBlue-400 hover:text-darkBlue-300' : 'text-forest-600 hover:text-forest-700'} underline`}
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
            <blockquote className={`border-l-4 ${theme === 'dark' ? 'border-darkBlue-500 text-darkBlue-300' : 'border-forest-400 text-bark-700'} pl-4 italic`} {...props}>
              {children}
            </blockquote>
          ),
          // Custom styling for tables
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
    <div className={`card mb-8 ${theme === 'dark' ? 'bg-darkBg-800/50 border-darkBlue-600/50' : 'bg-white/90 border-forest-200/80'} backdrop-blur-sm`}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className={`text-2xl font-bold mb-2 flex items-center gap-2 ${classes.title}`}>
            <svg className={`w-6 h-6 ${classes.icon}`} fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            Chat with Birb
          </h2>
                     <p className={classes.subtitle}>{getChatModeDescription()}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={clearChat}
            className="btn btn-secondary"
            title="Clear chat messages"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear
          </button>
          <button
            onClick={handleResetChat}
            className="btn btn-secondary"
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
             {['assistant', 'mentor', 'pair-programmer', 'code-reviewer'].map((mode) => (
               <button
                 key={mode}
                 onClick={() => setChatMode(mode)}
                 className={`px-2 py-1 text-xs rounded transition-colors ${
                   chatMode === mode
                     ? `${theme === 'dark' ? 'bg-darkBlue-600 text-white' : 'bg-forest-600 text-white'}`
                     : `${classes.suggestionButton}`
                 }`}
                 title={`Switch to ${mode.replace('-', ' ')} mode`}
               >
                 {mode.replace('-', ' ')}
               </button>
             ))}
           </div>
         </div>
       </div>

       {/* Quick Suggestions */}
       <div className="mb-6">
         <div className="flex items-center justify-between mb-3">
           <p className={`text-sm ${classes.subtitle}`}>Quick suggestions:</p>
           <div className="flex items-center gap-2">
             {conversationContext !== 'general' && (
               <span className={`text-xs px-2 py-1 rounded-full ${theme === 'dark' ? 'bg-darkBlue-600/30 text-darkBlue-300' : 'bg-forest-200/50 text-bark-600'}`}>
                 {conversationContext.charAt(0).toUpperCase() + conversationContext.slice(1)} mode
               </span>
             )}
             <button
               onClick={() => setShowContextSelector(!showContextSelector)}
               className={`text-xs px-2 py-1 rounded border ${classes.suggestionButton}`}
               title="Change conversation context"
             >
               {showContextSelector ? 'Hide' : 'Change'} Context
             </button>
           </div>
         </div>
                 {/* Context Selector Dropdown */}
         {showContextSelector && (
           <div className="mb-4 p-3 rounded-lg border-2 border-dashed border-opacity-50 ${theme === 'dark' ? 'border-darkBlue-500/30 bg-darkBg-700/50' : 'border-forest-300/50 bg-forest-50/50'}">
             <p className={`text-xs ${classes.subtitle} mb-2`}>Choose conversation context:</p>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
               {Object.keys(suggestionSets).map((context) => (
                 <button
                   key={context}
                   onClick={() => {
                     setConversationContext(context);
                     setShowContextSelector(false);
                   }}
                   className={`px-2 py-1 text-xs rounded transition-colors border ${
                     conversationContext === context
                       ? `${theme === 'dark' ? 'bg-darkBlue-600 text-white' : 'bg-forest-600 text-white'}`
                       : `${classes.suggestionButton}`
                   }`}
                 >
                   {context.charAt(0).toUpperCase() + context.slice(1)}
                 </button>
               ))}
             </div>
           </div>
         )}
         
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
               className={`px-3 py-1 text-sm rounded-lg transition-colors border ${classes.suggestionButton}`}
             >
               {suggestion}
             </button>
           ))}
                  </div>
       </div>

       {/* Conversation Stats */}
       {chatMessages.length > 0 && (
         <div className={`mb-4 p-3 rounded-lg ${theme === 'dark' ? 'bg-darkBg-700/50 border-darkBlue-500/30' : 'bg-forest-50/50 border-forest-300/30'} border`}>
           <div className="flex items-center justify-between text-xs mb-2">
             <div className="flex gap-4">
               <span className={classes.subtitle}>
                 Messages: {conversationStats.totalMessages}
               </span>
               <span className={classes.subtitle}>
                 You: {conversationStats.userMessages}
               </span>
               <span className={classes.subtitle}>
                 Birb: {conversationStats.assistantMessages}
               </span>
             </div>
             <div className="flex items-center gap-2">
               <span className={classes.subtitle}>Mode:</span>
               <span className={`px-2 py-1 rounded-full text-xs ${theme === 'dark' ? 'bg-darkBlue-600/30 text-darkBlue-300' : 'bg-forest-200/50 text-bark-600'}`}>
                 {chatMode.replace('-', ' ')}
               </span>
             </div>
           </div>
           
                          {/* Conversation Summary */}
               {conversationSummary && (
                 <div className="border-t pt-2 mt-2">
                   <div className="flex items-center justify-between mb-1">
                     <div className="flex items-center gap-2">
                       <span className={`text-xs font-medium ${classes.subtitle}`}>Conversation Summary:</span>
                       <span className={`w-2 h-2 rounded-full ${theme === 'dark' ? 'bg-green-400' : 'bg-green-500'}`} title="Context maintained"></span>
                     </div>
                     <div className="flex items-center gap-1">
                       <button
                         onClick={() => {
                           const newSummary = generateConversationSummary(chatMessages);
                           setConversationSummary(newSummary);
                         }}
                         className={`text-xs px-2 py-1 rounded ${classes.suggestionButton}`}
                         title="Refresh summary"
                       >
                         <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                         </svg>
                       </button>
                       <button
                         onClick={() => setShowSummary(!showSummary)}
                         className={`text-xs px-2 py-1 rounded ${classes.suggestionButton}`}
                         title={showSummary ? 'Hide summary' : 'Show summary'}
                       >
                         {showSummary ? 'Hide' : 'Show'}
                       </button>
                     </div>
                   </div>
                   {showSummary && (
                     <div>
                       <p className={`text-xs ${classes.subtitle} leading-relaxed mb-2`}>
                         {conversationSummary}
                       </p>
                       <div className="flex items-center gap-2 text-xs opacity-70">
                         <span className={classes.subtitle}>Context sent with each message</span>
                         <span className={`px-1 py-0.5 rounded text-xs ${theme === 'dark' ? 'bg-darkBlue-600/30 text-darkBlue-300' : 'bg-forest-200/50 text-bark-600'}`}>
                           {chatMessages.length} messages
                         </span>
                       </div>
                     </div>
                   )}
                 </div>
               )}
         </div>
       )}

       {/* Chat Messages */}
      <div className={`${classes.chatContainer} rounded-lg p-4 mb-6 h-[600px] overflow-y-auto shadow-sm border-2 ${theme === 'dark' ? 'border-darkBlue-500/30' : 'border-forest-300/50'} bg-gradient-to-br ${theme === 'dark' ? 'from-darkBg-700/80 to-darkBg-800/40' : 'from-white to-forest-50/30'}`}>
        {chatMessages.length === 0 ? (
          <div className="text-center py-8">
            <div className={`w-16 h-16 ${theme === 'dark' ? 'bg-darkBg-600' : 'bg-forest-100'} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <svg className={`w-8 h-8 ${classes.icon}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <h3 className={`text-lg font-medium mb-2 ${classes.title}`}>Start a conversation</h3>
            <p className={classes.subtitle}>Ask me anything about your code to get started</p>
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
            placeholder="Ask me anything about your code..."
            className={`w-full ${classes.input} resize-none h-12 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-offset-2 ${theme === 'dark' ? 'focus:ring-darkBlue-500 focus:ring-offset-darkBg-900' : 'focus:ring-forest-500 focus:ring-offset-white'}`}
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
