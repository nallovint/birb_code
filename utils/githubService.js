const { Octokit } = require('octokit');
const fs = require('fs-extra');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * GitHub service for repository operations
 */
class GitHubService {
  constructor(token) {
    this.octokit = new Octokit({
      auth: token
    });
    this.token = token;
  }

  /**
   * Clone a GitHub repository
   * @param {string} repoUrl - Repository URL
   * @param {string} targetPath - Target directory path
   * @returns {Promise<void>}
   */
  async cloneRepository(repoUrl, targetPath) {
    try {
      // Ensure target directory exists
      await fs.ensureDir(targetPath);
      
      // Parse repository URL
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      // Clone using git command with token authentication
      const cloneUrl = `https://${this.token}@github.com/${repoInfo.owner}/${repoInfo.repo}.git`;
      
      console.log(`Cloning repository: ${repoInfo.owner}/${repoInfo.repo}`);
      
      const { stdout, stderr } = await execAsync(`git clone ${cloneUrl} ${targetPath}`, {
        cwd: path.dirname(targetPath)
      });

      if (stderr && !stderr.includes('Cloning into')) {
        console.error('Git clone stderr:', stderr);
      }

      console.log('Repository cloned successfully');
      
      // Clean up .git directory to save space
      const gitDir = path.join(targetPath, '.git');
      if (await fs.pathExists(gitDir)) {
        await fs.remove(gitDir);
      }

    } catch (error) {
      console.error('Error cloning repository:', error);
      throw new Error(`Failed to clone repository: ${error.message}`);
    }
  }

  /**
   * Parse GitHub repository URL
   * @param {string} repoUrl - Repository URL
   * @returns {Object|null} Parsed repository info
   */
  parseRepoUrl(repoUrl) {
    // Handle different GitHub URL formats
    const patterns = [
      /^https?:\/\/github\.com\/([^\/]+)\/([^\/]+?)(?:\.git)?\/?$/,
      /^git@github\.com:([^\/]+)\/([^\/]+?)(?:\.git)?\/?$/,
      /^([^\/]+)\/([^\/]+)$/
    ];

    for (const pattern of patterns) {
      const match = repoUrl.match(pattern);
      if (match) {
        return {
          owner: match[1],
          repo: match[2].replace('.git', '')
        };
      }
    }

    return null;
  }

  /**
   * Get repository information
   * @param {string} repoUrl - Repository URL
   * @returns {Promise<Object>} Repository information
   */
  async getRepositoryInfo(repoUrl) {
    try {
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      const { data } = await this.octokit.rest.repos.get({
        owner: repoInfo.owner,
        repo: repoInfo.repo
      });

      return {
        name: data.name,
        fullName: data.full_name,
        description: data.description,
        language: data.language,
        stars: data.stargazers_count,
        forks: data.forks_count,
        size: data.size,
        defaultBranch: data.default_branch,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        url: data.html_url,
        cloneUrl: data.clone_url
      };
    } catch (error) {
      console.error('Error getting repository info:', error);
      throw new Error(`Failed to get repository information: ${error.message}`);
    }
  }

  /**
   * Get repository contents
   * @param {string} repoUrl - Repository URL
   * @param {string} path - Path within repository (optional)
   * @returns {Promise<Array>} Repository contents
   */
  async getRepositoryContents(repoUrl, filePath = '') {
    try {
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      const { data } = await this.octokit.rest.repos.getContent({
        owner: repoInfo.owner,
        repo: repoInfo.repo,
        path: filePath
      });

      return Array.isArray(data) ? data : [data];
    } catch (error) {
      console.error('Error getting repository contents:', error);
      throw new Error(`Failed to get repository contents: ${error.message}`);
    }
  }

  /**
   * Get repository languages
   * @param {string} repoUrl - Repository URL
   * @returns {Promise<Object>} Language statistics
   */
  async getRepositoryLanguages(repoUrl) {
    try {
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      const { data } = await this.octokit.rest.repos.listLanguages({
        owner: repoInfo.owner,
        repo: repoInfo.repo
      });

      return data;
    } catch (error) {
      console.error('Error getting repository languages:', error);
      throw new Error(`Failed to get repository languages: ${error.message}`);
    }
  }

  /**
   * Get repository topics
   * @param {string} repoUrl - Repository URL
   * @returns {Promise<Array>} Repository topics
   */
  async getRepositoryTopics(repoUrl) {
    try {
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      const { data } = await this.octokit.rest.repos.getAllTopics({
        owner: repoInfo.owner,
        repo: repoInfo.repo
      });

      return data.names;
    } catch (error) {
      console.error('Error getting repository topics:', error);
      throw new Error(`Failed to get repository topics: ${error.message}`);
    }
  }

  /**
   * Get repository README
   * @param {string} repoUrl - Repository URL
   * @returns {Promise<string>} README content
   */
  async getRepositoryReadme(repoUrl) {
    try {
      const repoInfo = this.parseRepoUrl(repoUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub repository URL');
      }

      const { data } = await this.octokit.rest.repos.getReadme({
        owner: repoInfo.owner,
        repo: repoInfo.repo
      });

      // Decode content from base64
      return Buffer.from(data.content, 'base64').toString('utf8');
    } catch (error) {
      console.error('Error getting repository README:', error);
      return null; // README might not exist
    }
  }

  /**
   * Validate GitHub token
   * @returns {Promise<boolean>} Whether token is valid
   */
  async validateToken() {
    try {
      const { data } = await this.octokit.rest.users.getAuthenticated();
      return !!data.login;
    } catch (error) {
      console.error('Error validating GitHub token:', error);
      return false;
    }
  }

  /**
   * Get user information
   * @returns {Promise<Object>} User information
   */
  async getUserInfo() {
    try {
      const { data } = await this.octokit.rest.users.getAuthenticated();
      return {
        login: data.login,
        name: data.name,
        email: data.email,
        avatarUrl: data.avatar_url,
        publicRepos: data.public_repos,
        followers: data.followers,
        following: data.following
      };
    } catch (error) {
      console.error('Error getting user info:', error);
      throw new Error(`Failed to get user information: ${error.message}`);
    }
  }

  /**
   * Search repositories
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Object>} Search results
   */
  async searchRepositories(query, options = {}) {
    try {
      const { data } = await this.octokit.rest.search.repos({
        q: query,
        sort: options.sort || 'stars',
        order: options.order || 'desc',
        per_page: options.perPage || 10,
        page: options.page || 1
      });

      return {
        totalCount: data.total_count,
        items: data.items.map(item => ({
          name: item.name,
          fullName: item.full_name,
          description: item.description,
          language: item.language,
          stars: item.stargazers_count,
          forks: item.forks_count,
          url: item.html_url,
          cloneUrl: item.clone_url
        }))
      };
    } catch (error) {
      console.error('Error searching repositories:', error);
      throw new Error(`Failed to search repositories: ${error.message}`);
    }
  }
}

module.exports = {
  GitHubService
};
