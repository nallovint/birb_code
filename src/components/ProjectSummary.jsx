import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { useApp } from '../contexts/AppContext';

export default function ProjectSummary() {
  const { analysis, currentSession } = useApp();
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (analysis && currentSession) {
      // Clear any existing cache when we have new analysis data
      const cacheKey = `project_summary_${currentSession.sessionId}`;
      const cachedSummary = localStorage.getItem(cacheKey);
      
           if (cachedSummary) {
       try {
         const parsed = JSON.parse(cachedSummary);
         console.log('Found cached summary for session:', currentSession.sessionId);
         // Check if the cached summary matches the current analysis
         // If not, clear the cache and regenerate
         if (!parsed.analysisHash || parsed.analysisHash !== JSON.stringify(analysis.summary)) {
           localStorage.removeItem(cacheKey);
           console.log('Cache cleared - analysis data changed');
         } else {
           console.log('Using cached summary - data matches');
         }
       } catch (error) {
         localStorage.removeItem(cacheKey);
         console.log('Cache cleared - corrupted data');
       }
     } else {
       console.log('No cached summary found - will generate new one');
     }
      
      fetchProjectSummary();
    }
  }, [analysis, currentSession]);

  const fetchProjectSummary = async () => {
    // Check if we have a cached summary for this session
    const cachedSummary = localStorage.getItem(`project_summary_${currentSession.sessionId}`);
    
    if (cachedSummary) {
      try {
        const parsed = JSON.parse(cachedSummary);
        setSummary(parsed);
        return;
      } catch (error) {
        console.error('Error parsing cached summary:', error);
        // Continue to fetch fresh summary if cache is corrupted
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/project-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: currentSession.sessionId,
          analysis: analysis
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch project summary');
      }

             const data = await response.json();
       
       // Cache the summary with analysis hash for invalidation
       const summaryWithHash = {
         ...data,
         analysisHash: JSON.stringify(analysis.summary),
         cachedAt: new Date().toISOString()
       };
       localStorage.setItem(`project_summary_${currentSession.sessionId}`, JSON.stringify(summaryWithHash));
      
      setSummary(data);
    } catch (error) {
      console.error('Error fetching project summary:', error);
      setError('Failed to generate project summary');
    } finally {
      setIsLoading(false);
    }
  };

  if (!analysis || !currentSession) {
    return null;
  }

  return (
    <div className="mb-8">
      <div className="bg-white rounded-lg border border-forest-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-forest-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-forest-600 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-medium text-bark-900">Project Summary</h3>
                <p className="text-sm text-bark-600">AI-generated overview of functionality and key files</p>
              </div>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-forest-400 hover:text-forest-300 transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
              {isExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </div>

                 {/* Content */}
         <div className="p-4 relative">
          {isLoading && (
            <div className="flex items-center gap-3 text-bark-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-forest-600"></div>
              <span>Generating project summary...</span>
            </div>
          )}

          {error && (
            <div className="text-red-600 text-sm">
              {error}
              <button
                onClick={fetchProjectSummary}
                className="ml-2 text-forest-600 hover:text-forest-500 underline"
              >
                Try again
              </button>
            </div>
          )}

                     {summary && (
             <div className={`space-y-4 transition-all duration-300 ease-in-out ${isExpanded ? '' : 'max-h-48 overflow-hidden'}`}>
                             {/* Project Overview */}
               <div>
                 <h4 className="font-medium text-bark-900 mb-2">Project Overview</h4>
                 <div className="text-bark-600 text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words">
                   <ReactMarkdown>{summary.overview}</ReactMarkdown>
                 </div>
               </div>

              {/* Main Functionality */}
              {summary.functionality && summary.functionality.length > 0 && (
                <div>
                  <h4 className="font-medium text-bark-900 mb-2">Main Functionality</h4>
                  <div className="space-y-2">
                    {summary.functionality.map((func, index) => (
                                             <div key={index} className="bg-forest-50 rounded-lg p-3">
                         <h5 className="font-medium text-bark-900 text-sm mb-1">{func.name}</h5>
                         <div className="text-bark-600 text-sm prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words">
                           <ReactMarkdown>{func.description}</ReactMarkdown>
                         </div>
                        {func.keyFiles && func.keyFiles.length > 0 && (
                          <div className="mt-2">
                            <span className="text-xs font-medium text-forest-700">Key files:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {func.keyFiles.map((file, fileIndex) => (
                                <span
                                  key={fileIndex}
                                  className="inline-block bg-forest-100 text-forest-800 text-xs px-2 py-1 rounded font-mono"
                                >
                                  {file}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Function Analysis */}
              {summary.functionAnalysis && (
                <div>
                  <h4 className="font-medium text-bark-900 mb-2">Function Analysis</h4>
                  <div className="space-y-3">
                    {/* Function Statistics */}
                    <div className="bg-forest-50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-bark-900">Function Statistics</span>
                        <span className="text-xs text-forest-600 bg-forest-100 px-2 py-1 rounded">
                          {summary.functionAnalysis.totalFunctions} total functions
                        </span>
                      </div>
                      <div className="text-bark-600 text-sm">
                        <ReactMarkdown>{summary.functionAnalysis.interconnectivity}</ReactMarkdown>
                      </div>
                    </div>

                    {/* Key Functions */}
                    {summary.functionAnalysis.keyFunctions && summary.functionAnalysis.keyFunctions.length > 0 && (
                      <div>
                        <h5 className="font-medium text-bark-900 text-sm mb-2">Key Functions</h5>
                        <div className="space-y-2">
                          {summary.functionAnalysis.keyFunctions.map((func, index) => (
                            <div key={index} className="bg-forest-50 rounded-lg p-3">
                              <div className="flex items-center justify-between mb-1">
                                <h6 className="font-medium text-bark-900 text-sm">{func.name}</h6>
                                <span className={`text-xs px-2 py-1 rounded ${
                                  func.complexity === 'high' ? 'bg-red-100 text-red-800' :
                                  func.complexity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                                }`}>
                                  {func.complexity || 'low'} complexity
                                </span>
                              </div>
                              <div className="text-bark-600 text-sm mb-2">
                                <ReactMarkdown>{func.purpose}</ReactMarkdown>
                              </div>
                              <div className="flex items-center gap-4 text-xs text-forest-600">
                                <span className="font-mono">{func.file}</span>
                                {func.dependencies && func.dependencies.length > 0 && (
                                  <span>Dependencies: {func.dependencies.join(', ')}</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Most Complex Files */}
                    {summary.functionAnalysis.mostComplexFiles && summary.functionAnalysis.mostComplexFiles.length > 0 && (
                      <div>
                        <h5 className="font-medium text-bark-900 text-sm mb-2">Most Complex Files</h5>
                        <div className="flex flex-wrap gap-2">
                          {summary.functionAnalysis.mostComplexFiles.map((file, index) => (
                            <span
                              key={index}
                              className="inline-block bg-forest-100 text-forest-800 text-xs px-2 py-1 rounded font-mono"
                            >
                              {file}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

                             {/* Architecture & Structure */}
               {summary.architecture && (
                 <div>
                   <h4 className="font-medium text-bark-900 mb-2">Architecture & Structure</h4>
                   <div className="text-bark-600 text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words">
                     <ReactMarkdown>{summary.architecture}</ReactMarkdown>
                   </div>
                 </div>
               )}

              {/* Key Technologies */}
              {summary.technologies && summary.technologies.length > 0 && (
                <div>
                  <h4 className="font-medium text-bark-900 mb-2">Key Technologies</h4>
                  <div className="flex flex-wrap gap-2">
                    {summary.technologies.map((tech, index) => (
                      <span
                        key={index}
                        className="inline-block bg-moss-100 text-moss-800 text-xs px-2 py-1 rounded"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

                             {/* Development Notes */}
               {summary.developmentNotes && (
                 <div>
                   <h4 className="font-medium text-bark-900 mb-2">Development Notes</h4>
                   <div className="text-bark-600 text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words">
                     <ReactMarkdown>{summary.developmentNotes}</ReactMarkdown>
                   </div>
                 </div>
               )}
            </div>
          )}

                     {/* Expand/Collapse Gradient Overlay */}
           {summary && !isExpanded && (
             <>
               <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none z-10"></div>
               <div className="absolute bottom-2 right-2 text-xs text-forest-500 bg-white/90 px-2 py-1 rounded pointer-events-none z-20">
                 Click to expand
               </div>
             </>
           )}
        </div>

        {/* Footer with cache info */}
        {summary && (
          <div className="px-4 py-2 bg-forest-50 border-t border-forest-200">
            <div className="flex items-center justify-between text-xs text-bark-500">
              <span>Generated by AI • Cached for efficiency</span>
                             <div className="flex gap-2">
                 <button
                   onClick={() => {
                     localStorage.removeItem(`project_summary_${currentSession.sessionId}`);
                     fetchProjectSummary();
                   }}
                   className="text-forest-600 hover:text-forest-500 underline"
                 >
                   Clear Cache
                 </button>
                 <button
                   onClick={fetchProjectSummary}
                   className="text-forest-600 hover:text-forest-500 underline"
                 >
                   Regenerate
                 </button>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
