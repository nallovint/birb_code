import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';

export default function SettingsModal({ onClose }) {
  const { 
    projects, 
    clearAllProjects, 
    password,
    setPassword 
  } = useApp();
  
  const [groqApiKey, setGroqApiKey] = useState('');
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [autoSaveSettings, setAutoSaveSettings] = useState(true);
  const [enableNotifications, setEnableNotifications] = useState(true);

  const handleClearAllProjects = () => {
    if (confirm('Are you sure you want to clear all saved projects? This action cannot be undone.')) {
      clearAllProjects();
    }
  };

  const handleSaveSettings = () => {
    // Save settings to localStorage
    localStorage.setItem('groqApiKey', groqApiKey);
    localStorage.setItem('autoSaveSettings', autoSaveSettings.toString());
    localStorage.setItem('enableNotifications', enableNotifications.toString());
    
    // Close modal
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Settings</h2>
            <button
              onClick={onClose}
              className="text-dark-400 hover:text-dark-200 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-6">
            {/* API Configuration */}
            <div>
              <h3 className="text-lg font-medium text-white mb-4">API Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="groqApiKey" className="block text-sm font-medium text-dark-200 mb-2">
                    Groq API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showGroqKey ? 'text' : 'password'}
                      id="groqApiKey"
                      value={groqApiKey}
                      onChange={(e) => setGroqApiKey(e.target.value)}
                      placeholder="Enter your Groq API key"
                      className="input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGroqKey(!showGroqKey)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-dark-400 hover:text-dark-200"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        {showGroqKey ? (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        )}
                      </svg>
                    </button>
                  </div>
                  <p className="text-xs text-dark-400 mt-1">
                    <a href="https://console.groq.com/" target="_blank" rel="noopener noreferrer" className="text-primary-400 hover:underline">
                      Get your API key from Groq Console
                    </a>
                  </p>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div>
              <h3 className="text-lg font-medium text-white mb-4">Preferences</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="autoSaveSettings"
                    checked={autoSaveSettings}
                    onChange={(e) => setAutoSaveSettings(e.target.checked)}
                    className="rounded border-dark-600 bg-dark-800 text-primary-600 focus:ring-primary-500"
                  />
                  <label htmlFor="autoSaveSettings" className="text-sm font-medium text-white">
                    Auto-save settings
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="enableNotifications"
                    checked={enableNotifications}
                    onChange={(e) => setEnableNotifications(e.target.checked)}
                    className="rounded border-dark-600 bg-dark-800 text-primary-600 focus:ring-primary-500"
                  />
                  <label htmlFor="enableNotifications" className="text-sm font-medium text-white">
                    Enable notifications
                  </label>
                </div>
              </div>
            </div>

            {/* Project Management */}
            <div>
              <h3 className="text-lg font-medium text-white mb-4">Project Management</h3>
              <div className="bg-dark-700 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium text-white mb-1">Saved Projects</h4>
                    <p className="text-dark-400 text-sm">
                      {Object.keys(projects).length} project{Object.keys(projects).length !== 1 ? 's' : ''} stored
                    </p>
                  </div>
                  <button
                    onClick={handleClearAllProjects}
                    className="btn btn-danger btn-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Clear All
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t border-dark-600">
              <button
                onClick={handleSaveSettings}
                className="btn btn-primary flex-1"
              >
                Save Settings
              </button>
              <button
                onClick={onClose}
                className="btn btn-secondary flex-1"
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
