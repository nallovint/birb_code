import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { useApp } from '../contexts/AppContext';

export default function ProjectSummary() {
  const { analysis, currentSession, theme, dispatch } = useApp();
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
      
      // Store project index in context if available
      if (data.projectIndex) {
        dispatch({ type: 'SET_PROJECT_INDEX', payload: data.projectIndex });
      }
      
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

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        card: 'bg-darkBg-700 border-darkBlue-600',
        header: 'border-darkBlue-600',
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        icon: 'bg-darkBlue-600',
        expandButton: 'text-darkBlue-300 hover:text-darkBlue-200',
        content: 'text-white',
        contentSubtext: 'text-darkBlue-300',
        functionCard: 'bg-darkBg-600 border-darkBlue-500',
        functionTitle: 'text-white',
        functionSubtext: 'text-darkBlue-300',
        keyFiles: 'bg-darkBlue-500 text-darkBlue-200',
        keyFilesLabel: 'text-darkBlue-300',
        statsCard: 'bg-darkBg-600 border-darkBlue-500',
        statsBadge: 'bg-darkBlue-500 text-darkBlue-200',
        complexityBadge: {
          high: 'bg-red-900 text-red-200',
          medium: 'bg-yellow-900 text-yellow-200',
          low: 'bg-green-900 text-green-200'
        },
        techBadge: 'bg-darkBlue-500 text-darkBlue-200',
        footer: 'bg-darkBg-600 border-darkBlue-600',
        footerText: 'text-darkBlue-300',
        footerButton: 'text-darkBlue-400 hover:text-darkBlue-300',
        gradient: 'from-darkBg-700 via-darkBg-700/80 to-transparent',
        gradientText: 'text-darkBlue-400 bg-darkBg-700/90'
      };
    } else {
      return {
        card: 'bg-white border-forest-200',
        header: 'border-forest-200',
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        icon: 'bg-forest-600',
        expandButton: 'text-forest-400 hover:text-forest-300',
        content: 'text-bark-900',
        contentSubtext: 'text-bark-600',
        functionCard: 'bg-forest-50 border-forest-200',
        functionTitle: 'text-bark-900',
        functionSubtext: 'text-bark-600',
        keyFiles: 'bg-forest-100 text-forest-800',
        keyFilesLabel: 'text-forest-700',
        statsCard: 'bg-forest-50 border-forest-200',
        statsBadge: 'bg-forest-100 text-forest-800',
        complexityBadge: {
          high: 'bg-red-100 text-red-800',
          medium: 'bg-yellow-100 text-yellow-800',
          low: 'bg-green-100 text-green-800'
        },
        techBadge: 'bg-moss-100 text-moss-800',
        footer: 'bg-forest-50 border-forest-200',
        footerText: 'text-bark-500',
        footerButton: 'text-forest-600 hover:text-forest-500',
        gradient: 'from-white via-white/80 to-transparent',
        gradientText: 'text-forest-500 bg-white/90'
      };
    }
  };

  const classes = getThemeClasses();

  return (
    <div className="mb-8">
      <div className={`${classes.card} rounded-lg shadow-sm overflow-hidden`}>
        {/* Header */}
        <div className={`p-4 border-b ${classes.header}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 ${classes.icon} rounded-full flex items-center justify-center`}>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h3 className={`text-lg font-medium ${classes.title}`}>Project Summary</h3>
                <p className={`text-sm ${classes.subtitle}`}>AI-generated overview of functionality and key files</p>
              </div>
            </div>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className={`text-sm ${classes.expandButton} transition-colors flex items-center gap-1`}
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
            <div className={`flex items-center gap-3 ${classes.contentSubtext}`}>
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
                 <h4 className={`font-medium ${classes.content} mb-2`}>Project Overview</h4>
                 <div className={`${classes.contentSubtext} text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words`}>
                   <ReactMarkdown>{summary.overview}</ReactMarkdown>
                 </div>
               </div>

              {/* Main Functionality */}
              {summary.functionality && summary.functionality.length > 0 && (
                <div>
                  <h4 className={`font-medium ${classes.content} mb-2`}>Main Functionality</h4>
                  <div className="space-y-2">
                    {summary.functionality.map((func, index) => (
                                             <div key={index} className={`${classes.functionCard} rounded-lg p-3`}>
                         <h5 className={`font-medium ${classes.functionTitle} text-sm mb-1`}>{func.name}</h5>
                         <div className={`${classes.functionSubtext} text-sm prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words`}>
                           <ReactMarkdown>{func.description}</ReactMarkdown>
                         </div>
                        {func.keyFiles && func.keyFiles.length > 0 && (
                          <div className="mt-2">
                            <span className={`text-xs font-medium ${classes.keyFilesLabel}`}>Key files:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {func.keyFiles.map((file, fileIndex) => (
                                <span
                                  key={fileIndex}
                                  className={`inline-block ${classes.keyFiles} text-xs px-2 py-1 rounded font-mono`}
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
                  <h4 className={`font-medium ${classes.content} mb-2`}>Function Analysis</h4>
                  <div className="space-y-3">
                    {/* Function Statistics */}
                    <div className={`${classes.statsCard} rounded-lg p-3`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-sm font-medium ${classes.content}`}>Function Statistics</span>
                        <span className={`text-xs ${classes.statsBadge} px-2 py-1 rounded`}>
                          {summary.functionAnalysis.totalFunctions} total functions
                        </span>
                      </div>
                      <div className={`${classes.contentSubtext} text-sm`}>
                        <ReactMarkdown>{summary.functionAnalysis.interconnectivity}</ReactMarkdown>
                      </div>
                    </div>

                    {/* Key Functions */}
                    {summary.functionAnalysis.keyFunctions && summary.functionAnalysis.keyFunctions.length > 0 && (
                      <div>
                        <h5 className={`font-medium ${classes.content} text-sm mb-2`}>Key Functions</h5>
                        <div className="space-y-2">
                          {summary.functionAnalysis.keyFunctions.map((func, index) => (
                            <div key={index} className={`${classes.functionCard} rounded-lg p-3`}>
                              <div className="flex items-center justify-between mb-1">
                                <h6 className={`font-medium ${classes.functionTitle} text-sm`}>{func.name}</h6>
                                <span className={`text-xs px-2 py-1 rounded ${
                                  func.complexity === 'high' ? classes.complexityBadge.high :
                                  func.complexity === 'medium' ? classes.complexityBadge.medium :
                                  classes.complexityBadge.low
                                }`}>
                                  {func.complexity || 'low'} complexity
                                </span>
                              </div>
                              <div className={`${classes.functionSubtext} text-sm mb-2`}>
                                <ReactMarkdown>{func.purpose}</ReactMarkdown>
                              </div>
                              <div className={`flex items-center gap-4 text-xs ${classes.functionSubtext}`}>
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
                        <h5 className={`font-medium ${classes.content} text-sm mb-2`}>Most Complex Files</h5>
                        <div className="flex flex-wrap gap-2">
                          {summary.functionAnalysis.mostComplexFiles.map((file, index) => (
                            <span
                              key={index}
                              className={`inline-block ${classes.keyFiles} text-xs px-2 py-1 rounded font-mono`}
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
                   <h4 className={`font-medium ${classes.content} mb-2`}>Architecture & Structure</h4>
                   <div className={`${classes.contentSubtext} text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words`}>
                     <ReactMarkdown>{summary.architecture}</ReactMarkdown>
                   </div>
                 </div>
               )}

              {/* Key Technologies */}
              {summary.technologies && summary.technologies.length > 0 && (
                <div>
                  <h4 className={`font-medium ${classes.content} mb-2`}>Key Technologies</h4>
                  <div className="flex flex-wrap gap-2">
                    {summary.technologies.map((tech, index) => (
                      <span
                        key={index}
                        className={`inline-block ${classes.techBadge} text-xs px-2 py-1 rounded`}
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
                   <h4 className={`font-medium ${classes.content} mb-2`}>Development Notes</h4>
                   <div className={`${classes.contentSubtext} text-sm leading-relaxed prose prose-sm max-w-none prose-p:my-1 prose-p:leading-relaxed prose-p:break-words`}>
                     <ReactMarkdown>{summary.developmentNotes}</ReactMarkdown>
                   </div>
                 </div>
               )}
            </div>
          )}

                     {/* Expand/Collapse Gradient Overlay */}
           {summary && !isExpanded && (
             <>
               <div className={`absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t ${classes.gradient} pointer-events-none z-10`}></div>
               <div className={`absolute bottom-2 right-2 text-xs ${classes.gradientText} px-2 py-1 rounded pointer-events-none z-20`}>
                 Click to expand
               </div>
             </>
           )}
        </div>

        {/* Footer with cache info */}
        {summary && (
          <div className={`px-4 py-2 ${classes.footer} border-t ${classes.header}`}>
            <div className={`flex items-center justify-between text-xs ${classes.footerText}`}>
              <span>Generated by AI • Cached for efficiency</span>
                             <div className="flex gap-2">
                 <button
                   onClick={() => {
                     localStorage.removeItem(`project_summary_${currentSession.sessionId}`);
                     fetchProjectSummary();
                   }}
                   className={`${classes.footerButton} underline`}
                 >
                   Clear Cache
                 </button>
                 <button
                   onClick={fetchProjectSummary}
                   className={`${classes.footerButton} underline`}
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
