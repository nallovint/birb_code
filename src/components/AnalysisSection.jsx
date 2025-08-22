import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import FileAnalysisModal from './FileAnalysisModal';
import DependencyGraph from './DependencyGraph';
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
  const { analysis, currentSession, theme } = useApp();
  const sessionId = currentSession?.sessionId;
  const [activeTab, setActiveTab] = useState('summary');
  const [expandedIssues, setExpandedIssues] = useState(new Set());
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [expandedDirectories, setExpandedDirectories] = useState(new Set());
  const [fileAnalysisModal, setFileAnalysisModal] = useState({
    isOpen: false,
    filePath: null
  });

  const toggleAllIssues = () => {
    const allIssues = [...(analysis.issues || []), ...(analysis.suggestions || [])];
    const allCategories = Object.keys(groupedIssues || {});
    
    if (expandedIssues.size === allIssues.length && expandedCategories.size === allCategories.length) {
      // Collapse all
      setExpandedIssues(new Set());
      setExpandedCategories(new Set());
    } else {
      // Expand all categories and issues
      const allIndices = new Set(Array.from({ length: allIssues.length }, (_, i) => i));
      const allCategorySet = new Set(allCategories);
      setExpandedIssues(allIndices);
      setExpandedCategories(allCategorySet);
    }
  };

  if (!analysis) return null;

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        tabActive: 'text-darkBlue-400 border-b-2 border-darkBlue-400',
        tabInactive: 'text-darkBlue-300 hover:text-darkBlue-200',
        tabBorder: 'border-darkBlue-600',
        card: 'bg-darkBg-700 border-darkBlue-600',
        cardTitle: 'text-white',
        cardSubtitle: 'text-darkBlue-300',
        cardValue: 'text-white',
        fileTreeHover: 'hover:bg-darkBg-600',
        fileTreeText: 'text-white',
        fileTreeSubtext: 'text-darkBlue-300',
        issueCard: 'bg-darkBg-700 border-l-4',
        issueHeader: 'hover:bg-darkBg-600',
        issueContent: 'border-t border-darkBlue-600',
        issueItem: 'bg-darkBg-600 border-darkBlue-600',
        issueItemHover: 'hover:bg-darkBg-500',
        issueItemContent: 'border-t border-darkBlue-600',
        codeBlock: 'bg-darkBg-800 border-darkBlue-600',
        expandButton: 'text-darkBlue-300 hover:text-darkBlue-200'
      };
    } else {
      return {
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        tabActive: 'text-forest-600 border-b-2 border-forest-600',
        tabInactive: 'text-bark-500 hover:text-bark-700',
        tabBorder: 'border-forest-200',
        card: 'bg-forest-50 border-forest-200',
        cardTitle: 'text-bark-600',
        cardSubtitle: 'text-bark-600',
        cardValue: 'text-bark-900',
        fileTreeHover: 'hover:bg-forest-100',
        fileTreeText: 'text-bark-900',
        fileTreeSubtext: 'text-bark-600',
        issueCard: 'bg-white border-l-4',
        issueHeader: 'hover:bg-forest-50',
        issueContent: 'border-t border-forest-200',
        issueItem: 'bg-forest-50 border-forest-200',
        issueItemHover: 'hover:bg-forest-100',
        issueItemContent: 'border-t border-forest-200',
        codeBlock: 'bg-bark-800 border-bark-600',
        expandButton: 'text-forest-400 hover:text-forest-300'
      };
    }
  };

  const classes = getThemeClasses();

  // Calculate counts for tabs
  const totalIssues = (analysis.issues?.length || 0) + (analysis.suggestions?.length || 0);
  const totalFiles = analysis.summary?.totalFiles || 0;

  const tabs = [
    { id: 'summary', label: 'Summary', icon: '📊' },
    { id: 'structure', label: `File Structure (${totalFiles})`, icon: '📁' },
    { id: 'dependencies', label: 'Dependencies', icon: '🔗' },
    { id: 'issues', label: `Issues (${totalIssues})`, icon: '🐛' }
  ];

  const renderSummary = () => (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-forest-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Total Files</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>{analysis.summary?.totalFiles || 0}</p>
            </div>
          </div>
        </div>

        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-moss-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Directories</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>{analysis.summary?.totalDirectories || 0}</p>
            </div>
          </div>
        </div>

        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Languages</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>{analysis.summary?.languages?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Issues</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>{analysis.summary?.suggestionsCount || 0}</p>
            </div>
          </div>
        </div>

        {/* New Bug Detection Card */}
        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Bugs & Errors</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>
                {analysis.issues?.filter(issue => 
                  issue.severity === 'error' || 
                  issue.type === 'syntax_error' || 
                  issue.type === 'undefined_variable' ||
                  issue.type === 'json_parse_error' ||
                  issue.type === 'file_analysis_error'
                ).length || 0}
              </p>
            </div>
          </div>
        </div>

        {/* New Warnings Card */}
        <div className={`${classes.card} rounded-lg p-4`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm ${classes.cardTitle}`}>Warnings</p>
              <p className={`text-xl font-bold ${classes.cardValue}`}>
                {analysis.issues?.filter(issue => 
                  issue.severity === 'warning' || 
                  issue.type === 'missing_error_handling' ||
                  issue.type === 'security_risk'
                ).length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>
  );

  // Recursive component to render file tree
  const FileTreeItem = ({ item, level = 0 }) => {
    const isExpanded = expandedDirectories.has(item.path);
    const hasChildren = item.children && item.children.length > 0;
    
    const toggleDirectory = () => {
      const newExpanded = new Set(expandedDirectories);
      if (isExpanded) {
        newExpanded.delete(item.path);
      } else {
        newExpanded.add(item.path);
      }
      setExpandedDirectories(newExpanded);
    };

    const indent = level * 16; // 16px per level
    
    return (
      <div>
        <div 
          className={`flex items-center gap-2 text-sm ${classes.fileTreeHover} rounded px-1 py-0.5 cursor-pointer ${item.type === 'directory' ? 'font-medium' : ''}`}
          style={{ paddingLeft: `${indent}px` }}
          onClick={item.type === 'directory' ? toggleDirectory : (item.type === 'file' ? () => {
            console.log('File clicked:', item.path);
            setFileAnalysisModal({
              isOpen: true,
              filePath: item.path
            });
          } : undefined)}
        >
          <span className={`${classes.fileTreeSubtext} w-4 text-center`}>
            {item.type === 'directory' ? (
              isExpanded ? '📂' : '📁'
            ) : '📄'}
          </span>
          <span className={`${classes.fileTreeText} font-mono`}>{item.name}</span>
          {item.type === 'file' && item.extension && (
            <span className={`${classes.fileTreeSubtext} text-xs`}>({item.extension})</span>
          )}
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {item.children.map((child, index) => (
              <FileTreeItem 
                key={`${item.path}-${index}`} 
                item={child} 
                level={level + 1} 
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  const toggleAllDirectories = () => {
    if (expandedDirectories.size === 0) {
      // Expand all directories
      const allDirectories = new Set();
      const collectDirectories = (items) => {
        items?.forEach(item => {
          if (item.type === 'directory') {
            allDirectories.add(item.path);
            if (item.children) {
              collectDirectories(item.children);
            }
          }
        });
      };
      collectDirectories(analysis.fileStructure);
      setExpandedDirectories(allDirectories);
    } else {
      // Collapse all
      setExpandedDirectories(new Set());
    }
  };

  const renderFileStructure = () => {
    console.log('Rendering file structure:', analysis?.fileStructure);
    return (
    <div>
      {/* Header with Expand All button */}
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-medium ${classes.title}`}>
          File Structure ({analysis.fileStructure?.length || 0} items)
        </h3>
        <button
          onClick={toggleAllDirectories}
          className="px-3 py-1 text-sm bg-forest-100 hover:bg-forest-200 text-bark-700 rounded-md transition-colors"
        >
          {expandedDirectories.size === 0 ? 'Expand All' : 'Collapse All'}
        </button>
      </div>
      
      <div className={`${classes.card} rounded-lg p-4 max-h-96 overflow-y-auto`}>
        <div className="space-y-1">
          {analysis.fileStructure?.map((item, index) => (
            <FileTreeItem key={index} item={item} />
          ))}
          {(!analysis.fileStructure || analysis.fileStructure.length === 0) && (
            <p className={`${classes.subtitle} text-sm italic`}>No files found</p>
          )}
        </div>
      </div>
    </div>
    );
  };

  // Group issues by type (moved outside renderIssues for access by toggleAllIssues)
  const allIssues = [...(analysis.issues || []), ...(analysis.suggestions || [])];
  const groupedIssues = allIssues.reduce((groups, issue, index) => {
    const type = issue.type || 'unknown';
    if (!groups[type]) {
      groups[type] = [];
    }
    groups[type].push({ ...issue, originalIndex: index });
    return groups;
  }, {});

  const renderIssues = () => {
    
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

    const getCategoryIcon = (type) => {
      const iconMap = {
        'missing_error_handling': '⚠️',
        'hardcoded_value': '🔧',
        'hardcoded_url': '🌐',
        'hardcoded_config': '⚙️',
        'console_statement': '📝',
        'todo_comment': '📋',
        'security_risk': '🔒',
        'long_function': '📏',
        'file_analysis_error': '❌',
        'json_parse_error': '📄',
        // AST-detected issues
        'undefined_variable': '🚫',
        'unused_variable': '🗑️',
        'syntax_error': '💥',
        'typescript_error': '📘',
        'typescript_parse_error': '📘',
        'python_syntax_error': '🐍',
        'go_syntax_error': '🐹',
        'ast_parse_error': '🔍',
        'potential_null_reference': '⚠️',
        'potential_nil_dereference': '⚠️',
        'missing_return': '↩️',
        'undefined_usage': '❓',
        'null_usage': '❓',
        'loose_equality': '⚖️',
        'console_usage': '📝',
        'unused_function': '🗑️',
        'unused_import': '📦',
        // Performance icons
        'nested_loops': '🐌',
        'large_objects': '📦',
        'potential_memory_leaks': '💾',
        // Accessibility icons
        'missing_alt_attributes': '👁️',
        'missing_aria_labels': '♿',
        // GLSL-specific icons
        'glsl_missing_precision': '🎯',
        'glsl_unused_variables': '🗑️',
        'glsl_magic_numbers': '🔢',
        'glsl_missing_main': '🚫',
        'unknown': '❓'
      };
      return iconMap[type] || '📋';
    };

    const getCategoryTitle = (type) => {
      const titleMap = {
        'missing_error_handling': 'Missing Error Handling',
        'hardcoded_value': 'Hardcoded Values',
        'hardcoded_url': 'Hardcoded URLs',
        'hardcoded_config': 'Hardcoded Configuration',
        'console_statement': 'Console Statements',
        'todo_comment': 'TODO Comments',
        'security_risk': 'Security Risks',
        'long_function': 'Long Functions',
        'file_analysis_error': 'File Analysis Errors',
        'json_parse_error': 'JSON Parse Errors',
        // AST-detected issues
        'undefined_variable': 'Undefined Variables',
        'unused_variable': 'Unused Variables',
        'syntax_error': 'Syntax Errors',
        'typescript_error': 'TypeScript Errors',
        'typescript_parse_error': 'TypeScript Parse Errors',
        'python_syntax_error': 'Python Syntax Errors',
        'go_syntax_error': 'Go Syntax Errors',
        'ast_parse_error': 'AST Parse Errors',
        'potential_null_reference': 'Potential Null References',
        'potential_nil_dereference': 'Potential Nil Dereferences',
        'missing_return': 'Missing Return Statements',
        'undefined_usage': 'Undefined Usage',
        'null_usage': 'Null Usage',
        'loose_equality': 'Loose Equality',
        'console_usage': 'Console Usage',
        'unused_function': 'Unused Functions',
        'unused_import': 'Unused Imports',
        // Performance titles
        'nested_loops': 'Nested Loops (Performance)',
        'large_objects': 'Large Objects (Performance)',
        'potential_memory_leaks': 'Potential Memory Leaks',
        // Accessibility titles
        'missing_alt_attributes': 'Missing Alt Attributes',
        'missing_aria_labels': 'Missing ARIA Labels',
        // GLSL-specific titles
        'glsl_missing_precision': 'Missing Precision Qualifiers',
        'glsl_unused_variables': 'Unused Shader Variables',
        'glsl_magic_numbers': 'Magic Numbers in Shaders',
        'glsl_missing_main': 'Missing Main Function',
        'unknown': 'Other Issues'
      };
      return titleMap[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    return (
      <div>
        {/* Header with Expand All button */}
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-medium ${classes.title}`}>
            Issues ({allIssues.length})
          </h3>
          <button
            onClick={toggleAllIssues}
            className={`text-sm ${classes.expandButton} transition-colors flex items-center gap-1`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            {expandedIssues.size === allIssues.length && expandedCategories.size === Object.keys(groupedIssues).length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
        
        <div className="space-y-4">
          {Object.entries(groupedIssues).map(([type, issues]) => {
            const categoryExpanded = expandedCategories.has(type);
            const isSuggestion = issues[0] && issues[0].originalIndex >= (analysis.issues?.length || 0);
            
            return (
              <div key={type} className={`${classes.issueCard} rounded-lg ${isSuggestion ? 'border-moss-500' : 'border-red-500'} overflow-hidden shadow-sm`}>
                {/* Category Header */}
                <button
                  onClick={() => {
                    const newExpandedCategories = new Set(expandedCategories);
                    
                    if (categoryExpanded) {
                      // Collapse category and all issues within it
                      newExpandedCategories.delete(type);
                      const newExpandedIssues = new Set(expandedIssues);
                      const issueIndices = issues.map(issue => issue.originalIndex);
                      issueIndices.forEach(index => newExpandedIssues.delete(index));
                      setExpandedIssues(newExpandedIssues);
                    } else {
                      // Just expand the category (don't expand individual issues)
                      newExpandedCategories.add(type);
                    }
                    setExpandedCategories(newExpandedCategories);
                  }}
                  className={`w-full p-4 text-left ${classes.issueHeader} transition-colors`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 ${isSuggestion ? 'bg-moss-500' : 'bg-red-500'} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
                        <span className="text-sm">{getCategoryIcon(type)}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className={`font-medium ${classes.title}`}>{getCategoryTitle(type)}</h4>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-forest-100 text-forest-800">
                            {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
                          </span>
                        </div>
                        <p className={`${classes.subtitle} text-sm`}>
                          {issues.length} {issues.length === 1 ? 'instance' : 'instances'} found across {new Set(issues.map(issue => issue.file)).size} {new Set(issues.map(issue => issue.file)).size === 1 ? 'file' : 'files'}
                        </p>
                      </div>
                    </div>
                    {/* Expand/Collapse Icon */}
                    <div className="ml-4 flex-shrink-0">
                      <svg 
                        className={`w-5 h-5 ${classes.subtitle} transition-transform duration-200 ${categoryExpanded ? 'rotate-180' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </button>
                
                {/* Category Content */}
                {categoryExpanded && (
                  <div className={`border-t ${classes.issueContent}`}>
                    <div className="p-4 space-y-3">
                      {issues.map((issue) => {
                        const isExpanded = expandedIssues.has(issue.originalIndex);
                        const language = getLanguageFromFile(issue.file);
                        
                        return (
                          <div key={issue.originalIndex} className={`${classes.issueItem} rounded-lg overflow-hidden`}>
                            {/* Individual Issue Header */}
                            <button
                              onClick={() => {
                                const newExpanded = new Set(expandedIssues);
                                if (isExpanded) {
                                  newExpanded.delete(issue.originalIndex);
                                } else {
                                  newExpanded.add(issue.originalIndex);
                                }
                                setExpandedIssues(newExpanded);
                              }}
                              className={`w-full p-3 text-left ${classes.issueItemHover} transition-colors`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-start gap-3">
                                  <div className={`w-5 h-5 ${isSuggestion ? 'bg-moss-500' : 'bg-red-500'} rounded-full flex items-center justify-center flex-shrink-0 mt-0.5`}>
                                    {isSuggestion ? (
                                      <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                      </svg>
                                    ) : (
                                      <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                      </svg>
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                        (issue.severity || issue.priority) === 'high' ? 'bg-red-100 text-red-800' :
                                        (issue.severity || issue.priority) === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                        'bg-green-100 text-green-800'
                                      }`}>
                                        {issue.severity || issue.priority || 'info'}
                                      </span>
                                    </div>
                                    <p className={`${classes.subtitle} text-sm overflow-hidden`} style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{issue.message || issue.description}</p>
                                    {issue.file && (
                                      <p className="text-forest-600 text-xs mt-1 font-mono">{issue.file}</p>
                                    )}
                                  </div>
                                </div>
                                {/* Expand/Collapse Icon */}
                                <div className="ml-4 flex-shrink-0">
                                  <svg 
                                    className={`w-4 h-4 ${classes.subtitle} transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
                                    fill="none" 
                                    stroke="currentColor" 
                                    viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </div>
                              </div>
                            </button>
                            
                            {/* Individual Issue Content */}
                            {isExpanded && (
                              <div className={`px-3 pb-3 border-t ${classes.issueItemContent}`}>
                                <div className="pt-3">
                                  <h5 className={`font-medium ${classes.title} mb-2`}>Problem</h5>
                                  <p className={`${classes.subtitle} text-sm leading-relaxed mb-4`}>{issue.message || issue.description}</p>
                                  
                                  {issue.file && (
                                    <div className="mb-3">
                                      <h5 className={`font-medium ${classes.title} mb-1`}>File</h5>
                                      <p className="text-forest-600 text-sm font-mono bg-forest-100 px-2 py-1 rounded">{issue.file}</p>
                                    </div>
                                  )}
                                  
                                  {issue.line && (
                                    <div className="mb-3">
                                      <h5 className={`font-medium ${classes.title} mb-1`}>Line</h5>
                                      <p className={`${classes.subtitle} text-sm`}>{issue.line}</p>
                                    </div>
                                  )}
                                  
                                  {(issue.impact || issue.severity || issue.priority) && (
                                    <div className="mb-3">
                                      <h5 className={`font-medium ${classes.title} mb-1`}>Impact</h5>
                                      <p className={`${classes.subtitle} text-sm`}>{issue.impact || `${issue.severity || issue.priority} priority issue`}</p>
                                    </div>
                                  )}
                                  
                                  {issue.recommendedFix && (
                                    <div className={`mt-4 p-3 ${classes.card} rounded-lg`}>
                                      <h5 className={`font-medium ${classes.title} mb-3 flex items-center gap-2`}>
                                        <svg className="w-4 h-4 text-moss-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Recommended Fix
                                      </h5>
                                      <p className={`${classes.subtitle} text-sm mb-4`}>{issue.recommendedFix.description}</p>
                                      
                                      {issue.recommendedFix.codeExample && (
                                        <div className="mb-4">
                                          <h6 className={`font-medium ${classes.title} mb-2`}>Code Example</h6>
                                          <pre className={`${classes.codeBlock} rounded-lg p-3 overflow-x-auto my-3 text-sm`}>
                                            <code 
                                              className={`language-${language}`}
                                              dangerouslySetInnerHTML={{ __html: highlightCode(issue.recommendedFix.codeExample, language) }}
                                            />
                                          </pre>
                                        </div>
                                      )}
                                      
                                      {issue.recommendedFix.implementation && (
                                        <div>
                                          <h6 className={`font-medium ${classes.title} mb-2`}>Implementation Steps</h6>
                                          <p className={`${classes.subtitle} text-sm`}>{issue.recommendedFix.implementation}</p>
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
      case 'dependencies':
        return <DependencyGraph analysis={analysis} theme={theme} />;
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
          <h2 className={`text-2xl font-bold mb-2 ${classes.title}`}>Code Analysis</h2>
          <p className={classes.subtitle}>Detailed analysis of your codebase</p>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex border-b ${classes.tabBorder} mb-6`}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 font-medium transition-colors ${
              activeTab === tab.id
                ? classes.tabActive
                : classes.tabInactive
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
      
      {/* File Analysis Modal */}
      <FileAnalysisModal
        isOpen={fileAnalysisModal.isOpen}
        onClose={() => setFileAnalysisModal({ isOpen: false, filePath: null })}
        filePath={fileAnalysisModal.filePath}
        sessionId={sessionId}
      />
    </div>
  );
}
