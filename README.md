# Birb Code Chat 🐦

**An AI-powered code analysis and chat application that helps developers understand and improve their codebases through intelligent conversation with Birb, your friendly coding companion!**

## ✨ Features

### 🤖 **AI-Powered Chat with Personality**
- **Dual Chat Modes**:
  - **Learn Mode**: Get conceptual guidance and learning suggestions (no code blocks)
  - **Fix Mode**: Receive concrete code fixes and improvements with syntax-highlighted examples
- **Friendly Birb Personality**: Meet your enthusiastic AI coding companion who loves JavaScript, TypeScript, HTML, and CSS (with playful jokes about other languages!)
- **Real-time Communication**: WebSocket-powered chat interface for instant responses

### 🔍 **Comprehensive Code Analysis**
- **Smart Pattern Detection**: Identifies issues, suggestions, and code patterns with recommended fixes
- **Project Summary**: AI-generated overview with functionality breakdown, architecture insights, and function interconnectivity analysis
- **Individual File Analysis**: Click any file to get detailed LLM-powered analysis with specific issues and suggestions
- **Function Indexing**: Automatic extraction and mapping of functions across JavaScript, TypeScript, Go, and Python files
- **Multi-language Support**: Analyzes JavaScript, TypeScript, Python, Java, C++, Go, and many more
- **Syntax Highlighting**: Prism.js integration for beautiful code blocks in multiple languages
- **Interactive Dependency Graph**: Visual node-based representation of file and function relationships with zoom, pan, and filtering capabilities

### 📁 **Multiple Input Sources**
- **Local ZIP Upload**: Drag and drop your codebase for instant analysis
- **GitHub OAuth Integration**: Connect your GitHub account to browse and analyze repositories
- **Direct Repository Analysis**: Analyze any public repository with URL input
- **Secure Credential Storage**: Client-side encrypted storage for GitHub tokens and project data

### 🎨 **Beautiful Forest Theme**
- **Pastel Forest Design**: Modern, calming forest green color scheme
- **Bird-themed UI Elements**: Custom icons and design elements throughout
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Accordion-style Issues**: Expandable problem/fix displays with clear formatting

### 🔒 **Security & Privacy**
- **Client-side Encryption**: AES-256-GCM encryption for stored credentials
- **Password Protection**: PBKDF2 key derivation for secure credential access
- **Local Storage**: All sensitive data stays on your device
- **Session Management**: Automatic cleanup of temporary files and sessions

### 📊 **Real-time Progress Tracking**
- **Live Analysis Progress**: Real-time updates during code analysis with detailed stage information
- **File Processing Status**: See exactly which files are being analyzed
- **Progress Indicators**: Visual feedback for each analysis stage

### 🔗 **Interactive Dependency Graph**
- **Visual Code Relationships**: Interactive node-based diagram showing how files and functions connect
- **Color-coded Nodes**: Different colors for different file types (JavaScript, Python, CSS, etc.) and directories
- **Multiple Connection Types**: 
  - File import dependencies (red lines)
  - Function call relationships (orange lines)
  - File containment relationships (gray lines)
- **Interactive Controls**: Zoom in/out, pan, and reset view functionality
- **Smart Filtering**: Toggle visibility of functions, imports, calls, and containment relationships
- **Detailed Tooltips**: Hover over nodes to see file size, function details, and line numbers
- **Function-level Analysis**: See individual functions within files and their call relationships

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, Socket.IO
- **Frontend**: React, Tailwind CSS, Vite
- **AI**: Groq LLM API (Llama3-8b-8192)
- **GitHub Integration**: OAuth 2.0, Octokit
- **Security**: Web Crypto API, PBKDF2, AES-256-GCM
- **Code Analysis**: Custom pattern recognition, Prism.js syntax highlighting
- **Real-time Communication**: Socket.IO for progress tracking and chat
- **Build Tools**: Vite, Concurrently, Cross-env

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v16 or higher)
- **Git** (for GitHub repository cloning)
- **Groq API Key** (get one from [Groq Console](https://console.groq.com/))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd birb_code_chat
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your configuration:
   ```env
   GROQ_API_KEY=gsk_your_actual_api_key_here
   PORT=8080
   NODE_ENV=production
   ```

4. **Build the application**
   ```bash
   npm run build
   ```

5. **Start the production server**
   ```bash
   npm start
   ```

6. **Access the application**
   Navigate to `http://your-server-ip:8080`



#### Production Considerations

- **HTTPS**: Always use HTTPS in production for security
- **Environment Variables**: Never commit API keys to version control
- **Rate Limiting**: Consider implementing rate limiting for API endpoints
- **Monitoring**: Set up logging and monitoring for production deployments
- **Backup**: Implement regular backups of any persistent data
- **Scaling**: Consider load balancing for high-traffic deployments

## 📖 Usage Guide

### Getting Started

1. **Welcome Screen**: Choose between loading a saved project or starting a new analysis
2. **Upload Options**: 
   - **Local Upload**: Drag and drop a ZIP file of your codebase
   - **GitHub Connect**: Use OAuth to browse and select repositories
   - **Direct URL**: Enter a GitHub repository URL directly

### Code Analysis Features

- **Real-time Progress**: Watch live progress as your code is analyzed
- **Summary Cards**: Overview of files, languages, complexity, and issues
- **File Structure**: Hierarchical view of your codebase organization
- **Individual File Analysis**: Click any file to get detailed LLM analysis
- **Function Interconnectivity**: See how functions call each other across your codebase
- **Issues & Fixes**: Expandable accordion with problems and recommended solutions
- **Project Summary**: AI-generated breakdown of functionality and architecture

### Chat with Birb

Once your code is analyzed, you can interact with Birb in two modes:

#### 🎓 **Learn Mode** (Lightbulb Icon)
- Get conceptual guidance and learning suggestions
- No code blocks - pure educational content
- Perfect for understanding programming concepts
- Example: "What design patterns could I use here?"

#### 🔧 **Fix Mode** (Paper Plane Icon)
- Receive concrete code fixes and improvements
- Syntax-highlighted code examples
- Before/after code comparisons
- Perfect for immediate code improvements
- Example: "How can I fix this error handling?"

### Managing Projects

- **Save Projects**: Encrypt and save project data locally with password protection
- **Load Projects**: Quickly access previously analyzed codebases
- **Project History**: Browse and manage your saved projects
- **Secure Storage**: All project data is encrypted and stored locally

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `GROQ_API_KEY` | Your Groq API key | Yes | - |
| `PORT` | Server port | No | 8080 |
| `NODE_ENV` | Environment mode | No | production |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID | No | - |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret | No | - |

### GitHub OAuth Setup (Optional)

For GitHub repository browsing:

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create a new OAuth App
![Image 1](guides/images/image_1.png)
3. Set Authorization callback URL to `http://localhost:8080/api/auth/github/callback` (local) or `https://your-domain.com/api/auth/github/callback` (production)
![Image 2](guides/images/image_2.png)
4. Generate a `New Client Secret` and then copy and paste your `Client ID` and created `Client secret` codes into the `.env` as above in `Environment Variables`
![Image 3](guides/images/image_3.png)
![Image 4](guides/images/image_4.png)

### Supported File Types

The application analyzes these file types:
- **JavaScript/TypeScript**: `.js`, `.jsx`, `.ts`, `.tsx`
- **Python**: `.py`
- **Go**: `.go`
- **Java**: `.java`
- **C/C++**: `.c`, `.cpp`
- **Rust**: `.rs`
- **PHP**: `.php`
- **Ruby**: `.rb`
- **HTML/CSS**: `.html`, `.css`, `.scss`, `.sass`
- **Vue/Svelte**: `.vue`, `.svelte`
- **Configuration**: `.json`, `.yaml`, `.yml`, `.toml`
- **Documentation**: `.md`, `.txt`
- **Shell scripts**: `.sh`, `.bash`, `.zsh`
- **Shader files**: 
  - **OpenGL (GLSL)**: `.glsl`, `.vert`, `.frag`, `.tesc`, `.tese`, `.geom`, `.comp`
  - **DirectX (HLSL)**: `.hlsl`, `.fx`
  - **Other**: `.shader`, `.wgsl` (WebGPU) 

## 🏗️ Project Structure

```
birb_code_chat/
├── server.js                    # Main server
├── package.json                 # Dependencies and scripts
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS configuration
├── utils/
│   ├── codeAnalyzer.js         # Code analysis logic
│   ├── groqClient.js           # Groq LLM integration
│   ├── githubService.js        # GitHub API integration
│   └── githubOAuth.js          # GitHub OAuth handling
├── src/                        # React frontend
│   ├── main.jsx               # React entry point
│   ├── App.jsx                # Main application component
│   ├── index.css              # Global styles
│   ├── contexts/
│   │   └── AppContext.jsx     # React context for state management
│   ├── components/
│   │   ├── Header.jsx         # Application header
│   │   ├── UploadSection.jsx  # File upload and GitHub integration
│   │   ├── AnalysisSection.jsx # Code analysis display
│   │   ├── ChatSection.jsx    # AI chat interface
│   │   ├── ProjectSelector.jsx # Saved project management
│   │   ├── GitHubBrowser.jsx  # GitHub repository browser
│   │   ├── FileAnalysisModal.jsx # Individual file analysis modal
│   │   ├── LoadingModal.jsx   # Loading and progress indicators
│   │   ├── ProjectSummary.jsx # AI-generated project summary
│   │   └── Notification.jsx   # Error and success notifications
│   └── utils/
│       └── crypto.js          # Client-side encryption utilities
├── sessions/                   # Temporary session storage
├── uploads/                    # Temporary file uploads
├── dist/                       # Production build output
└── README.md                  # This file
```

## 🔒 Security Features

- **Client-side Encryption**: All sensitive data encrypted with AES-256-GCM
- **Password Protection**: PBKDF2 key derivation (100,000 iterations)
- **Local Storage**: Encrypted data stored in browser localStorage
- **No Server Storage**: Sensitive data never sent to or stored on server
- **Automatic Cleanup**: Temporary files and sessions cleaned up after 24 hours
- **GitHub OAuth**: Secure OAuth 2.0 flow for repository access

## 🐛 Troubleshooting

### Common Issues

1. **"AI is thinking..." with no response**
   - Check your Groq API key is valid and has credits
   - Verify your internet connection
   - Check browser console for errors

2. **"Failed to analyze code"**
   - Ensure your ZIP file contains valid code files
   - Check that the file size is under 50MB
   - Verify your Groq API key is valid

3. **"Cannot connect to server"**
   - Ensure the server is running on the correct port (default: 8080)
   - Check that no other applications are using the port
   - Verify your `.env` file has the correct `PORT` setting

4. **GitHub OAuth issues**
   - Verify your OAuth app callback URL matches your server port (default: 8080)
   - Check that Client ID and Secret are correctly set in `.env`
   - Ensure the repository is accessible with your account

5. **Production deployment issues**
   - Ensure `NODE_ENV=production` is set
   - Verify all environment variables are configured
   - Check that the build process completed successfully
   - Ensure proper firewall and port configuration

### Available Commands

```bash
# Build for production
npm run build

# Start production server
npm start

# Preview production build (for testing)
npm run preview
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the Creative Commons Attribution-NonCommercial 4.0 International License (CC BY-NC 4.0).

**You are free to:**
- Share — copy and redistribute the material in any medium or format
- Adapt — remix, transform, and build upon the material

**Under the following terms:**
- Attribution — You must give appropriate credit, provide a link to the license, and indicate if changes were made
- NonCommercial — You may not use the material for commercial purposes

For full license details, see the [LICENSE.md](LICENSE.md) file.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the troubleshooting section above
2. Review the help guide in the application
3. Open an issue on GitHub with detailed information

## 🗺️ Roadmap

- [ ] Support for more programming languages
- [ ] Advanced code metrics and complexity analysis
- [ ] Integration with more LLM providers
- [ ] Team collaboration features
- [ ] Code diff analysis
- [ ] Automated fix suggestions
- [ ] Integration with CI/CD pipelines
- [ ] Custom theme options
- [ ] Export analysis reports
- [ ] Advanced function dependency visualization
- [ ] Code quality scoring system

---

**Made with ❤️ by developers who love to code and chat with Birb! 🐦✨**
