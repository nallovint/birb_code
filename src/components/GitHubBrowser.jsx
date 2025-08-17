import React, { useState, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

export default function GitHubBrowser({ onRepositorySelect }) {
  const { setError, setLoading } = useApp();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [repositories, setRepositories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSearching, setIsSearching] = useState(false);

  // Check if we have a stored access token
  useEffect(() => {
    const storedToken = localStorage.getItem('github_access_token');
    const storedUser = localStorage.getItem('github_user');
    
    if (storedToken && storedUser) {
      setAccessToken(storedToken);
      setUser(JSON.parse(storedUser));
      setIsAuthenticated(true);
      loadUserRepositories(storedToken);
    }
  }, []);

  const handleGitHubAuth = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/auth/github');
      const data = await response.json();
      
      if (data.authUrl) {
        // Store state for verification
        localStorage.setItem('github_oauth_state', data.state);
        // Redirect to GitHub
        window.location.href = data.authUrl;
      }
    } catch (error) {
      console.error('GitHub auth error:', error);
      setError('Failed to start GitHub authentication');
    } finally {
      setLoading(false);
    }
  };

  const loadUserRepositories = async (token, page = 1) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/github/repositories?accessToken=${token}&page=${page}&perPage=30`);
      const data = await response.json();
      
      if (data.repositories) {
        setRepositories(data.repositories);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error('Error loading repositories:', error);
      setError('Failed to load repositories');
    } finally {
      setLoading(false);
    }
  };

  const searchRepositories = async (query, page = 1) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);
      const response = await fetch(`/api/github/search?accessToken=${accessToken}&query=${encodeURIComponent(query)}&page=${page}&perPage=30`);
      const data = await response.json();
      
      if (data.repositories) {
        setSearchResults(data.repositories);
      }
    } catch (error) {
      console.error('Error searching repositories:', error);
      setError('Failed to search repositories');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    searchRepositories(searchQuery);
  };

  const handleRepositorySelect = (repo) => {
    onRepositorySelect(repo);
  };

  const handleLogout = () => {
    localStorage.removeItem('github_access_token');
    localStorage.removeItem('github_user');
    setIsAuthenticated(false);
    setUser(null);
    setAccessToken(null);
    setRepositories([]);
    setSearchResults([]);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatSize = (size) => {
    if (size < 1024) return `${size} KB`;
    return `${(size / 1024).toFixed(1)} MB`;
  };

  if (!isAuthenticated) {
    return (
      <div className="card">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Connect to GitHub</h2>
          <p className="text-dark-400">Browse and analyze your repositories</p>
        </div>
        
        <button
          onClick={handleGitHubAuth}
          className="btn btn-primary w-full"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
          </svg>
          Connect with GitHub
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img 
            src={user?.avatar_url} 
            alt={user?.login} 
            className="w-10 h-10 rounded-full"
          />
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name || user?.login}</h2>
            <p className="text-sm text-dark-400">@{user?.login}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="btn btn-secondary btn-sm"
        >
          Logout
        </button>
      </div>

      {/* Search */}
      <div className="card">
        <h3 className="text-lg font-medium text-white mb-4">Search Repositories</h3>
        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search repositories..."
            className="input flex-1"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="btn btn-primary"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </form>
      </div>

      {/* Repository Lists */}
      <div className="space-y-6">
        {/* User Repositories */}
        <div className="card w-full">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-white">Your Repositories</h3>
            <button
              onClick={() => loadUserRepositories(accessToken, 1)}
              className="btn btn-secondary btn-sm"
            >
              Refresh
            </button>
          </div>
          
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {repositories.map((repo) => (
              <div
                key={repo.id}
                className="bg-dark-700 border border-dark-600 rounded-lg p-3 hover:border-primary-500 hover:border-opacity-50 transition-all duration-200 cursor-pointer"
                onClick={() => handleRepositorySelect(repo)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-white truncate">{repo.name}</h4>
                    <p className="text-sm text-dark-400 truncate">{repo.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-dark-400">
                      {repo.language && (
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                          {repo.language}
                        </span>
                      )}
                      <span>⭐ {repo.stars}</span>
                      <span>🔄 {repo.forks}</span>
                      <span>📅 {formatDate(repo.updatedAt)}</span>
                    </div>
                  </div>
                  {repo.private && (
                    <span className="text-xs bg-dark-600 text-dark-300 px-2 py-1 rounded">
                      Private
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Search Results */}
        {searchQuery && (
          <div className="card w-full">
            <h3 className="text-lg font-medium text-white mb-4">Search Results</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {searchResults.map((repo) => (
                <div
                  key={repo.id}
                  className="bg-dark-700 border border-dark-600 rounded-lg p-3 hover:border-primary-500 hover:border-opacity-50 transition-all duration-200 cursor-pointer"
                  onClick={() => handleRepositorySelect(repo)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-white truncate">{repo.fullName}</h4>
                      <p className="text-sm text-dark-400 truncate">{repo.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-dark-400">
                        {repo.language && (
                          <span className="flex items-center gap-1">
                            <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                            {repo.language}
                          </span>
                        )}
                        <span>⭐ {repo.stars}</span>
                        <span>🔄 {repo.forks}</span>
                        <span>📅 {formatDate(repo.updatedAt)}</span>
                      </div>
                    </div>
                    {repo.private && (
                      <span className="text-xs bg-dark-600 text-dark-300 px-2 py-1 rounded">
                        Private
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
