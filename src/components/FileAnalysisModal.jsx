import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

const FileAnalysisModal = ({ isOpen, onClose, filePath, sessionId }) => {
  const { socket } = useApp();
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

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">File Analysis</h2>
            <p className="text-sm text-gray-600 mt-1">{filePath}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Analyzing file...</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Analysis Error</h3>
                  <div className="mt-2 text-sm text-red-700">{error}</div>
                </div>
              </div>
            </div>
          )}

          {analysis && (
            <div className="space-y-6">
              {/* Summary */}
              {analysis.summary && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-blue-800 mb-2">Summary</h3>
                  <p className="text-sm text-blue-700">{analysis.summary}</p>
                </div>
              )}

              {/* Errors */}
              {analysis.errors && analysis.errors.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Issues Found</h3>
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
                                <span className="text-xs bg-white bg-opacity-50 px-2 py-1 rounded">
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
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Suggestions</h3>
                  <div className="space-y-3">
                    {analysis.suggestions.map((suggestion, index) => (
                      <div
                        key={index}
                        className="bg-green-50 border border-green-200 rounded-lg p-4"
                      >
                        <div className="flex items-start">
                          <span className="text-lg mr-3">💡</span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium capitalize text-green-800">
                                {suggestion.type.replace(/_/g, ' ')}
                              </span>
                              {suggestion.line && (
                                <span className="text-xs bg-white bg-opacity-50 px-2 py-1 rounded text-green-700">
                                  Line {suggestion.line}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-green-700">{suggestion.message}</p>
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
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <span className="text-lg mr-3">✅</span>
                    <div>
                      <h3 className="text-sm font-medium text-green-800">No Issues Found</h3>
                      <p className="text-sm text-green-700 mt-1">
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
        <div className="flex items-center justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default FileAnalysisModal;
