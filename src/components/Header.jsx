import React from 'react';
import { useApp } from '../contexts/AppContext';

export default function Header() {
  const { currentSession, clearSession } = useApp();

  const handleNewAnalysis = () => {
    clearSession();
  };

  return (
    <header className="bg-white border-b border-forest-200 shadow-sm">
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-forest-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-bark-900">Birb Code Chat</h1>
              <p className="text-sm text-bark-600">AI Code Analysis & Chat</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-4">
            {currentSession && (
              <button
                onClick={handleNewAnalysis}
                className="btn btn-secondary"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Analysis
              </button>
            )}


          </nav>
        </div>
      </div>


    </header>
  );
}
