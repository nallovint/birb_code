import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import SettingsModal from './SettingsModal';

export default function Header() {
  const { currentSession, clearSession, theme } = useApp();
  const [showSettings, setShowSettings] = useState(false);

  const handleNewAnalysis = () => {
    clearSession();
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        header: 'bg-darkBg-800 border-darkBlue-600 shadow-sm',
        logo: 'bg-darkBlue-600',
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        button: 'bg-darkBg-700 hover:bg-darkBg-600 text-darkBlue-200 border-darkBlue-600 focus:ring-darkBlue-500'
      };
    } else {
      return {
        header: 'bg-white border-forest-200 shadow-sm',
        logo: 'bg-forest-600',
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        button: 'bg-forest-100 hover:bg-forest-200 text-bark-700 border-forest-300 focus:ring-forest-500'
      };
    }
  };

  const classes = getThemeClasses();

  return (
    <header className={`border-b ${classes.header}`}>
      <div className="container mx-auto px-4 py-4 max-w-7xl">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 ${classes.logo} rounded-lg flex items-center justify-center`}>
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <div>
              <h1 className={`text-xl font-bold ${classes.title}`}>Birb Code Chat</h1>
              <p className={`text-sm ${classes.subtitle}`}>AI Code Analysis & Chat</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-4">
            {currentSession && (
              <button
                onClick={handleNewAnalysis}
                className={`btn ${classes.button}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Analysis
              </button>
            )}

            <button
              onClick={() => setShowSettings(true)}
              className={`btn ${classes.button}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Settings
            </button>
          </nav>
        </div>
              </div>

        {/* Settings Modal */}
        {showSettings && (
          <SettingsModal onClose={() => setShowSettings(false)} />
        )}
      </header>
  );
}
