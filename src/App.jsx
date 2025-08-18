/**
 * Birb Code Chat - Main React Application
 * 
 * The main application component that orchestrates the entire code analysis
 * and chat interface. Handles Socket.IO connections, OAuth callbacks, and
 * manages the overall application state.
 * 
 * Features:
 * - Real-time Socket.IO communication
 * - GitHub OAuth integration
 * - Code analysis and chat interface
 * - Session management
 * - Progress tracking
 * 
 * @author NalloVint
 * @license CC BY-NC 4.0
 * @version 1.0.0
 */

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

/**
 * Main application content component
 * Handles Socket.IO initialization and OAuth callbacks
 * @returns {JSX.Element} The main application interface
 */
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
    setAnalysisProgress,
    theme
  } = useApp();

  /**
   * Initialize Socket.IO connection and set up event listeners
   */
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

      newSocket.on('analysis-progress', (data) => {
        console.log('📊 Analysis progress update:', data);
        setAnalysisProgress(data.progress);
      });

      newSocket.on('error', (data) => {
        console.error('Socket error:', data);
      });

      return () => {
        console.log('Cleaning up Socket.IO connection');
        newSocket.disconnect();
      };
    }
  }, []);

  /**
   * Handle GitHub OAuth callback from URL parameters
   */
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const oauthSuccess = urlParams.get('oauth_success');
    const accessToken = urlParams.get('access_token');
    const userParam = urlParams.get('user');
    const oauthError = urlParams.get('oauth_error');
    
    if (code && state) {
      const handleOAuthCallback = async () => {
        try {
          const response = await fetch(`/api/auth/github/callback?code=${code}&state=${state}`);
          const data = await response.json();
          
          if (data.success) {
            localStorage.setItem('github_access_token', data.accessToken);
            localStorage.setItem('github_user', JSON.stringify(data.user));
            
            window.history.replaceState({}, document.title, window.location.pathname);
            
            window.location.reload();
          } else {
            console.error('OAuth callback failed:', data.error);
          }
        } catch (error) {
          console.error('Error handling OAuth callback:', error);
        }
      };
      
      handleOAuthCallback();
    } else if (oauthSuccess && accessToken && userParam) {
      try {
        const user = JSON.parse(decodeURIComponent(userParam));
        localStorage.setItem('github_access_token', accessToken);
        localStorage.setItem('github_user', JSON.stringify(user));
        

        window.history.replaceState({}, document.title, window.location.pathname);
        
        window.location.reload();
      } catch (error) {
        console.error('Error parsing OAuth user data:', error);
      }
    } else if (oauthError) {
      console.error('OAuth error:', decodeURIComponent(oauthError));
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Theme-specific classes
  const getThemeClasses = () => {
    if (theme === 'dark') {
      return {
        body: 'min-h-screen bg-darkBg-900 text-white',
        title: 'text-white',
        subtitle: 'text-darkBlue-300',
        card: 'bg-darkBg-800 border-darkBlue-600',
        icon: 'bg-darkBlue-600',
        cardTitle: 'text-white',
        cardSubtitle: 'text-darkBlue-300'
      };
    } else {
      return {
        body: 'min-h-screen bg-forest-50 text-bark-900',
        title: 'text-bark-900',
        subtitle: 'text-bark-600',
        card: 'bg-white border-forest-200',
        icon: 'bg-forest-600',
        cardTitle: 'text-bark-900',
        cardSubtitle: 'text-bark-600'
      };
    }
  };

  const classes = getThemeClasses();

  return (
    <div className={classes.body}>
      <Header />
      
      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {!currentSession && (
          <div className="mb-8">
            <div className="text-center mb-8">
              <h1 className={`text-4xl font-bold mb-4 ${classes.title}`}>Welcome to Birb Code Chat</h1>
              <p className={`text-xl ${classes.subtitle}`}>Analyze your code with AI assistance</p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
              {hasProjects && (
                <div className={`card ${classes.card}`}>
                  <div className="text-center mb-6">
                    <div className={`w-16 h-16 ${classes.icon} rounded-full flex items-center justify-center mx-auto mb-4`}>
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <h2 className={`text-2xl font-bold mb-2 ${classes.cardTitle}`}>Load Saved Project</h2>
                    <p className={classes.cardSubtitle}>Continue working on a previously analyzed project</p>
                  </div>
                  <ProjectSelector />
                </div>
              )}
              
              <div className={`card ${classes.card}`}>
                <div className="text-center mb-6">
                  <div className={`w-16 h-16 ${classes.icon} rounded-full flex items-center justify-center mx-auto mb-4`}>
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <h2 className={`text-2xl font-bold mb-2 ${classes.cardTitle}`}>New Analysis</h2>
                  <p className={classes.cardSubtitle}>Upload code or connect to a GitHub repository</p>
                </div>
                <UploadSection />
              </div>
            </div>
          </div>
        )}
        
        {analysis && (
          <div className="max-w-7xl mx-auto">
            <AnalysisSection />
          </div>
        )}
        
        {currentSession && (
          <div className="max-w-7xl mx-auto">
            <ProjectSummary />
          </div>
        )}
        
        {currentSession && (
          <div className="max-w-7xl mx-auto">
            <ChatSection />
          </div>
        )}
        

      </main>
      
      {isLoading && <LoadingOverlay />}
      
      {error && <Notification type="error" message={error} />}
    </div>
  );
}

/**
 * Root application component
 * Wraps the main content with the application context provider
 * @returns {JSX.Element} The application with context
 */
function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
