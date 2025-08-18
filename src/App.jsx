import React, { useEffect } from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import Header from './components/Header';
import ProjectSelector from './components/ProjectSelector';
import UploadSection from './components/UploadSection';
import AnalysisSection from './components/AnalysisSection';
import ProjectSummary from './components/ProjectSummary';
import ChatSection from './components/ChatSection';
import config from './config';

import LoadingOverlay from './components/LoadingOverlay';
import Notification from './components/Notification';

function AppContent() {
  const { 
    currentSession, 
    analysis, 
    isLoading, 
    error, 
    socket, 
    setSocket,
    projects,
    hasProjects,
    setAnalysisProgress
  } = useApp();

  // Initialize Socket.IO
  useEffect(() => {
    if (!socket && window.io) {
      console.log('Initializing Socket.IO connection...');
      const newSocket = window.io(config.socketUrl, {
        transports: ['polling', 'websocket'],
        timeout: 20000,
        forceNew: true
      });
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('✅ Connected to server via Socket.IO');
      });

      newSocket.on('connect_error', (error) => {
        console.error('❌ Socket.IO connection error:', error);
      });

      newSocket.on('disconnect', (reason) => {
        console.log('🔌 Socket.IO disconnected:', reason);
      });

      // Listen for analysis progress updates
      newSocket.on('analysis-progress', (data) => {
        console.log('📊 Analysis progress update:', data);
        setAnalysisProgress(data.progress);
      });

      // Chat responses are handled in ChatSection component

      newSocket.on('error', (data) => {
        console.error('Socket error:', data);
      });

      return () => {
        console.log('Cleaning up Socket.IO connection');
        newSocket.disconnect();
      };
    }
  }, []); // Remove socket and setSocket from dependencies

  // Handle GitHub OAuth callback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const oauthSuccess = urlParams.get('oauth_success');
    const accessToken = urlParams.get('access_token');
    const userParam = urlParams.get('user');
    const oauthError = urlParams.get('oauth_error');
    
    if (code && state) {
      // Handle OAuth callback via API (fallback for production)
      const handleOAuthCallback = async () => {
        try {
          const response = await fetch(`/api/auth/github/callback?code=${code}&state=${state}`);
          const data = await response.json();
          
          if (data.success) {
            // Store the access token and user info
            localStorage.setItem('github_access_token', data.accessToken);
            localStorage.setItem('github_user', JSON.stringify(data.user));
            
            // Clear URL parameters
            window.history.replaceState({}, document.title, window.location.pathname);
            
            // Reload the page to show the authenticated state
            window.location.reload();
          } else {
            console.error('OAuth callback failed:', data.error);
          }
        } catch (error) {
          console.error('Error handling OAuth callback:', error);
        }
      };
      
      handleOAuthCallback();
    } else if (oauthSuccess === 'true' && accessToken && userParam) {
      // Handle OAuth success from redirect (development mode)
      try {
        const user = JSON.parse(decodeURIComponent(userParam));
        
        // Store the access token and user info
        localStorage.setItem('github_access_token', accessToken);
        localStorage.setItem('github_user', JSON.stringify(user));
        
        // Clear URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
        
        // Reload the page to show the authenticated state
        window.location.reload();
      } catch (error) {
        console.error('Error handling OAuth success:', error);
      }
    } else if (oauthError) {
      // Handle OAuth error from redirect
      console.error('OAuth error:', decodeURIComponent(oauthError));
      
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  return (
    <div className="min-h-screen bg-forest-50 text-bark-900">
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Welcome Section with Project Options */}
        {!currentSession && (
          <div className="mb-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-bark-900 mb-4">Welcome to Birb Code Chat</h1>
              <p className="text-xl text-bark-600">Analyze your code with AI assistance</p>
            </div>
            
            {/* Project Options */}
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
              {/* Load Saved Projects */}
              {hasProjects && (
                <div className="card">
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-forest-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-bark-900 mb-2">Load Saved Project</h2>
                    <p className="text-bark-600">Continue working on a previously analyzed project</p>
                  </div>
                  <ProjectSelector />
                </div>
              )}
              
              {/* New Analysis */}
              <div className="card">
                                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-moss-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-bark-900 mb-2">New Analysis</h2>
                    <p className="text-bark-600">Upload code or connect to a GitHub repository</p>
                  </div>
                <UploadSection />
              </div>
            </div>
          </div>
        )}
        
        {/* Analysis Section - Show when analysis is available */}
        {analysis && (
          <div className="max-w-7xl mx-auto">
            <AnalysisSection />
          </div>
        )}
        
        {/* Project Summary - Show when session is active */}
        {currentSession && (
          <div className="max-w-7xl mx-auto">
            <ProjectSummary />
          </div>
        )}
        
        {/* Chat Section - Show when session is active */}
        {currentSession && (
          <div className="max-w-7xl mx-auto">
            <ChatSection />
          </div>
        )}
        

      </main>
      
      {/* Loading Overlay */}
      {isLoading && <LoadingOverlay />}
      
      {/* Error Notification */}
      {error && <Notification type="error" message={error} />}
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
