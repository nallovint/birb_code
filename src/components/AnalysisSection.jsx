import React, { useState } from 'react';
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

export default function AnalysisSection() {
  const { analysis } = useApp();
  const [activeTab, setActiveTab] = useState('summary');
  const [expandedIssues, setExpandedIssues] = useState(new Set());

  const toggleAllIssues = () => {
    const allIssues = [...(analysis.issues || []), ...(analysis.suggestions || [])];
    if (expandedIssues.size === allIssues.length) {
      setExpandedIssues(new Set());
    } else {
      const allIndices = new Set(Array.from({ length: allIssues.length }, (_, i) => i));
      setExpandedIssues(allIndices);
    }
  };

  if (!analysis) return null;

  const tabs = [
    { id: 'summary', label: 'Summary', icon: '📊' },
    { id: 'structure', label: 'File Structure', icon: '📁' },
    { id: 'issues', label: 'Issues', icon: '⚠️' }
  ];

  const renderSummary = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-dark-700 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-dark-400">Total Files</p>
            <p className="text-xl font-bold text-white">{analysis.summary?.totalFiles || 0}</p>
          </div>
        </div>
      </div>

      <div className="bg-dark-700 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-dark-400">Directories</p>
            <p className="text-xl font-bold text-white">{analysis.summary?.totalDirectories || 0}</p>
          </div>
        </div>
      </div>

      <div className="bg-dark-700 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17v4a2 2 0 002 2h4M15 7l3-3m0 0h-3m3 0v3" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-dark-400">Languages</p>
            <p className="text-xl font-bold text-white">{analysis.summary?.languages?.length || 0}</p>
          </div>
        </div>
      </div>

      <div className="bg-dark-700 rounded-lg p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <div>
            <p className="text-sm text-dark-400">Issues</p>
            <p className="text-xl font-bold text-white">{analysis.summary?.suggestionsCount || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderFileStructure = () => (
    <div className="bg-dark-700 rounded-lg p-4 max-h-96 overflow-y-auto">
      <div className="space-y-2">
        {analysis.fileStructure?.slice(0, 50).map((item, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-dark-400">
              {item.type === 'directory' ? '📁' : '📄'}
            </span>
            <span className="text-white font-mono">{item.path}</span>
          </div>
        ))}
        {analysis.fileStructure?.length > 50 && (
          <p className="text-dark-400 text-sm italic">
            ... and {analysis.fileStructure.length - 50} more files
          </p>
        )}
      </div>
    </div>
  );

  const renderIssues = () => {
    // Combine issues and suggestions into a single list
    const allIssues = [...(analysis.issues || []), ...(analysis.suggestions || [])];
    
    const highlightCode = (code, language = 'javascript') => {
      if (!code) return '';
      try {
        return Prism.highlight(code, Prism.languages[language] || Prism.languages.plaintext, language);
      } catch (error) {
        return code;
      }
    };

    const getLanguageFromFile = (filePath) => {
      if (!filePath) return 'javascript';
      const extension = filePath.split('.').pop();
      const languageMap = {
        'js': 'javascript',
        'jsx': 'jsx',
        'ts': 'typescript',
        'tsx': 'tsx',
        'py': 'python',
        'go': 'go',
        'json': 'json',
        'md': 'markdown',
        'html': 'html',
        'css': 'css',
        'sh': 'bash'
      };
      return languageMap[extension] || 'javascript';
    };

    return (
      <div>
        {/* Header with Expand All button */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-white">
            Issues ({allIssues.length})
          </h3>
          <button
            onClick={toggleAllIssues}
            className="text-sm text-primary-400 hover:text-primary-300 transition-colors flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            {expandedIssues.size === allIssues.length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
        
        <div className="space-y-4">
          {allIssues.map((issue, index) => {
            const isExpanded = expandedIssues.has(index);
            const isSuggestion = index >= (analysis.issues?.length || 0);
            const language = getLanguageFromFile(issue.file);
            
            return (
              <div key={index} className={`bg-dark-700 rounded-lg border-l-4 ${isSuggestion ? 'border-green-500' : 'border-red-500'} overflow-hidden`}>
                {/* Header - Always visible */}
                <button
                  onClick={() => {
                    const newExpanded = new Set(expandedIssues);
                    if (isExpanded) {
                      newExpanded.delete(index);
                    } else {
                      newExpanded.add(index);
                    }
                    setExpandedIssues(newExpanded);
                  }}
                  className="w-full p-4 text-left hover:bg-dark-600 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`w-6 h-6 ${isSuggestion ? 'bg-green-500' : 'bg-red-500'} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        {isSuggestion ? (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                          </svg>
                        ) : (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                          </svg>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-white">{issue.type}</h4>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            (issue.severity || issue.priority) === 'high' ? 'bg-red-100 text-red-800' :
                            (issue.severity || issue.priority) === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {issue.severity || issue.priority || 'info'}
                          </span>
                        </div>
                        <p className="text-dark-300 text-sm overflow-hidden" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{issue.description}</p>
                        {issue.file && (
                          <p className="text-primary-400 text-xs mt-1 font-mono">{issue.file}</p>
                        )}
                      </div>
                    </div>
                    {/* Expand/Collapse Icon */}
                    <div className="ml-4 flex-shrink-0">
                      <svg 
                        className={`w-5 h-5 text-dark-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </button>
                
                {/* Expandable Content */}
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-dark-600">
                    <div className="pt-4">
                      <h5 className="font-medium text-white mb-2">Problem</h5>
                      <p className="text-dark-300 text-sm leading-relaxed mb-4">{issue.description}</p>
                      
                      {issue.file && (
                        <div className="mb-3">
                          <h5 className="font-medium text-white mb-1">File</h5>
                          <p className="text-primary-400 text-sm font-mono bg-dark-800 px-2 py-1 rounded">{issue.file}</p>
                        </div>
                      )}
                      
                      {issue.line && (
                        <div className="mb-3">
                          <h5 className="font-medium text-white mb-1">Line</h5>
                          <p className="text-dark-300 text-sm">{issue.line}</p>
                        </div>
                      )}
                      
                      {(issue.impact || issue.severity || issue.priority) && (
                        <div className="mb-3">
                          <h5 className="font-medium text-white mb-1">Impact</h5>
                          <p className="text-dark-300 text-sm">{issue.impact || `${issue.severity || issue.priority} priority issue`}</p>
                        </div>
                      )}
                      
                      {issue.recommendedFix && (
                        <div className="mt-6 p-4 bg-dark-800 rounded-lg border border-dark-600">
                          <h5 className="font-medium text-white mb-3 flex items-center gap-2">
                            <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Recommended Fix
                          </h5>
                          <p className="text-dark-300 text-sm mb-4">{issue.recommendedFix.description}</p>
                          
                          {issue.recommendedFix.codeExample && (
                            <div className="mb-4">
                              <h6 className="font-medium text-white mb-2">Code Example</h6>
                              <pre className="bg-dark-900 border border-dark-600 rounded-lg p-4 overflow-x-auto">
                                <code 
                                  className={`text-sm language-${language}`}
                                  dangerouslySetInnerHTML={{ __html: highlightCode(issue.recommendedFix.codeExample, language) }}
                                />
                              </pre>
                            </div>
                          )}
                          
                          {issue.recommendedFix.implementation && (
                            <div>
                              <h6 className="font-medium text-white mb-2">Implementation Steps</h6>
                              <p className="text-dark-300 text-sm">{issue.recommendedFix.implementation}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };



  const renderContent = () => {
    switch (activeTab) {
      case 'summary':
        return renderSummary();
      case 'structure':
        return renderFileStructure();
      case 'issues':
        return renderIssues();
      default:
        return renderSummary();
    }
  };

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Code Analysis</h2>
          <p className="text-dark-400">Detailed analysis of your codebase</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-dark-600 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-primary-400 border-b-2 border-primary-400'
                : 'text-dark-400 hover:text-dark-200'
            }`}
          >
            <span className="mr-2">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="animate-fade-in w-full">
        {renderContent()}
      </div>
    </div>
  );
}
