import React, { useState, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import GitHubBrowser from './GitHubBrowser';
import LoadingModal from './LoadingModal';

export default function UploadSection() {
  const { setLoading, setError, setSession, setAnalysis, saveProject, password, analysisProgress, socket, theme } = useApp();
  const [activeTab, setActiveTab] = useState('local');
  const [selectedRepository, setSelectedRepository] = useState(null);
  const [loadingModal, setLoadingModal] = useState({ isOpen: false, message: '', progress: null });
  const fileInputRef = useRef(null);

  const handleFileUpload = async (file) => {
    if (!file) return;

    setLoadingModal({ 
      isOpen: true, 
      message: 'Analyzing ZIP file...', 
      progress: 0 
    });
    setError(null);

    try {
      const formData = new FormData();
      formData.append('codeZip', file);

      const response = await fetch('/api/analyze-local', {
        method: 'POST',
        body: formData
      });

            const data = await response.json();

      if (response.ok) {
        // Join the session room for progress updates
        if (socket && data.sessionId) {
          socket.emit('join-session', data.sessionId);
        }
        
        setSession({ sessionId: data.sessionId });
        setAnalysis(data.analysis);


      } else {
        throw new Error(data.error || 'Failed to analyze code');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoadingModal({ isOpen: false, message: '', progress: null });
      setLoading(false);
    }
  };

  const handleRepositorySelect = (repo) => {
    setSelectedRepository(repo);
  };

  const handleGitHubAnalysis = async () => {
    if (!selectedRepository) {
      setError('Please select a repository first');
      return;
    }

    // Get the OAuth access token from localStorage
    const accessToken = localStorage.getItem('github_access_token');
    if (!accessToken) {
      setError('GitHub authentication required. Please connect to GitHub first.');
      return;
    }

    setLoadingModal({ 
      isOpen: true, 
      message: `Cloning repository: ${selectedRepository.name}...`, 
      progress: 0 
    });
    setError(null);

    try {
      const response = await fetch('/api/analyze-github', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          repoUrl: selectedRepository.cloneUrl, 
          githubToken: accessToken 
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Join the session room for progress updates
        if (socket && data.sessionId) {
          socket.emit('join-session', data.sessionId);
        }
        
        setSession({ sessionId: data.sessionId });
        setAnalysis(data.analysis);


      } else {
        throw new Error(data.error || 'Failed to analyze repository');
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoadingModal({ isOpen: false, message: '', progress: null });
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type === 'application/zip' || file.name.endsWith('.zip')) {
        handleFileUpload(file);
      } else {
        setError('Please upload a ZIP file');
      }
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        tabActive: 'text-darkBlue-400 border-b-2 border-darkBlue-400',
        tabInactive: 'text-darkBlue-300 hover:text-darkBlue-200',
        tabBorder: 'border-darkBlue-600',
        uploadArea: 'border-dashed border-darkBlue-600 hover:border-darkBlue-400',
        uploadIcon: 'text-darkBlue-400',
        uploadTitle: 'text-white',
        uploadSubtitle: 'text-darkBlue-300',
        card: 'bg-darkBg-700 border-darkBlue-600',
        cardTitle: 'text-white',
        cardSubtitle: 'text-darkBlue-300',
        languageDot: 'bg-darkBlue-400',
        languageText: 'text-darkBlue-300',
        closeButton: 'text-darkBlue-300 hover:text-red-400'
      };
    } else {
      return {
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        tabActive: 'text-forest-600 border-b-2 border-forest-600',
        tabInactive: 'text-bark-500 hover:text-bark-700',
        tabBorder: 'border-forest-200',
        uploadArea: 'border-dashed border-bark-300 hover:border-forest-500',
        uploadIcon: 'text-forest-500',
        uploadTitle: 'text-bark-900',
        uploadSubtitle: 'text-bark-600',
        card: 'bg-bark-100 border-bark-200',
        cardTitle: 'text-bark-900',
        cardSubtitle: 'text-bark-600',
        languageDot: 'bg-forest-500',
        languageText: 'text-bark-600',
        closeButton: 'text-bark-500 hover:text-red-500'
      };
    }
  };

  const classes = getThemeClasses();

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className={`text-2xl font-bold mb-2 ${classes.title}`}>Analyze Your Code</h2>
          <p className={classes.subtitle}>Upload a ZIP file or connect to a GitHub repository</p>
        </div>
      </div>

      {/* Tabs */}
      <div className={`flex border-b ${classes.tabBorder} mb-6`}>
        <button
          onClick={() => setActiveTab('local')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'local'
              ? classes.tabActive
              : classes.tabInactive
          }`}
        >
          <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          Local Upload
        </button>
        <button
          onClick={() => setActiveTab('github')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'github'
              ? classes.tabActive
              : classes.tabInactive
          }`}
        >
          <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          GitHub Repository
        </button>
      </div>

      {/* Local Upload Tab */}
      {activeTab === 'local' && (
        <div className="space-y-6">
          <div
            className={`border-2 ${classes.uploadArea} rounded-lg p-8 text-center transition-colors cursor-pointer`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <svg className={`w-12 h-12 ${classes.uploadIcon} mx-auto mb-4`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <h3 className={`text-lg font-medium mb-2 ${classes.uploadTitle}`}>Upload ZIP File</h3>
            <p className={`${classes.uploadSubtitle} mb-4`}>Drag and drop your code ZIP file here, or click to browse</p>
            <button className="btn btn-primary">
              Choose File
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip"
              onChange={(e) => handleFileUpload(e.target.files[0])}
              className="hidden"
            />
          </div>
        </div>
      )}

      {/* GitHub Tab */}
      {activeTab === 'github' && (
        <div className="space-y-6">
          {/* GitHub Browser */}
          <GitHubBrowser onRepositorySelect={handleRepositorySelect} />
          
          {/* Selected Repository */}
          {selectedRepository ? (
            <div className="card">
              <h3 className={`text-lg font-medium mb-4 ${classes.cardTitle}`}>Selected Repository</h3>
              <div className={`${classes.card} rounded-lg p-4`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className={`font-medium ${classes.cardTitle}`}>{selectedRepository.fullName || selectedRepository.name}</h4>
                    <p className={`text-sm ${classes.cardSubtitle}`}>{selectedRepository.description}</p>
                    <div className={`flex items-center gap-4 mt-2 text-xs ${classes.languageText}`}>
                      {selectedRepository.language && (
                        <span className="flex items-center gap-1">
                          <div className={`w-2 h-2 ${classes.languageDot} rounded-full`}></div>
                          {selectedRepository.language}
                        </span>
                      )}
                      <span>⭐ {selectedRepository.stars}</span>
                      <span>🔄 {selectedRepository.forks}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRepository(null)}
                    className={`${classes.closeButton} transition-colors`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              
              <div className="mt-4">
                <button
                  onClick={handleGitHubAnalysis}
                  disabled={!selectedRepository}
                  className="btn btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
                  </svg>
                  Analyze Repository
                </button>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="text-center py-8">
                <div className={`w-16 h-16 ${theme === 'dark' ? 'bg-darkBg-700' : 'bg-bark-200'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <svg className={`w-8 h-8 ${theme === 'dark' ? 'text-darkBlue-400' : 'text-bark-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                </div>
                <h3 className={`text-lg font-medium mb-2 ${classes.cardTitle}`}>Select a Repository</h3>
                <p className={classes.cardSubtitle}>Browse your repositories above and click on one to select it for analysis</p>
              </div>
            </div>
          )}
        </div>
      )}
      
            {/* Loading Modal */}
      <LoadingModal 
        isOpen={loadingModal.isOpen} 
        message={loadingModal.message} 
        progress={loadingModal.progress}
        analysisProgress={analysisProgress}
      />
    </div>
  );
}
