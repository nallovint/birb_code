import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { storage } from '../utils/crypto';

// Initial state
const initialState = {
  currentSession: null,
  analysis: null,
  projectIndex: null,
  projects: {},
  chatMessages: [],
  isLoading: false,
  error: null,
  socket: null,
  password: null,
  analysisProgress: null,
  theme: localStorage.getItem('birbTheme') || 'light',
};

// Action types
const ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  SET_SESSION: 'SET_SESSION',
  SET_ANALYSIS: 'SET_ANALYSIS',
  SET_PROJECT_INDEX: 'SET_PROJECT_INDEX',
  SET_PROJECTS: 'SET_PROJECTS',
  ADD_CHAT_MESSAGE: 'ADD_CHAT_MESSAGE',
  CLEAR_CHAT: 'CLEAR_CHAT',
  SET_SOCKET: 'SET_SOCKET',
  SET_PASSWORD: 'SET_PASSWORD',
  SET_ANALYSIS_PROGRESS: 'SET_ANALYSIS_PROGRESS',
  CLEAR_SESSION: 'CLEAR_SESSION',
  SET_THEME: 'SET_THEME'
};

// Reducer
function appReducer(state, action) {
  switch (action.type) {
    case ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };
    
    case ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, isLoading: false };
    
    case ACTIONS.SET_SESSION:
      return { ...state, currentSession: action.payload };
    
    case ACTIONS.SET_ANALYSIS:
      return { ...state, analysis: action.payload };
    
    case ACTIONS.SET_PROJECT_INDEX:
      return { ...state, projectIndex: action.payload };
    
    case ACTIONS.SET_PROJECTS:
      return { ...state, projects: action.payload };
    
    case ACTIONS.ADD_CHAT_MESSAGE:
      return { 
        ...state, 
        chatMessages: [...state.chatMessages, action.payload] 
      };
    
    case ACTIONS.CLEAR_CHAT:
      return { ...state, chatMessages: [] };
    
    case ACTIONS.SET_SOCKET:
      return { ...state, socket: action.payload };
    
    case ACTIONS.SET_PASSWORD:
      return { ...state, password: action.payload };
    
    case ACTIONS.SET_ANALYSIS_PROGRESS:
      return { ...state, analysisProgress: action.payload };
    
    case ACTIONS.CLEAR_SESSION:
      return { 
        ...state, 
        currentSession: null, 
        analysis: null, 
        projectIndex: null,
        chatMessages: [],
        analysisProgress: null,
      };
    
    case ACTIONS.SET_THEME:
      return { ...state, theme: action.payload };
    
    default:
      return state;
  }
}

// Create context
const AppContext = createContext();

// Provider component
export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load projects and theme on mount
  useEffect(() => {
    const projects = storage.getProjectsList();
    dispatch({ type: ACTIONS.SET_PROJECTS, payload: projects });
    
    // Initialize theme
    const savedTheme = localStorage.getItem('birbTheme') || 'light';
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Actions
  const actions = {
    dispatch,
    setLoading: (loading) => dispatch({ type: ACTIONS.SET_LOADING, payload: loading }),
    
    setError: (error) => dispatch({ type: ACTIONS.SET_ERROR, payload: error }),
    
    setSession: (session) => {
      // Clear any existing project summary caches when setting a new session
      if (session && session.sessionId) {
        const keysToRemove = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('project_summary_')) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
        console.log('Cleared project summary caches for new session');
      }
      dispatch({ type: ACTIONS.SET_SESSION, payload: session });
    },
    
    setAnalysis: (analysis) => dispatch({ type: ACTIONS.SET_ANALYSIS, payload: analysis }),
    
    setProjectIndex: (projectIndex) => dispatch({ type: ACTIONS.SET_PROJECT_INDEX, payload: projectIndex }),
    
    addChatMessage: (message) => dispatch({ type: ACTIONS.ADD_CHAT_MESSAGE, payload: message }),
    
    clearChat: () => dispatch({ type: ACTIONS.CLEAR_CHAT }),
    
    setSocket: (socket) => dispatch({ type: ACTIONS.SET_SOCKET, payload: socket }),
    
    setPassword: (password) => dispatch({ type: ACTIONS.SET_PASSWORD, payload: password }),
    
    setAnalysisProgress: (progress) => dispatch({ type: ACTIONS.SET_ANALYSIS_PROGRESS, payload: progress }),
    
    setTheme: (theme) => dispatch({ type: ACTIONS.SET_THEME, payload: theme }),
    
    clearSession: () => {
      // Clear project summary caches when clearing session
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('project_summary_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      console.log('Cleared project summary caches');
      dispatch({ type: ACTIONS.CLEAR_SESSION });
    },
    
    // Save project
    saveProject: async (projectData, password) => {
      try {
        const projectId = await storage.saveProject(projectData, password);
        const projects = storage.getProjectsList();
        dispatch({ type: ACTIONS.SET_PROJECTS, payload: projects });
        return projectId;
      } catch (error) {
        dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
        throw error;
      }
    },
    
    // Load project
    loadProject: async (projectId, password) => {
      try {
        const projectData = await storage.loadProject(projectId, password);
        if (projectData) {
          // Clear any existing project summary caches when loading a new project
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('project_summary_')) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(key => localStorage.removeItem(key));
          console.log('Cleared project summary caches for new project');
          
          dispatch({ type: ACTIONS.SET_SESSION, payload: projectData.sessionId });
          dispatch({ type: ACTIONS.SET_ANALYSIS, payload: projectData.analysis });
          if (projectData.projectIndex) {
            dispatch({ type: ACTIONS.SET_PROJECT_INDEX, payload: projectData.projectIndex });
          }
          return projectData;
        }
        return null;
      } catch (error) {
        dispatch({ type: ACTIONS.SET_ERROR, payload: error.message });
        return null;
      }
    },
    
    // Delete project
    deleteProject: (projectId) => {
      storage.deleteProject(projectId);
      const projects = storage.getProjectsList();
      dispatch({ type: ACTIONS.SET_PROJECTS, payload: projects });
    },
    
    // Clear all projects
    clearAllProjects: () => {
      storage.clearAllProjects();
      dispatch({ type: ACTIONS.SET_PROJECTS, payload: {} });
    }
  };

  const value = {
    ...state,
    ...actions
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// Hook to use the context
export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
