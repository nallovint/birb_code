import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

export default function SettingsModal({ onClose }) {
  const { theme, setTheme } = useApp();
  const [currentTheme, setCurrentTheme] = useState(theme || 'light');

  useEffect(() => {
    // Apply theme to document
    if (currentTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [currentTheme]);

  // Apply theme on mount
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleThemeChange = (newTheme) => {
    setCurrentTheme(newTheme);
    setTheme(newTheme);
    localStorage.setItem('birbTheme', newTheme);
  };

  const handleSaveSettings = () => {
    onClose();
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (currentTheme === 'dark') {
      return {
        modalOverlay: 'modal-overlay bg-black bg-opacity-50',
        modalContent: 'bg-darkBg-800 border-darkBlue-600',
        header: 'text-white',
        closeButton: 'text-darkBlue-300 hover:text-darkBlue-100',
        sectionTitle: 'text-white',
        label: 'text-darkBlue-200',
        input: 'bg-darkBg-700 border-darkBlue-600 text-white placeholder-darkBlue-400 focus:ring-darkBlue-500 focus:border-darkBlue-500',
        toggleBg: 'bg-darkBg-600',
        toggleActive: 'bg-darkBlue-500',
        toggleInactive: 'bg-darkBg-500',
        toggleHandle: 'bg-white',
        card: 'bg-darkBg-700 border-darkBlue-600',
        cardText: 'text-darkBlue-200',
        border: 'border-darkBlue-600',
        button: {
          primary: 'bg-darkBlue-600 hover:bg-darkBlue-700 text-white focus:ring-darkBlue-500',
          secondary: 'bg-darkBg-600 hover:bg-darkBg-500 text-darkBlue-200 border-darkBlue-600 focus:ring-darkBlue-500'
        }
      };
    } else {
      return {
        modalOverlay: 'modal-overlay bg-black bg-opacity-50',
        modalContent: 'bg-white border-forest-200',
        header: 'text-bark-900',
        closeButton: 'text-bark-400 hover:text-bark-600',
        sectionTitle: 'text-bark-900',
        label: 'text-bark-700',
        input: 'bg-white border-forest-300 text-bark-900 placeholder-bark-500 focus:ring-forest-500 focus:border-forest-500',
        toggleBg: 'bg-bark-100',
        toggleActive: 'bg-forest-600',
        toggleInactive: 'bg-bark-300',
        toggleHandle: 'bg-white',
        card: 'bg-bark-100 border-bark-200',
        cardText: 'text-bark-600',
        border: 'border-bark-200',
        button: {
          primary: 'bg-forest-600 hover:bg-forest-700 text-white focus:ring-forest-500',
          secondary: 'bg-forest-100 hover:bg-forest-200 text-bark-700 border-forest-300 focus:ring-forest-500'
        }
      };
    }
  };

  const classes = getThemeClasses();

  return (
    <div className={classes.modalOverlay} onClick={onClose}>
      <div className={`modal-content ${classes.modalContent}`} onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className={`text-2xl font-bold ${classes.header}`}>Settings</h2>
            <button
              onClick={onClose}
              className={`transition-colors ${classes.closeButton}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-6">
            {/* Theme Configuration */}
            <div>
              <h3 className={`text-lg font-medium mb-4 ${classes.sectionTitle}`}>Appearance</h3>
              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${classes.label}`}>
                    Theme
                  </label>
                  <div className="flex items-center gap-4">
                    {/* Light Theme Option */}
                    <button
                      onClick={() => handleThemeChange('light')}
                      className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        currentTheme === 'light' 
                          ? 'border-forest-500 bg-forest-50' 
                          : 'border-bark-200 bg-white hover:border-bark-300'
                      }`}
                    >
                      <div className="w-8 h-8 bg-white border-2 border-bark-200 rounded-lg flex items-center justify-center">
                        <div className="w-4 h-4 bg-forest-500 rounded-sm"></div>
                      </div>
                      <div className="text-left">
                        <div className={`font-medium ${currentTheme === 'light' ? 'text-forest-700' : 'text-bark-900'}`}>
                          Light
                        </div>
                        <div className={`text-xs ${currentTheme === 'light' ? 'text-forest-600' : 'text-bark-500'}`}>
                          Forest green theme
                        </div>
                      </div>
                    </button>

                    {/* Dark Theme Option */}
                    <button
                      onClick={() => handleThemeChange('dark')}
                      className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                        currentTheme === 'dark' 
                          ? 'border-darkBlue-500 bg-darkBlue-900/20' 
                          : 'border-darkBg-600 bg-darkBg-700 hover:border-darkBg-500'
                      }`}
                    >
                      <div className="w-8 h-8 bg-darkBg-800 border-2 border-darkBg-600 rounded-lg flex items-center justify-center">
                        <div className="w-4 h-4 bg-darkBlue-400 rounded-sm"></div>
                      </div>
                      <div className="text-left">
                        <div className={`font-medium ${currentTheme === 'dark' ? 'text-darkBlue-200' : 'text-darkBlue-100'}`}>
                          Dark
                        </div>
                        <div className={`text-xs ${currentTheme === 'dark' ? 'text-darkBlue-300' : 'text-darkBlue-400'}`}>
                          Blue dark theme
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Theme Preview */}
            <div>
              <h3 className={`text-lg font-medium mb-4 ${classes.sectionTitle}`}>Preview</h3>
              <div className={`rounded-lg p-4 ${classes.card}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`font-medium ${classes.cardText}`}>Sample Interface</h4>
                  <div className="flex gap-2">
                    <div className={`w-3 h-3 rounded-full ${currentTheme === 'dark' ? 'bg-darkBlue-500' : 'bg-forest-500'}`}></div>
                    <div className={`w-3 h-3 rounded-full ${currentTheme === 'dark' ? 'bg-darkBg-600' : 'bg-bark-300'}`}></div>
                    <div className={`w-3 h-3 rounded-full ${currentTheme === 'dark' ? 'bg-darkBlue-400' : 'bg-forest-400'}`}></div>
                  </div>
                </div>
                <div className={`text-sm ${classes.cardText}`}>
                  This is how your interface will look with the {currentTheme} theme. The colors provide good contrast and readability.
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className={`flex gap-3 pt-4 border-t ${classes.border}`}>
              <button
                onClick={handleSaveSettings}
                className={`btn flex-1 ${classes.button.primary}`}
              >
                Save Settings
              </button>
              <button
                onClick={onClose}
                className={`btn flex-1 ${classes.button.secondary}`}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
