const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const multer = require('multer');
const archiver = require('archiver');
const unzipper = require('unzipper');
require('dotenv').config();

const { analyzeCodeStructure } = require('./utils/codeAnalyzer');
const { chatWithLLM, generateProjectSummary, analyzeFileWithLLM } = require('./utils/groqClient');
const { GitHubService } = require('./utils/githubService');
const { GitHubOAuth } = require('./utils/githubOAuth');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  transports: ['polling', 'websocket']
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running', timestamp: new Date().toISOString() });
});

// GitHub OAuth routes
app.get('/api/auth/github', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  oauthStates.set(state, { timestamp: Date.now() });
  
  const authUrl = githubOAuth.getAuthUrl(state);
  res.json({ authUrl, state });
});

app.get('/api/auth/github/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    
    if (!code || !state) {
      return res.status(400).json({ error: 'Missing authorization code or state' });
    }
    
    // Verify state to prevent CSRF
    if (!oauthStates.has(state)) {
      return res.status(400).json({ error: 'Invalid state parameter' });
    }
    
    // Clean up used state
    oauthStates.delete(state);
    
    const accessToken = await githubOAuth.getAccessToken(code);
    const userInfo = await githubOAuth.getUserInfo(accessToken);
    
    // Always redirect to frontend in development (when running on localhost)
    const isLocalhost = req.get('host')?.includes('localhost') || req.get('host')?.includes('127.0.0.1');
    if (isLocalhost) {
      const frontendUrl = 'http://localhost:5173';
      const redirectUrl = `${frontendUrl}?oauth_success=true&access_token=${encodeURIComponent(accessToken)}&user=${encodeURIComponent(JSON.stringify(userInfo))}`;
      return res.redirect(redirectUrl);
    }
    
    // In production, return JSON response
    res.json({ 
      success: true, 
      accessToken, 
      user: userInfo 
    });
  } catch (error) {
    console.error('GitHub OAuth callback error:', error);
    
    const isLocalhost = req.get('host')?.includes('localhost') || req.get('host')?.includes('127.0.0.1');
    if (isLocalhost) {
      const frontendUrl = 'http://localhost:5173';
      const redirectUrl = `${frontendUrl}?oauth_error=${encodeURIComponent('OAuth authentication failed')}`;
      return res.redirect(redirectUrl);
    }
    
    res.status(500).json({ error: 'OAuth authentication failed' });
  }
});

// Get user repositories
app.get('/api/github/repositories', async (req, res) => {
  try {
    const { accessToken, page = 1, perPage = 30 } = req.query;
    
    if (!accessToken) {
      return res.status(400).json({ error: 'Access token required' });
    }
    
    const repositories = await githubOAuth.getUserRepositories(accessToken, parseInt(page), parseInt(perPage));
    res.json({ repositories });
  } catch (error) {
    console.error('Error getting repositories:', error);
    res.status(500).json({ error: 'Failed to get repositories' });
  }
});

// Search repositories
app.get('/api/github/search', async (req, res) => {
  try {
    const { accessToken, query, page = 1, perPage = 30 } = req.query;
    
    if (!accessToken || !query) {
      return res.status(400).json({ error: 'Access token and query required' });
    }
    
    const repositories = await githubOAuth.searchRepositories(accessToken, query, parseInt(page), parseInt(perPage));
    res.json({ repositories });
  } catch (error) {
    console.error('Error searching repositories:', error);
    res.status(500).json({ error: 'Failed to search repositories' });
  }
});

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// Store active sessions
const sessions = new Map();

// Store OAuth states for CSRF protection
const oauthStates = new Map();

// Routes - Serve React app in production, but let Vite handle it in development
if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist'));
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
  // Catch-all route for SPA routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

// Upload and analyze local code
app.post('/api/analyze-local', upload.single('codeZip'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const sessionId = Date.now().toString();
    const sessionDir = path.join(__dirname, 'sessions', sessionId);
    
    // Extract uploaded zip
    await fs.ensureDir(sessionDir);
    await fs.createReadStream(req.file.path)
      .pipe(unzipper.Extract({ path: sessionDir }))
      .promise();

    // Analyze code structure with progress tracking
    console.log('🚀 Starting code analysis for local upload session:', sessionId);
    console.log('📁 Session directory:', sessionDir);
    
    // Create a progress callback for real-time updates
    const progressCallback = (stage, current, total, message) => {
      const progress = {
        stage,
        current,
        total,
        percentage: total > 0 ? Math.round((current / total) * 100) : 0,
        message
      };
      
      // Emit progress to connected clients
      io.to(sessionId).emit('analysis-progress', { sessionId, progress });
    };
    
    const analysis = await analyzeCodeStructure(sessionDir, progressCallback);
    console.log('✅ Analysis completed for local upload session:', sessionId);
    console.log('📊 Analysis summary:', {
      totalFiles: analysis.summary?.totalFiles,
      issues: analysis.issues?.length,
      suggestions: analysis.suggestions?.length
    });
    
    // Store session data
    sessions.set(sessionId, {
      type: 'local',
      path: sessionDir,
      analysis: analysis,
      createdAt: new Date()
    });

    // Clean up uploaded file
    await fs.remove(req.file.path);

    res.json({ 
      sessionId, 
      analysis,
      message: 'Code analyzed successfully' 
    });
  } catch (error) {
    console.error('❌ Error analyzing local code:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to analyze code' });
  }
});

// Analyze GitHub repository
app.post('/api/analyze-github', async (req, res) => {
  try {
    const { repoUrl, githubToken } = req.body;
    
    if (!repoUrl || !githubToken) {
      return res.status(400).json({ error: 'Repository URL and GitHub token are required' });
    }

    const sessionId = Date.now().toString();
    const sessionDir = path.join(__dirname, 'sessions', sessionId);
    
    // Clone repository
    const githubService = new GitHubService(githubToken);
    await githubService.cloneRepository(repoUrl, sessionDir);

    // Analyze code structure with progress tracking
    console.log('🚀 Starting code analysis for GitHub session:', sessionId);
    console.log('📁 Session directory:', sessionDir);
    console.log('🔗 Repository URL:', repoUrl);
    
    // Create a progress callback for real-time updates
    const progressCallback = (stage, current, total, message) => {
      const progress = {
        stage,
        current,
        total,
        percentage: total > 0 ? Math.round((current / total) * 100) : 0,
        message
      };
      
      // Emit progress to connected clients
      io.to(sessionId).emit('analysis-progress', { sessionId, progress });
    };
    
    const analysis = await analyzeCodeStructure(sessionDir, progressCallback);
    console.log('✅ Analysis completed for GitHub session:', sessionId);
    console.log('📊 Analysis summary:', {
      totalFiles: analysis.summary?.totalFiles,
      issues: analysis.issues?.length,
      suggestions: analysis.suggestions?.length
    });
    
    // Store session data
    sessions.set(sessionId, {
      type: 'github',
      path: sessionDir,
      analysis: analysis,
      repoUrl: repoUrl,
      createdAt: new Date()
    });

    res.json({ 
      sessionId, 
      analysis,
      message: 'GitHub repository analyzed successfully' 
    });
  } catch (error) {
    console.error('❌ Error analyzing GitHub repository:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to analyze GitHub repository' });
  }
});

// Chat with LLM about code
app.post('/api/chat', async (req, res) => {
  try {
    const { sessionId, message, context } = req.body;
    
    if (!sessionId || !message) {
      return res.status(400).json({ error: 'Session ID and message are required' });
    }

    const session = sessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Prepare context for LLM
    const codeContext = {
      analysis: session.analysis,
      message: message,
      additionalContext: context || ''
    };

    // Get response from LLM
    const result = await chatWithLLM(codeContext);

    res.json({ 
      response: result.response,
      codeChanges: result.codeChanges,
      sessionId 
    });
  } catch (error) {
    console.error('Error in chat:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Analyze individual file with LLM
app.post('/api/analyze-file', async (req, res) => {
  try {
    console.log('🔍 File analysis request received:', req.body);
    const { filePath, sessionId } = req.body;
    
    if (!filePath || !sessionId) {
      console.log('❌ Missing required fields:', { filePath, sessionId });
      return res.status(400).json({ error: 'FilePath and sessionId are required' });
    }
    
    const sessionData = sessions.get(sessionId);
    console.log('🔍 Session lookup:', { sessionId, found: !!sessionData, availableSessions: Array.from(sessions.keys()) });
    if (!sessionData) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    console.log('🔍 Session data:', { 
      rootPath: sessionData.rootPath, 
      path: sessionData.path, 
      type: sessionData.type,
      hasAnalysis: !!sessionData.analysis 
    });
    
    // Construct full file path
    const fullPath = path.join(sessionData.path, filePath);
    
    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Read file content
    const content = fs.readFileSync(fullPath, 'utf8');
    
    // Analyze file with LLM
    console.log('🔍 Starting LLM analysis for file:', filePath);
    const analysis = await analyzeFileWithLLM(filePath, content, sessionData.analysis);
    console.log('🔍 LLM analysis completed:', { filePath, hasAnalysis: !!analysis });
    res.json({ analysis });
  } catch (error) {
    console.error('File analysis error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to analyze file', details: error.message });
  }
});

// Get session info
app.get('/api/session/:sessionId', (req, res) => {
  const session = sessions.get(req.params.sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  
  res.json({
    sessionId: req.params.sessionId,
    type: session.type,
    analysis: session.analysis,
    createdAt: session.createdAt,
    repoUrl: session.repoUrl
  });
});

// Generate project summary
app.post('/api/project-summary', async (req, res) => {
  try {
    const { sessionId, analysis } = req.body;
    
    if (!analysis) {
      return res.status(400).json({ error: 'Analysis data is required' });
    }

    console.log('Generating project summary for session:', sessionId);
    
    // Generate the project summary using the LLM
    const summary = await generateProjectSummary(analysis);
    
    console.log('Project summary generated successfully');
    
    res.json(summary);
  } catch (error) {
    console.error('Error generating project summary:', error);
    res.status(500).json({ error: 'Failed to generate project summary' });
  }
});

// Clean up old sessions (older than 24 hours)
setInterval(() => {
  const now = new Date();
  for (const [sessionId, session] of sessions.entries()) {
    const hoursDiff = (now - session.createdAt) / (1000 * 60 * 60);
    if (hoursDiff > 24) {
      fs.remove(session.path).catch(console.error);
      sessions.delete(sessionId);
    }
  }
}, 60 * 60 * 1000); // Run every hour

// Socket.IO for real-time chat
io.on('connection', (socket) => {
  console.log('✅ User connected via Socket.IO:', socket.id);

  socket.on('join-session', (sessionId) => {
    socket.join(sessionId);
    console.log(`User ${socket.id} joined session ${sessionId}`);
  });

  socket.on('chat-message', async (data) => {
    console.log('Received chat message:', data);
    try {
      const { sessionId, message, context, messageType = 'fix' } = data;
      
      console.log('Looking for session:', sessionId);
      console.log('Available sessions:', Array.from(sessions.keys()));
      
      const session = sessions.get(sessionId);
      if (!session) {
        console.log('Session not found:', sessionId);
        socket.emit('error', { message: 'Session not found' });
        return;
      }

      console.log('Session found, preparing context...');
      // Prepare context for LLM
      const codeContext = {
        analysis: session.analysis,
        message: message,
        additionalContext: context || '',
        messageType: messageType
      };

      console.log('Calling chatWithLLM...');
      // Get response from LLM
      const result = await chatWithLLM(codeContext);
      console.log('LLM response received:', result ? 'Yes' : 'No');

      // Send chat response
      socket.emit('chat-response', {
        response: result.response,
        sessionId
      });


    } catch (error) {
      console.error('Socket chat error:', error);
      socket.emit('error', { message: 'Failed to process message' });
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;

// Initialize GitHub OAuth with dynamic port
const githubOAuth = new GitHubOAuth(PORT);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to use the application`);
});
