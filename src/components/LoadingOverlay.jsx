import React from 'react';

export default function LoadingOverlay() {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-dark-800 border border-dark-700 rounded-xl p-8 shadow-2xl max-w-md w-full mx-4">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <h3 className="text-lg font-medium text-white mb-2">Processing...</h3>
          <p className="text-dark-400">Please wait while we analyze your code</p>
        </div>
      </div>
    </div>
  );
}
