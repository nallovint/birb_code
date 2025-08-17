// Encryption utilities for credential and project storage
export const cryptoUtils = {
  /**
   * Generate encryption key from password
   * @param {string} password - User password
   * @returns {Promise<CryptoKey>} Encryption key
   */
  async generateKey(password) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );
    
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('birb-code-chat-salt'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
  },

  /**
   * Encrypt data
   * @param {string} data - Data to encrypt
   * @param {CryptoKey} key - Encryption key
   * @returns {Promise<string>} Encrypted data as base64
   */
  async encrypt(data, key) {
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(data)
    );
    
    const encryptedArray = new Uint8Array(encrypted);
    const combined = new Uint8Array(iv.length + encryptedArray.length);
    combined.set(iv);
    combined.set(encryptedArray, iv.length);
    
    return btoa(String.fromCharCode(...combined));
  },

  /**
   * Decrypt data
   * @param {string} encryptedData - Encrypted data as base64
   * @param {CryptoKey} key - Encryption key
   * @returns {Promise<string>} Decrypted data
   */
  async decrypt(encryptedData, key) {
    const combined = new Uint8Array(
      atob(encryptedData).split('').map(char => char.charCodeAt(0))
    );
    
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);
    
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      encrypted
    );
    
    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  }
};

// Enhanced credential and project storage
export const storage = {
  /**
   * Save encrypted project data
   * @param {Object} projectData - Project data to save
   * @param {string} password - Encryption password
   */
  async saveProject(projectData, password) {
    try {
      const key = await cryptoUtils.generateKey(password);
      const data = JSON.stringify(projectData);
      const encrypted = await cryptoUtils.encrypt(data, key);
      
      const projects = this.getProjectsList();
      const projectId = projectData.id || Date.now().toString();
      
      projects[projectId] = {
        id: projectId,
        name: projectData.name || projectData.repoUrl,
        repoUrl: projectData.repoUrl,
        type: projectData.type, // 'github' or 'local'
        lastAccessed: new Date().toISOString(),
        encrypted: encrypted
      };
      
      localStorage.setItem('birbProjects', JSON.stringify(projects));
      
      // Store password hash for verification
      const passwordHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
      localStorage.setItem('birbPasswordHash', btoa(String.fromCharCode(...new Uint8Array(passwordHash))));
      
      return projectId;
    } catch (error) {
      console.error('Error saving project:', error);
      throw new Error('Failed to save project');
    }
  },

  /**
   * Load and decrypt project data
   * @param {string} projectId - Project ID
   * @param {string} password - Encryption password
   * @returns {Promise<Object|null>} Decrypted project data or null
   */
  async loadProject(projectId, password) {
    try {
      const projects = this.getProjectsList();
      const project = projects[projectId];
      
      if (!project) return null;
      
      const key = await cryptoUtils.generateKey(password);
      const decrypted = await cryptoUtils.decrypt(project.encrypted, key);
      const projectData = JSON.parse(decrypted);
      
      // Update last accessed time
      project.lastAccessed = new Date().toISOString();
      localStorage.setItem('birbProjects', JSON.stringify(projects));
      
      return projectData;
    } catch (error) {
      console.error('Error loading project:', error);
      return null;
    }
  },

  /**
   * Get list of saved projects
   * @returns {Object} Projects list
   */
  getProjectsList() {
    try {
      return JSON.parse(localStorage.getItem('birbProjects') || '{}');
    } catch {
      return {};
    }
  },

  /**
   * Delete a project
   * @param {string} projectId - Project ID to delete
   */
  deleteProject(projectId) {
    const projects = this.getProjectsList();
    delete projects[projectId];
    localStorage.setItem('birbProjects', JSON.stringify(projects));
  },

  /**
   * Clear all projects
   */
  clearAllProjects() {
    localStorage.removeItem('birbProjects');
    localStorage.removeItem('birbPasswordHash');
  },

  /**
   * Verify password
   * @param {string} password - Password to verify
   * @returns {Promise<boolean>} Whether password is correct
   */
  async verifyPassword(password) {
    try {
      const storedHash = localStorage.getItem('birbPasswordHash');
      if (!storedHash) return false;
      
      const passwordHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
      const passwordHashBase64 = btoa(String.fromCharCode(...new Uint8Array(passwordHash)));
      
      return storedHash === passwordHashBase64;
    } catch (error) {
      console.error('Error verifying password:', error);
      return false;
    }
  },

  /**
   * Check if any projects exist
   * @returns {boolean} Whether any projects are stored
   */
  hasProjects() {
    const projects = this.getProjectsList();
    return Object.keys(projects).length > 0;
  }
};
