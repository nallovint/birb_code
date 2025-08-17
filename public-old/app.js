// Global variables
let currentSessionId = null;
let socket = null;
let encryptionKey = null;

// DOM elements
const elements = {
    // Upload section
    uploadSection: document.getElementById('uploadSection'),
    uploadArea: document.getElementById('uploadArea'),
    fileInput: document.getElementById('fileInput'),
    
    // Tabs
    tabBtns: document.querySelectorAll('.tab-btn'),
    localTab: document.getElementById('localTab'),
    githubTab: document.getElementById('githubTab'),
    
    // GitHub form
    repoUrl: document.getElementById('repoUrl'),
    githubToken: document.getElementById('githubToken'),
    analyzeGithubBtn: document.getElementById('analyzeGithubBtn'),
    showTokenBtn: document.getElementById('showTokenBtn'),
    tokenHelpLink: document.getElementById('tokenHelpLink'),
    
    // Analysis section
    analysisSection: document.getElementById('analysisSection'),
    newAnalysisBtn: document.getElementById('newAnalysisBtn'),
    summaryContent: document.getElementById('summaryContent'),
    fileStructureContent: document.getElementById('fileStructureContent'),
    issuesContent: document.getElementById('issuesContent'),
    suggestionsContent: document.getElementById('suggestionsContent'),
    
    // Chat section
    chatSection: document.getElementById('chatSection'),
    chatMessages: document.getElementById('chatMessages'),
    chatInput: document.getElementById('chatInput'),
    sendMessageBtn: document.getElementById('sendMessageBtn'),
    quickReviewBtn: document.getElementById('quickReviewBtn'),
    clearChatBtn: document.getElementById('clearChatBtn'),
    suggestionBtns: document.querySelectorAll('.suggestion-btn'),
    
    // Loading overlay
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingMessage: document.getElementById('loadingMessage'),
    loadingDetails: document.getElementById('loadingDetails'),
    
    // Modals
    helpModal: document.getElementById('helpModal'),
    helpBtn: document.getElementById('helpBtn'),
    helpModalClose: document.getElementById('helpModalClose'),
    settingsModal: document.getElementById('settingsModal'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModalClose: document.getElementById('settingsModalClose'),
    
    // Settings
    groqApiKey: document.getElementById('groqApiKey'),
    showGroqKeyBtn: document.getElementById('showGroqKeyBtn'),
    autoSaveSettings: document.getElementById('autoSaveSettings'),
    enableNotifications: document.getElementById('enableNotifications'),
    clearSessionBtn: document.getElementById('clearSessionBtn')
};

// Encryption utilities
const cryptoUtils = {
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

// Credential storage
const credentialStorage = {
    /**
     * Save encrypted credentials
     * @param {string} repoUrl - Repository URL
     * @param {string} token - GitHub token
     * @param {string} password - Encryption password
     */
    async saveCredentials(repoUrl, token, password) {
        try {
            const key = await cryptoUtils.generateKey(password);
            const credentials = JSON.stringify({ repoUrl, token });
            const encrypted = await cryptoUtils.encrypt(credentials, key);
            
            localStorage.setItem('encryptedCredentials', encrypted);
            localStorage.setItem('hasCredentials', 'true');
            
            // Store a hash of the password for verification
            const passwordHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
            localStorage.setItem('passwordHash', btoa(String.fromCharCode(...new Uint8Array(passwordHash))));
            
            showNotification('Credentials saved securely!', 'success');
            return true;
        } catch (error) {
            console.error('Error saving credentials:', error);
            showNotification('Failed to save credentials', 'error');
            return false;
        }
    },

    /**
     * Load and decrypt credentials
     * @param {string} password - Encryption password
     * @returns {Promise<Object|null>} Decrypted credentials or null
     */
    async loadCredentials(password) {
        try {
            const encrypted = localStorage.getItem('encryptedCredentials');
            if (!encrypted) return null;
            
            const key = await cryptoUtils.generateKey(password);
            const decrypted = await cryptoUtils.decrypt(encrypted, key);
            return JSON.parse(decrypted);
        } catch (error) {
            console.error('Error loading credentials:', error);
            return null;
        }
    },

    /**
     * Check if credentials exist
     * @returns {boolean} Whether credentials are stored
     */
    hasCredentials() {
        return localStorage.getItem('hasCredentials') === 'true';
    },

    /**
     * Verify password
     * @param {string} password - Password to verify
     * @returns {Promise<boolean>} Whether password is correct
     */
    async verifyPassword(password) {
        try {
            const storedHash = localStorage.getItem('passwordHash');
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
     * Clear stored credentials
     */
    clearCredentials() {
        localStorage.removeItem('encryptedCredentials');
        localStorage.removeItem('hasCredentials');
        localStorage.removeItem('passwordHash');
        showNotification('Credentials cleared', 'success');
    }
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSettings();
    checkStoredCredentials();
});

/**
 * Check for stored credentials and prompt for password
 */
async function checkStoredCredentials() {
    if (credentialStorage.hasCredentials()) {
        const password = prompt('Enter your password to load saved GitHub credentials:');
        if (password) {
            const credentials = await credentialStorage.loadCredentials(password);
            if (credentials) {
                elements.repoUrl.value = credentials.repoUrl;
                elements.githubToken.value = credentials.token;
                showNotification('Credentials loaded successfully!', 'success');
            } else {
                showNotification('Incorrect password or corrupted credentials', 'error');
            }
        }
    }
}

/**
 * Initialize the application
 */
function initializeApp() {
    // Initialize Socket.IO
    socket = io();
    
    // Setup socket event listeners
    socket.on('connect', () => {
        console.log('Connected to server');
    });
    
    socket.on('chat-response', (data) => {
        addMessage('assistant', data.response);
    });
    
    socket.on('error', (data) => {
        showNotification(data.message, 'error');
    });
    
    // Check for existing session
    const savedSessionId = localStorage.getItem('currentSessionId');
    if (savedSessionId) {
        loadSession(savedSessionId);
    }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Tab switching
    elements.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // File upload
    elements.uploadArea.addEventListener('dragover', handleDragOver);
    elements.uploadArea.addEventListener('dragleave', handleDragLeave);
    elements.uploadArea.addEventListener('drop', handleDrop);
    elements.fileInput.addEventListener('change', handleFileSelect);
    
    // GitHub analysis
    elements.analyzeGithubBtn.addEventListener('click', analyzeGitHubRepo);
    elements.showTokenBtn.addEventListener('click', toggleTokenVisibility);
    elements.tokenHelpLink.addEventListener('click', showHelpModal);
    
    // Analysis section
    elements.newAnalysisBtn.addEventListener('click', startNewAnalysis);
    
    // Chat functionality
    elements.sendMessageBtn.addEventListener('click', sendMessage);
    elements.chatInput.addEventListener('keydown', handleChatKeydown);
    elements.quickReviewBtn.addEventListener('click', requestQuickReview);
    elements.clearChatBtn.addEventListener('click', clearChat);
    
    // Suggestion buttons
    elements.suggestionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.chatInput.value = btn.dataset.suggestion;
            elements.chatInput.focus();
        });
    });
    
    // Modal controls
    elements.helpBtn.addEventListener('click', showHelpModal);
    elements.helpModalClose.addEventListener('click', hideHelpModal);
    elements.settingsBtn.addEventListener('click', showSettingsModal);
    elements.settingsModalClose.addEventListener('click', hideSettingsModal);
    
    // Settings
    elements.showGroqKeyBtn.addEventListener('click', toggleGroqKeyVisibility);
    elements.clearSessionBtn.addEventListener('click', clearCurrentSession);
    
    // Credential management
    const clearCredentialsBtn = document.getElementById('clearCredentialsBtn');
    const loadCredentialsBtn = document.getElementById('loadCredentialsBtn');
    const credentialsStatus = document.getElementById('credentialsStatus');
    
    if (clearCredentialsBtn) {
        clearCredentialsBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all stored GitHub credentials?')) {
                credentialStorage.clearCredentials();
                updateCredentialsStatus();
            }
        });
    }
    
    if (loadCredentialsBtn) {
        loadCredentialsBtn.addEventListener('click', async () => {
            const password = prompt('Enter your password to load credentials:');
            if (password) {
                const credentials = await credentialStorage.loadCredentials(password);
                if (credentials) {
                    elements.repoUrl.value = credentials.repoUrl;
                    elements.githubToken.value = credentials.token;
                    showNotification('Credentials loaded successfully!', 'success');
                    hideSettingsModal();
                } else {
                    showNotification('Incorrect password or corrupted credentials', 'error');
                }
            }
        });
    }
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            hideAllModals();
        }
    });
}

/**
 * Switch between tabs
 */
function switchTab(tabName) {
    // Update tab buttons
    elements.tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    // Update tab content
    elements.localTab.classList.toggle('active', tabName === 'local');
    elements.githubTab.classList.toggle('active', tabName === 'github');
}

/**
 * Handle drag and drop for file upload
 */
function handleDragOver(e) {
    e.preventDefault();
    elements.uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    elements.uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (file.type === 'application/zip' || file.name.endsWith('.zip')) {
            uploadFile(file);
        } else {
            showNotification('Please upload a ZIP file', 'error');
        }
    }
}

/**
 * Handle file selection
 */
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        uploadFile(file);
    }
}

/**
 * Upload file to server
 */
async function uploadFile(file) {
    showLoading('Uploading and analyzing your code...', 'This may take a few moments depending on the size of your codebase.');
    
    const formData = new FormData();
    formData.append('codeZip', file);
    
    try {
        const response = await fetch('/api/analyze-local', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentSessionId = data.sessionId;
            localStorage.setItem('currentSessionId', currentSessionId);
            displayAnalysis(data.analysis);
            showNotification('Code analyzed successfully!', 'success');
        } else {
            throw new Error(data.error || 'Failed to analyze code');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

/**
 * Analyze GitHub repository
 */
async function analyzeGitHubRepo() {
    const repoUrl = elements.repoUrl.value.trim();
    const githubToken = elements.githubToken.value.trim();
    
    if (!repoUrl || !githubToken) {
        showNotification('Please provide both repository URL and GitHub token', 'error');
        return;
    }
    
    // Ask user if they want to save credentials
    const saveCredentials = confirm('Would you like to save these credentials securely? You can set a password to encrypt them.');
    
    if (saveCredentials) {
        const password = prompt('Enter a password to encrypt your credentials:');
        if (password) {
            const saved = await credentialStorage.saveCredentials(repoUrl, githubToken, password);
            if (!saved) {
                const continueAnyway = confirm('Failed to save credentials. Continue with analysis anyway?');
                if (!continueAnyway) return;
            }
        }
    }
    
    showLoading('Cloning and analyzing repository...', 'This may take a few moments depending on the repository size.');
    
    try {
        const response = await fetch('/api/analyze-github', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ repoUrl, githubToken })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            currentSessionId = data.sessionId;
            localStorage.setItem('currentSessionId', currentSessionId);
            displayAnalysis(data.analysis);
            showNotification('Repository analyzed successfully!', 'success');
        } else {
            throw new Error(data.error || 'Failed to analyze repository');
        }
    } catch (error) {
        console.error('GitHub analysis error:', error);
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

/**
 * Display analysis results
 */
function displayAnalysis(analysis) {
    // Hide upload section and show analysis
    elements.uploadSection.style.display = 'none';
    elements.analysisSection.style.display = 'block';
    elements.chatSection.style.display = 'block';
    
    // Display summary
    displaySummary(analysis.summary);
    
    // Display file structure
    displayFileStructure(analysis.fileStructure);
    
    // Display issues
    displayIssues(analysis.issues);
    
    // Display suggestions
    displaySuggestions(analysis.suggestions);
    
    // Join socket room for real-time chat
    if (socket && currentSessionId) {
        socket.emit('join-session', currentSessionId);
    }
}

/**
 * Display summary information
 */
function displaySummary(summary) {
    const summaryHTML = `
        <div class="summary-item">
            <div class="value">${summary.totalFiles}</div>
            <div class="label">Total Files</div>
        </div>
        <div class="summary-item">
            <div class="value">${summary.totalDirectories}</div>
            <div class="label">Directories</div>
        </div>
        <div class="summary-item">
            <div class="value">${summary.languages.length}</div>
            <div class="label">Languages</div>
        </div>
        <div class="summary-item">
            <div class="value">${summary.estimatedComplexity}</div>
            <div class="label">Complexity</div>
        </div>
        <div class="summary-item">
            <div class="value">${summary.issuesCount}</div>
            <div class="label">Issues Found</div>
        </div>
        <div class="summary-item">
            <div class="value">${summary.suggestionsCount}</div>
            <div class="label">Suggestions</div>
        </div>
    `;
    
    elements.summaryContent.innerHTML = summaryHTML;
}

/**
 * Display file structure
 */
function displayFileStructure(structure) {
    let structureHTML = structure.slice(0, 20).map(item => {
        const icon = item.type === 'directory' ? 'fa-folder' : 'fa-file';
        const className = item.type === 'directory' ? 'directory' : 'file';
        return `
            <div class="file-item ${className}">
                <i class="fas ${icon}"></i>
                <span>${item.name}</span>
            </div>
        `;
    }).join('');
    
    if (structure.length > 20) {
        structureHTML += `<div class="file-item"><i class="fas fa-ellipsis-h"></i><span>... and ${structure.length - 20} more</span></div>`;
    }
    
    elements.fileStructureContent.innerHTML = structureHTML;
}

/**
 * Display issues
 */
function displayIssues(issues) {
    if (issues.length === 0) {
        elements.issuesContent.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No issues found!</p>';
        return;
    }
    
    let issuesHTML = issues.slice(0, 10).map(issue => `
        <div class="issue-item">
            <div class="title">${issue.type}</div>
            <div class="file">${issue.file || 'General'}</div>
            <div class="message">${issue.message}</div>
        </div>
    `).join('');
    
    if (issues.length > 10) {
        issuesHTML += `<p style="color: var(--text-muted); text-align: center;">... and ${issues.length - 10} more issues</p>`;
    }
    
    elements.issuesContent.innerHTML = issuesHTML;
}

/**
 * Display suggestions
 */
function displaySuggestions(suggestions) {
    if (suggestions.length === 0) {
        elements.suggestionsContent.innerHTML = '<p style="color: var(--text-muted); text-align: center;">No suggestions available</p>';
        return;
    }
    
    let suggestionsHTML = suggestions.slice(0, 10).map(suggestion => `
        <div class="suggestion-item">
            <div class="title">${suggestion.type}</div>
            <div class="file">${suggestion.file || 'General'}</div>
            <div class="message">${suggestion.message}</div>
        </div>
    `).join('');
    
    if (suggestions.length > 10) {
        suggestionsHTML += `<p style="color: var(--text-muted); text-align: center;">... and ${suggestions.length - 10} more suggestions</p>`;
    }
    
    elements.suggestionsContent.innerHTML = suggestionsHTML;
}

/**
 * Send chat message
 */
async function sendMessage() {
    const message = elements.chatInput.value.trim();
    if (!message || !currentSessionId) return;
    
    // Add user message to chat
    addMessage('user', message);
    elements.chatInput.value = '';
    
    // Send message via socket for real-time response
    if (socket) {
        socket.emit('chat-message', {
            sessionId: currentSessionId,
            message: message
        });
    } else {
        // Fallback to HTTP request
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sessionId: currentSessionId,
                    message: message
                })
            });
            
            const data = await response.json();
            if (response.ok) {
                addMessage('assistant', data.response);
            } else {
                throw new Error(data.error || 'Failed to get response');
            }
        } catch (error) {
            console.error('Chat error:', error);
            addMessage('assistant', 'Sorry, I encountered an error. Please try again.');
        }
    }
}

/**
 * Handle chat input keydown
 */
function handleChatKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

/**
 * Add message to chat
 */
function addMessage(type, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    
    const icon = type === 'user' ? 'fa-user' : 'fa-robot';
    
    messageDiv.innerHTML = `
        <div class="message-content">
            <i class="fas ${icon}"></i>
            <div>${formatMessage(content)}</div>
        </div>
    `;
    
    elements.chatMessages.appendChild(messageDiv);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

/**
 * Format message content (convert markdown-like syntax)
 */
function formatMessage(content) {
    // Convert **text** to bold
    content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert *text* to italic
    content = content.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Convert `code` to inline code
    content = content.replace(/`(.*?)`/g, '<code>$1</code>');
    
    // Convert line breaks to <br>
    content = content.replace(/\n/g, '<br>');
    
    return content;
}

/**
 * Request quick review
 */
async function requestQuickReview() {
    if (!currentSessionId) return;
    
    addMessage('user', 'Please provide a quick summary of the codebase analysis.');
    
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                sessionId: currentSessionId,
                message: 'Please provide a quick summary of the codebase analysis, highlighting the most important findings and recommendations.'
            })
        });
        
        const data = await response.json();
        if (response.ok) {
            addMessage('assistant', data.response);
        } else {
            throw new Error(data.error || 'Failed to get review');
        }
    } catch (error) {
        console.error('Quick review error:', error);
        addMessage('assistant', 'Sorry, I encountered an error while generating the review.');
    }
}

/**
 * Clear chat
 */
function clearChat() {
    elements.chatMessages.innerHTML = `
        <div class="message system-message">
            <div class="message-content">
                <i class="fas fa-robot"></i>
                <div>
                    <p>Hello! I'm your AI code assistant. I've analyzed your codebase and I'm ready to help you with:</p>
                    <ul>
                        <li>Code review and bug detection</li>
                        <li>Performance optimization suggestions</li>
                        <li>Security vulnerability analysis</li>
                        <li>Best practices recommendations</li>
                        <li>Refactoring suggestions</li>
                        <li>Architecture improvements</li>
                    </ul>
                    <p>Ask me anything about your code!</p>
                </div>
            </div>
        </div>
    `;
}

/**
 * Start new analysis
 */
function startNewAnalysis() {
    currentSessionId = null;
    localStorage.removeItem('currentSessionId');
    
    elements.uploadSection.style.display = 'block';
    elements.analysisSection.style.display = 'none';
    elements.chatSection.style.display = 'none';
    
    clearChat();
    
    // Reset forms
    elements.fileInput.value = '';
    elements.repoUrl.value = '';
    elements.githubToken.value = '';
}

/**
 * Load existing session
 */
async function loadSession(sessionId) {
    try {
        const response = await fetch(`/api/session/${sessionId}`);
        const data = await response.json();
        
        if (response.ok) {
            currentSessionId = sessionId;
            displayAnalysis(data.analysis);
            showNotification('Previous session loaded', 'success');
        } else {
            localStorage.removeItem('currentSessionId');
        }
    } catch (error) {
        console.error('Error loading session:', error);
        localStorage.removeItem('currentSessionId');
    }
}

/**
 * Clear current session
 */
function clearCurrentSession() {
    if (currentSessionId) {
        localStorage.removeItem('currentSessionId');
        currentSessionId = null;
        showNotification('Session cleared', 'success');
    }
}

/**
 * Show loading overlay
 */
function showLoading(message, details) {
    elements.loadingMessage.textContent = message;
    elements.loadingDetails.textContent = details;
    elements.loadingOverlay.style.display = 'flex';
}

/**
 * Hide loading overlay
 */
function hideLoading() {
    elements.loadingOverlay.style.display = 'none';
}

/**
 * Show notification
 */
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: var(--spacing-md);
        box-shadow: var(--shadow-lg);
        z-index: 1001;
        animation: slideInRight 0.3s ease-out;
        max-width: 400px;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

/**
 * Show help modal
 */
function showHelpModal() {
    elements.helpModal.style.display = 'flex';
}

/**
 * Hide help modal
 */
function hideHelpModal() {
    elements.helpModal.style.display = 'none';
}

/**
 * Show settings modal
 */
function showSettingsModal() {
    elements.settingsModal.style.display = 'flex';
    updateCredentialsStatus();
}

/**
 * Update credentials status display
 */
function updateCredentialsStatus() {
    const credentialsStatus = document.getElementById('credentialsStatus');
    const clearCredentialsBtn = document.getElementById('clearCredentialsBtn');
    const loadCredentialsBtn = document.getElementById('loadCredentialsBtn');
    
    if (credentialStorage.hasCredentials()) {
        credentialsStatus.innerHTML = `
            <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
                <i class="fas fa-check-circle" style="color: var(--success-color);"></i>
                <div>
                    <strong>Credentials stored</strong>
                    <br>
                    <small style="color: var(--text-muted);">GitHub credentials are securely encrypted and stored locally</small>
                </div>
            </div>
        `;
        credentialsStatus.className = 'credentials-status has-credentials';
        clearCredentialsBtn.style.display = 'inline-flex';
        loadCredentialsBtn.style.display = 'inline-flex';
    } else {
        credentialsStatus.innerHTML = `
            <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
                <i class="fas fa-info-circle" style="color: var(--text-muted);"></i>
                <div>
                    <strong>No credentials stored</strong>
                    <br>
                    <small style="color: var(--text-muted);">Save your GitHub credentials during analysis for convenience</small>
                </div>
            </div>
        `;
        credentialsStatus.className = 'credentials-status no-credentials';
        clearCredentialsBtn.style.display = 'none';
        loadCredentialsBtn.style.display = 'none';
    }
}

/**
 * Hide settings modal
 */
function hideSettingsModal() {
    elements.settingsModal.style.display = 'none';
}

/**
 * Hide all modals
 */
function hideAllModals() {
    elements.helpModal.style.display = 'none';
    elements.settingsModal.style.display = 'none';
}

/**
 * Toggle token visibility
 */
function toggleTokenVisibility() {
    const input = elements.githubToken;
    const btn = elements.showTokenBtn;
    const icon = btn.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

/**
 * Toggle Groq API key visibility
 */
function toggleGroqKeyVisibility() {
    const input = elements.groqApiKey;
    const btn = elements.showGroqKeyBtn;
    const icon = btn.querySelector('i');
    
    if (input.type === 'password') {
        input.type = 'text';
        icon.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        icon.className = 'fas fa-eye';
    }
}

/**
 * Load settings from localStorage
 */
function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('settings') || '{}');
    
    if (settings.groqApiKey) {
        elements.groqApiKey.value = settings.groqApiKey;
    }
    
    if (settings.autoSaveSettings !== undefined) {
        elements.autoSaveSettings.checked = settings.autoSaveSettings;
    }
    
    if (settings.enableNotifications !== undefined) {
        elements.enableNotifications.checked = settings.enableNotifications;
    }
}

/**
 * Save settings to localStorage
 */
function saveSettings() {
    const settings = {
        groqApiKey: elements.groqApiKey.value,
        autoSaveSettings: elements.autoSaveSettings.checked,
        enableNotifications: elements.enableNotifications.checked
    };
    
    localStorage.setItem('settings', JSON.stringify(settings));
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
    }
    
    .notification-content i {
        color: var(--success-color);
    }
    
    .notification-error .notification-content i {
        color: var(--error-color);
    }
    
    .notification-info .notification-content i {
        color: var(--primary-color);
    }
`;
document.head.appendChild(style);
