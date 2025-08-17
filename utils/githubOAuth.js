const axios = require('axios');

class GitHubOAuth {
  constructor(serverPort = null) {
    this.clientId = process.env.GITHUB_CLIENT_ID;
    this.clientSecret = process.env.GITHUB_CLIENT_SECRET;
    
    // Use dynamic port if provided, otherwise fall back to environment variable
    if (serverPort) {
      // In development mode, use the frontend port (5173) for OAuth callback
      // since the frontend handles the callback and proxies to backend
      const isDevelopment = process.env.NODE_ENV !== 'production' || process.env.NODE_ENV === 'development';
      const callbackPort = isDevelopment ? 5173 : serverPort;
      this.redirectUri = `http://localhost:${callbackPort}/api/auth/github/callback`;
      console.log(`GitHub OAuth redirect URI: ${this.redirectUri} (development: ${isDevelopment})`);
    } else {
      this.redirectUri = process.env.GITHUB_REDIRECT_URI || 'http://localhost:3001/api/auth/github/callback';
    }
  }

  /**
   * Generate GitHub OAuth URL
   * @param {string} state - CSRF protection state
   * @returns {string} OAuth URL
   */
  getAuthUrl(state) {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: 'repo read:user',
      state: state
    });

    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   * @param {string} code - Authorization code from GitHub
   * @returns {Promise<string>} Access token
   */
  async getAccessToken(code) {
    try {
      const response = await axios.post('https://github.com/login/oauth/access_token', {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code: code
      }, {
        headers: {
          'Accept': 'application/json'
        }
      });

      if (response.data.error) {
        throw new Error(response.data.error_description || response.data.error);
      }

      return response.data.access_token;
    } catch (error) {
      console.error('Error getting access token:', error);
      throw new Error('Failed to get access token');
    }
  }

  /**
   * Get user information
   * @param {string} accessToken - GitHub access token
   * @returns {Promise<Object>} User information
   */
  async getUserInfo(accessToken) {
    try {
      const response = await axios.get('https://api.github.com/user', {
        headers: {
          'Authorization': `token ${accessToken}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error getting user info:', error);
      throw new Error('Failed to get user information');
    }
  }

  /**
   * Get user's repositories
   * @param {string} accessToken - GitHub access token
   * @param {number} page - Page number (default: 1)
   * @param {number} perPage - Items per page (default: 30)
   * @returns {Promise<Array>} List of repositories
   */
  async getUserRepositories(accessToken, page = 1, perPage = 30) {
    try {
      const response = await axios.get(`https://api.github.com/user/repos`, {
        headers: {
          'Authorization': `token ${accessToken}`,
          'Accept': 'application/vnd.github.v3+json'
        },
        params: {
          sort: 'updated',
          direction: 'desc',
          page: page,
          per_page: perPage
        }
      });

      return response.data.map(repo => ({
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        size: repo.size,
        private: repo.private,
        fork: repo.fork,
        updatedAt: repo.updated_at,
        url: repo.html_url,
        cloneUrl: repo.clone_url,
        defaultBranch: repo.default_branch
      }));
    } catch (error) {
      console.error('Error getting user repositories:', error);
      throw new Error('Failed to get user repositories');
    }
  }

  /**
   * Search repositories
   * @param {string} accessToken - GitHub access token
   * @param {string} query - Search query
   * @param {number} page - Page number (default: 1)
   * @param {number} perPage - Items per page (default: 30)
   * @returns {Promise<Array>} List of repositories
   */
  async searchRepositories(accessToken, query, page = 1, perPage = 30) {
    try {
      const response = await axios.get(`https://api.github.com/search/repositories`, {
        headers: {
          'Authorization': `token ${accessToken}`,
          'Accept': 'application/vnd.github.v3+json'
        },
        params: {
          q: query,
          sort: 'updated',
          order: 'desc',
          page: page,
          per_page: perPage
        }
      });

      return response.data.items.map(repo => ({
        id: repo.id,
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description,
        language: repo.language,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        size: repo.size,
        private: repo.private,
        fork: repo.fork,
        updatedAt: repo.updated_at,
        url: repo.html_url,
        cloneUrl: repo.clone_url,
        defaultBranch: repo.default_branch
      }));
    } catch (error) {
      console.error('Error searching repositories:', error);
      throw new Error('Failed to search repositories');
    }
  }
}

module.exports = { GitHubOAuth };
