import React, { useState, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import GitHubBrowser from './GitHubBrowser';
import LoadingModal from './LoadingModal';

export default function UploadSection() {
  const { setLoading, setError, setSession, setAnalysis, saveProject, password } = useApp();
  const [activeTab, setActiveTab] = useState('local');
  const [saveCredentials, setSaveCredentials] = useState(false);
  const [projectPassword, setProjectPassword] = useState('');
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
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setLoadingModal(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 10, 90)
        }));
      }, 200);

      const formData = new FormData();
      formData.append('codeZip', file);

      const response = await fetch('/api/analyze-local', {
        method: 'POST',
        body: formData
      });

      clearInterval(progressInterval);
      setLoadingModal(prev => ({ ...prev, progress: 100 }));

      const data = await response.json();

      if (response.ok) {
        setSession(data.sessionId);
        setAnalysis(data.analysis);

        // Ask if user wants to save project
        if (saveCredentials && projectPassword) {
          try {
            await saveProject({
              id: data.sessionId,
              name: file.name.replace('.zip', ''),
              type: 'local',
              sessionId: data.sessionId,
              analysis: data.analysis
            }, projectPassword);
          } catch (error) {
            console.error('Failed to save project:', error);
          }
        }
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
      // Simulate progress updates for cloning
      const progressInterval = setInterval(() => {
        setLoadingModal(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 15, 85)
        }));
      }, 300);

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

      clearInterval(progressInterval);
      setLoadingModal(prev => ({ ...prev, message: 'Analyzing repository...', progress: 90 }));

      const data = await response.json();

      if (response.ok) {
        setLoadingModal(prev => ({ ...prev, progress: 100 }));
        
        setSession(data.sessionId);
        setAnalysis(data.analysis);

        // Ask if user wants to save project
        if (saveCredentials && projectPassword) {
          try {
            await saveProject({
              id: data.sessionId,
              name: selectedRepository.name,
              type: 'github',
              repoUrl: selectedRepository.cloneUrl,
              sessionId: data.sessionId,
              analysis: data.analysis
            }, projectPassword);
          } catch (error) {
            console.error('Failed to save project:', error);
          }
        }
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

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Analyze Your Code</h2>
          <p className="text-dark-400">Upload a ZIP file or connect to a GitHub repository</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-forest-200 mb-6">
        <button
          onClick={() => setActiveTab('local')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'local'
              ? 'text-forest-600 border-b-2 border-forest-600'
              : 'text-bark-500 hover:text-bark-700'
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
                ? 'text-forest-600 border-b-2 border-forest-600'
                : 'text-bark-500 hover:text-bark-700'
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
            className="border-2 border-dashed border-dark-600 rounded-lg p-8 text-center hover:border-primary-500 transition-colors cursor-pointer"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <svg className="w-12 h-12 text-forest-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <h3 className="text-lg font-medium text-bark-900 mb-2">Upload ZIP File</h3>
            <p className="text-bark-600 mb-4">Drag and drop your code ZIP file here, or click to browse</p>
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

          {/* Save Project Options */}
          <div className="bg-forest-50 rounded-lg p-4 border border-forest-200">
            <div className="flex items-center gap-3 mb-4">
              <input
                type="checkbox"
                id="saveLocal"
                checked={saveCredentials}
                onChange={(e) => setSaveCredentials(e.target.checked)}
                className="rounded border-forest-300 bg-white text-forest-600 focus:ring-forest-500"
              />
              <label htmlFor="saveLocal" className="text-sm font-medium text-bark-900">
                Save this project for later
              </label>
            </div>
            {saveCredentials && (
              <div>
                <label htmlFor="localPassword" className="block text-sm font-medium text-bark-700 mb-2">
                  Password to encrypt project data
                </label>
                <input
                  type="password"
                  id="localPassword"
                  value={projectPassword}
                  onChange={(e) => setProjectPassword(e.target.value)}
                  placeholder="Enter a password"
                  className="input"
                />
              </div>
            )}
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
              <h3 className="text-lg font-medium text-white mb-4">Selected Repository</h3>
              <div className="bg-forest-50 border border-forest-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-bark-900">{selectedRepository.fullName || selectedRepository.name}</h4>
                    <p className="text-sm text-bark-600">{selectedRepository.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-bark-600">
                      {selectedRepository.language && (
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-forest-500 rounded-full"></div>
                          {selectedRepository.language}
                        </span>
                      )}
                      <span>⭐ {selectedRepository.stars}</span>
                      <span>🔄 {selectedRepository.forks}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRepository(null)}
                    className="text-bark-500 hover:text-red-500 transition-colors"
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
                <div className="w-16 h-16 bg-dark-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-dark-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-white mb-2">Select a Repository</h3>
                <p className="text-dark-400">Browse your repositories above and click on one to select it for analysis</p>
              </div>
            </div>
          )}

          {/* Save Project Options */}
          <div className="bg-dark-700 rounded-lg p-4">
            <div className="flex items-center gap-3 mb-4">
              <input
                type="checkbox"
                id="saveGithub"
                checked={saveCredentials}
                onChange={(e) => setSaveCredentials(e.target.checked)}
                className="rounded border-dark-600 bg-dark-800 text-primary-600 focus:ring-primary-500"
              />
              <label htmlFor="saveGithub" className="text-sm font-medium text-white">
                Save this project for later
              </label>
            </div>
            {saveCredentials && (
              <div>
                <label htmlFor="githubPassword" className="block text-sm font-medium text-dark-200 mb-2">
                  Password to encrypt project data
                </label>
                <input
                  type="password"
                  id="githubPassword"
                  value={projectPassword}
                  onChange={(e) => setProjectPassword(e.target.value)}
                  placeholder="Enter a password"
                  className="input"
                />
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Loading Modal */}
      <LoadingModal 
        isOpen={loadingModal.isOpen}
        message={loadingModal.message}
        progress={loadingModal.progress}
      />
    </div>
  );
}
