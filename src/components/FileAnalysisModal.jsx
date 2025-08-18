import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

const FileAnalysisModal = ({ isOpen, onClose, filePath, sessionId }) => {
  const { socket, theme } = useApp();
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log('FileAnalysisModal useEffect:', { isOpen, filePath, sessionId });
    if (isOpen && filePath && sessionId) {
      console.log('Starting file analysis for:', filePath);
      analyzeFile();
    }
  }, [isOpen, filePath, sessionId]);

  const analyzeFile = async () => {
    console.log('analyzeFile called with:', { filePath, sessionId });
    setLoading(true);
    setError(null);
    setAnalysis(null);

    try {
      console.log('Making API request to /api/analyze-file');
      const response = await fetch('/api/analyze-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filePath,
          sessionId
        }),
      });

      console.log('API response status:', response.status);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('API response data:', data);
      setAnalysis(data.analysis);
    } catch (err) {
      console.error('Error analyzing file:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        overlay: 'bg-black bg-opacity-50',
        modal: 'bg-darkBg-700 border-darkBlue-600',
        header: 'border-darkBlue-600',
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        closeButton: 'text-darkBlue-400 hover:text-darkBlue-300',
        content: 'text-white',
        loadingText: 'text-darkBlue-300',
        loadingSpinner: 'border-darkBlue-400',
        errorCard: 'bg-red-900 border-red-700',
        errorTitle: 'text-red-200',
        errorText: 'text-red-300',
        summaryCard: 'bg-darkBlue-900 border-darkBlue-700',
        summaryTitle: 'text-darkBlue-200',
        summaryText: 'text-darkBlue-300',
        sectionTitle: 'text-white',
        severityColors: {
          error: 'bg-red-900 text-red-200 border-red-700',
          warning: 'bg-yellow-900 text-yellow-200 border-yellow-700',
          info: 'bg-darkBlue-900 text-darkBlue-200 border-darkBlue-700',
          default: 'bg-darkBg-600 text-darkBlue-200 border-darkBlue-600'
        },
        suggestionCard: 'bg-green-900 border-green-700',
        suggestionTitle: 'text-green-200',
        suggestionText: 'text-green-300',
        successCard: 'bg-green-900 border-green-700',
        successTitle: 'text-green-200',
        successText: 'text-green-300',
        lineNumber: 'bg-darkBg-600 text-darkBlue-200',
        footer: 'border-darkBlue-600',
        closeButtonBg: 'bg-darkBlue-600 hover:bg-darkBlue-700 text-white'
      };
    } else {
      return {
        overlay: 'bg-black bg-opacity-50',
        modal: 'bg-white border-forest-200',
        header: 'border-forest-200',
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        closeButton: 'text-forest-400 hover:text-forest-600',
        content: 'text-bark-900',
        loadingText: 'text-bark-600',
        loadingSpinner: 'border-forest-600',
        errorCard: 'bg-red-50 border-red-200',
        errorTitle: 'text-red-800',
        errorText: 'text-red-700',
        summaryCard: 'bg-blue-50 border-blue-200',
        summaryTitle: 'text-blue-800',
        summaryText: 'text-blue-700',
        sectionTitle: 'text-bark-900',
        severityColors: {
          error: 'bg-red-100 text-red-800 border-red-200',
          warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          info: 'bg-blue-100 text-blue-800 border-blue-200',
          default: 'bg-gray-100 text-gray-800 border-gray-200'
        },
        suggestionCard: 'bg-green-50 border-green-200',
        suggestionTitle: 'text-green-800',
        suggestionText: 'text-green-700',
        successCard: 'bg-green-50 border-green-200',
        successTitle: 'text-green-800',
        successText: 'text-green-700',
        lineNumber: 'bg-white bg-opacity-50',
        footer: 'border-forest-200',
        closeButtonBg: 'bg-forest-600 hover:bg-forest-700 text-white'
      };
    }
  };

  const classes = getThemeClasses();

  const getSeverityColor = (severity) => {
    return classes.severityColors[severity] || classes.severityColors.default;
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'error':
        return '🔴';
      case 'warning':
        return '🟡';
      case 'info':
        return '🔵';
      default:
        return '⚪';
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 ${classes.overlay} flex items-center justify-center z-50`}>
      <div className={`${classes.modal} rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden border`}>
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${classes.header}`}>
          <div>
            <h2 className={`text-xl font-semibold ${classes.title}`}>File Analysis</h2>
            <p className={`text-sm ${classes.subtitle} mt-1`}>{filePath}</p>
          </div>
          <button
            onClick={onClose}
            className={`${classes.closeButton} transition-colors`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className={`p-6 overflow-y-auto max-h-[calc(90vh-120px)] ${classes.content}`}>
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className={`animate-spin rounded-full h-8 w-8 border-b-2 ${classes.loadingSpinner}`}></div>
              <span className={`ml-3 ${classes.loadingText}`}>Analyzing file...</span>
            </div>
          )}

          {error && (
            <div className={`${classes.errorCard} border rounded-lg p-4 mb-4`}>
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className={`text-sm font-medium ${classes.errorTitle}`}>Analysis Error</h3>
                  <div className={`mt-2 text-sm ${classes.errorText}`}>{error}</div>
                </div>
              </div>
            </div>
          )}

          {analysis && (
            <div className="space-y-6">
              {/* Summary */}
              {analysis.summary && (
                <div className={`${classes.summaryCard} border rounded-lg p-4`}>
                  <h3 className={`text-sm font-medium ${classes.summaryTitle} mb-2`}>Summary</h3>
                  <p className={`text-sm ${classes.summaryText}`}>{analysis.summary}</p>
                </div>
              )}

              {/* Errors */}
              {analysis.errors && analysis.errors.length > 0 && (
                <div>
                  <h3 className={`text-lg font-medium ${classes.sectionTitle} mb-4`}>Issues Found</h3>
                  <div className="space-y-3">
                    {analysis.errors.map((error, index) => (
                      <div
                        key={index}
                        className={`border rounded-lg p-4 ${getSeverityColor(error.severity)}`}
                      >
                        <div className="flex items-start">
                          <span className="text-lg mr-3">{getSeverityIcon(error.severity)}</span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium capitalize">
                                {error.type.replace(/_/g, ' ')}
                              </span>
                              {error.line && (
                                <span className={`text-xs ${classes.lineNumber} px-2 py-1 rounded`}>
                                  Line {error.line}
                                  {error.column && `:${error.column}`}
                                </span>
                              )}
                            </div>
                            <p className="text-sm">{error.message}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {analysis.suggestions && analysis.suggestions.length > 0 && (
                <div>
                  <h3 className={`text-lg font-medium ${classes.sectionTitle} mb-4`}>Suggestions</h3>
                  <div className="space-y-3">
                    {analysis.suggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        className={`${classes.suggestionCard} border rounded-lg p-4`}
                      >
                        <div className="flex items-start">
                          <span className="text-lg mr-3">💡</span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-sm font-medium capitalize ${classes.suggestionTitle}`}>
                                {suggestion.type.replace(/_/g, ' ')}
                              </span>
                              {suggestion.line && (
                                <span className={`text-xs ${classes.lineNumber} px-2 py-1 rounded ${classes.suggestionText}`}>
                                  Line {suggestion.line}
                                </span>
                              )}
                            </div>
                            <p className={`text-sm ${classes.suggestionText}`}>{suggestion.message}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* No issues found */}
              {(!analysis.errors || analysis.errors.length === 0) && 
               (!analysis.suggestions || analysis.suggestions.length === 0) && (
                <div className={`${classes.successCard} border rounded-lg p-4`}>
                  <div className="flex items-center">
                    <span className="text-lg mr-3">✅</span>
                    <div>
                      <h3 className={`text-sm font-medium ${classes.successTitle}`}>No Issues Found</h3>
                      <p className={`text-sm ${classes.successText} mt-1`}>
                        Great job! This file looks clean and well-written.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`flex items-center justify-end p-6 border-t ${classes.footer}`}>
          <button
            onClick={onClose}
            className={`px-4 py-2 ${classes.closeButtonBg} rounded-lg transition-colors`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default FileAnalysisModal;
