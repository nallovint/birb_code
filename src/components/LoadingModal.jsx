import React from 'react';

export default function LoadingModal({ isOpen, message = 'Processing...', progress = null }) {
  if (!isOpen) return null;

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
          
          {/* Progress Bar */}
          {progress !== null && (
            <div className="w-full bg-dark-700 rounded-full h-2 mb-4">
              <div 
                className="bg-primary-600 h-2 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          )}
          
          {/* Progress Text */}
          {progress !== null && (
            <p className="text-sm text-dark-400">
              {progress}% complete
            </p>
          )}
          
          {/* Additional Info */}
          <p className="text-sm text-dark-400 mt-2">
            Please wait while we process your request...
          </p>
        </div>
      </div>
    </div>
  );
}
