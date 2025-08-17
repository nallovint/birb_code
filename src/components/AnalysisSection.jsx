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
    { id: 'issues', label: 'Issues', icon: '🐛' }
  ];

  const renderSummary = () => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-forest-50 rounded-lg p-4 border border-forest-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-forest-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-bark-600">Total Files</p>
              <p className="text-xl font-bold text-bark-900">{analysis.summary?.totalFiles || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-forest-50 rounded-lg p-4 border border-forest-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-moss-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-bark-600">Directories</p>
              <p className="text-xl font-bold text-bark-900">{analysis.summary?.totalDirectories || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-forest-50 rounded-lg p-4 border border-forest-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-bark-600">Languages</p>
              <p className="text-xl font-bold text-bark-900">{analysis.summary?.languages?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-forest-50 rounded-lg p-4 border border-forest-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-bark-600">Issues</p>
              <p className="text-xl font-bold text-bark-900">{analysis.summary?.suggestionsCount || 0}</p>
            </div>
          </div>
        </div>
      </div>
  );

  const renderFileStructure = () => (
    <div className="bg-forest-50 rounded-lg p-4 max-h-96 overflow-y-auto border border-forest-200">
      <div className="space-y-2">
        {analysis.fileStructure?.slice(0, 50).map((item, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <span className="text-bark-600">
              {item.type === 'directory' ? '📁' : '📄'}
            </span>
            <span className="text-bark-900 font-mono">{item.path}</span>
          </div>
        ))}
        {analysis.fileStructure?.length > 50 && (
          <p className="text-bark-600 text-sm italic">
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
          <h3 className="text-lg font-medium text-bark-900">
            Issues ({allIssues.length})
          </h3>
                      <button
              onClick={toggleAllIssues}
              className="text-sm text-forest-400 hover:text-forest-300 transition-colors flex items-center gap-1"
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
              <div key={index} className={`bg-white rounded-lg border-l-4 ${isSuggestion ? 'border-moss-500' : 'border-red-500'} overflow-hidden shadow-sm`}>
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
                  className="w-full p-4 text-left hover:bg-forest-50 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`w-6 h-6 ${isSuggestion ? 'bg-moss-500' : 'bg-red-500'} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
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
                          <h4 className="font-medium text-bark-900">{issue.type}</h4>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            (issue.severity || issue.priority) === 'high' ? 'bg-red-100 text-red-800' :
                            (issue.severity || issue.priority) === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {issue.severity || issue.priority || 'info'}
                          </span>
                        </div>
                        <p className="text-bark-600 text-sm overflow-hidden" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{issue.description}</p>
                        {issue.file && (
                          <p className="text-forest-600 text-xs mt-1 font-mono">{issue.file}</p>
                        )}
                      </div>
                    </div>
                    {/* Expand/Collapse Icon */}
                    <div className="ml-4 flex-shrink-0">
                      <svg 
                        className={`w-5 h-5 text-bark-500 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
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
                  <div className="px-4 pb-4 border-t border-forest-200">
                    <div className="pt-4">
                      <h5 className="font-medium text-bark-900 mb-2">Problem</h5>
                      <p className="text-bark-600 text-sm leading-relaxed mb-4">{issue.description}</p>
                      
                      {issue.file && (
                        <div className="mb-3">
                          <h5 className="font-medium text-bark-900 mb-1">File</h5>
                          <p className="text-forest-600 text-sm font-mono bg-forest-100 px-2 py-1 rounded">{issue.file}</p>
                        </div>
                      )}
                      
                      {issue.line && (
                        <div className="mb-3">
                          <h5 className="font-medium text-bark-900 mb-1">Line</h5>
                          <p className="text-bark-600 text-sm">{issue.line}</p>
                        </div>
                      )}
                      
                      {(issue.impact || issue.severity || issue.priority) && (
                        <div className="mb-3">
                          <h5 className="font-medium text-bark-900 mb-1">Impact</h5>
                          <p className="text-bark-600 text-sm">{issue.impact || `${issue.severity || issue.priority} priority issue`}</p>
                        </div>
                      )}
                      
                      {issue.recommendedFix && (
                        <div className="mt-6 p-4 bg-forest-50 rounded-lg border border-forest-200">
                          <h5 className="font-medium text-bark-900 mb-3 flex items-center gap-2">
                            <svg className="w-4 h-4 text-moss-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Recommended Fix
                          </h5>
                          <p className="text-bark-600 text-sm mb-4">{issue.recommendedFix.description}</p>
                          
                          {issue.recommendedFix.codeExample && (
                            <div className="mb-4">
                              <h6 className="font-medium text-bark-900 mb-2">Code Example</h6>
                              <pre className="bg-bark-800 border border-bark-600 rounded-lg p-4 overflow-x-auto my-4 text-sm">
                                <code 
                                  className={`language-${language}`}
                                  dangerouslySetInnerHTML={{ __html: highlightCode(issue.recommendedFix.codeExample, language) }}
                                />
                              </pre>
                            </div>
                          )}
                          
                          {issue.recommendedFix.implementation && (
                            <div>
                              <h6 className="font-medium text-bark-900 mb-2">Implementation Steps</h6>
                              <p className="text-bark-600 text-sm">{issue.recommendedFix.implementation}</p>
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
          <h2 className="text-2xl font-bold text-bark-900 mb-2">Code Analysis</h2>
          <p className="text-bark-600">Detailed analysis of your codebase</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-forest-200 mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-forest-600 border-b-2 border-forest-600'
                : 'text-bark-500 hover:text-bark-700'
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
