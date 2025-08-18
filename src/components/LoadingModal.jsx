import React from 'react';

export default function LoadingModal({ isOpen, message = 'Processing...', progress = null, analysisProgress = null }) {
  if (!isOpen) return null;

  // Use analysis progress if available, otherwise fall back to simple progress
  const currentProgress = analysisProgress || (progress !== null ? { percentage: progress } : null);
  
  // Get stage-specific information
  const getStageInfo = () => {
    if (!analysisProgress) return null;
    
    const stageMap = {
      'file_structure': { icon: '📁', title: 'File Structure Analysis' },
      'file_analysis': { icon: '🔍', title: 'Code Analysis' },
      'ast_analysis': { icon: '🌳', title: 'AST Analysis' },
      'summary': { icon: '📊', title: 'Generating Summary' }
    };
    
    return stageMap[analysisProgress.stage] || { icon: '⚙️', title: 'Processing' };
  };

  const stageInfo = getStageInfo();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-dark-800 border border-dark-700 rounded-xl shadow-2xl max-w-md w-full p-6">
        <div className="text-center">
          {/* Loading Spinner */}
          <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full"></div>
          </div>
          
          {/* Title */}
          <h3 className="text-lg font-medium text-white mb-2">
            {message}
          </h3>
          
          {/* Stage Information */}
          {stageInfo && (
            <div className="flex items-center justify-center gap-2 mb-3">
              <span className="text-2xl">{stageInfo.icon}</span>
              <span className="text-sm text-dark-300">{stageInfo.title}</span>
            </div>
          )}
          
          {/* Progress Bar */}
          {currentProgress && (
            <div className="w-full bg-dark-700 rounded-full h-2 mb-4">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${currentProgress.percentage}%` }}
              ></div>
            </div>
          )}
          
          {/* Progress Text */}
          {currentProgress && (
            <div className="space-y-1">
              <p className="text-sm text-dark-400">
                {currentProgress.percentage}% complete
              </p>
              {analysisProgress && analysisProgress.message && (
                <p className="text-xs text-dark-500">
                  {analysisProgress.message}
                </p>
              )}
              {analysisProgress && analysisProgress.current && analysisProgress.total && (
                <p className="text-xs text-dark-500">
                  {analysisProgress.current} of {analysisProgress.total} files processed
                </p>
              )}
            </div>
          )}
          
          {/* Additional Info */}
          <p className="text-sm text-dark-400 mt-3">
            {analysisProgress ? 'Please wait while we analyze your code...' : 'Please wait while we process your request...'}
          </p>
        </div>
      </div>
    </div>
  );
}
