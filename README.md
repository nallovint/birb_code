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
- **Project Summary**: AI-generated overview with functionality breakdown and architecture insights
- **Multi-language Support**: Analyzes JavaScript, TypeScript, Python, Java, C++, Go, and many more
- **Syntax Highlighting**: Prism.js integration for beautiful code blocks in multiple languages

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

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, Socket.IO
- **Frontend**: React, Tailwind CSS, Vite
- **AI**: Groq LLM API (Llama3-8b-8192)
- **GitHub Integration**: OAuth 2.0, Octokit
- **Security**: Web Crypto API, PBKDF2, AES-256-GCM
- **Code Analysis**: Custom pattern recognition, Prism.js syntax highlighting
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
   
   Edit `.env` and add your Groq API key:
   ```env
   GROQ_API_KEY=gsk_your_actual_api_key_here
   PORT=3001
   ```

4. **Start the development servers**
   ```bash
   npm run dev:full
   ```
   
   This starts both the backend server (port 3001) and frontend dev server (port 5173)

5. **Open your browser**
   Navigate to `http://localhost:5173`

## 📖 Usage Guide

### Getting Started

1. **Welcome Screen**: Choose between loading a saved project or starting a new analysis
2. **Upload Options**: 
   - **Local Upload**: Drag and drop a ZIP file of your codebase
   - **GitHub Connect**: Use OAuth to browse and select repositories
   - **Direct URL**: Enter a GitHub repository URL directly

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

### Project Analysis Features

- **Summary Cards**: Overview of files, languages, complexity, and issues
- **File Structure**: Hierarchical view of your codebase organization
- **Issues & Fixes**: Expandable accordion with problems and recommended solutions
- **Project Summary**: AI-generated breakdown of functionality and architecture
- **Quick Suggestions**: Click to auto-fill chat with common questions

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
| `PORT` | Backend server port | No | 3001 |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID | No | - |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret | No | - |

### GitHub OAuth Setup (Optional)

For GitHub repository browsing:

1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create a new OAuth App
3. Set Authorization callback URL to `http://localhost:3001/api/auth/github/callback`
4. Add Client ID and Secret to your `.env` file

### Supported File Types

The application analyzes these file types:
- **JavaScript/TypeScript**: `.js`, `.jsx`, `.ts`, `.tsx`
- **Python**: `.py`
- **Java**: `.java`
- **C/C++**: `.c`, `.cpp`
- **Go**: `.go`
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
├── server.js                    # Main backend server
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
│   │   └── LoadingModal.jsx   # Loading and progress indicators
│   └── utils/
│       └── crypto.js          # Client-side encryption utilities
├── sessions/                   # Temporary session storage
├── uploads/                    # Temporary file uploads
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
   - Ensure both backend (port 3001) and frontend (port 5173) are running
   - Check that no other applications are using these ports
   - Try running `npm run dev:full` to start both servers

4. **GitHub OAuth issues**
   - Verify your OAuth app callback URL matches the server port
   - Check that Client ID and Secret are correctly set in `.env`
   - Ensure the repository is accessible with your account

### Development Commands

```bash
# Start both frontend and backend in development mode
npm run dev:full

# Start only the backend server
npm run server

# Start only the frontend dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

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

---

**Made with ❤️ by developers who love to code and chat with Birb! 🐦✨**
