# Birb Code Chat 🐦

A powerful Node.js application that analyzes code structure and provides an AI-powered chat interface for code review, suggestions, and improvements using Groq's LLM.

## Features

### 🔍 **Code Analysis**
- **Local Code Upload**: Upload ZIP files of your codebase for analysis
- **GitHub Integration**: Connect to GitHub repositories using personal access tokens
- **Multi-language Support**: Analyzes JavaScript, TypeScript, Python, Java, C++, and many more
- **Smart Pattern Detection**: Identifies issues, suggestions, and code patterns
- **Dependency Analysis**: Extracts and analyzes package.json, requirements.txt, and other config files

### 🤖 **AI-Powered Chat**
- **Real-time Chat**: Interactive chat interface with Groq's LLM
- **Code Review**: Get detailed analysis of potential issues and bugs
- **Performance Suggestions**: Receive optimization recommendations
- **Security Analysis**: Identify security vulnerabilities
- **Best Practices**: Language-specific best practice recommendations
- **Refactoring Help**: Suggestions for code improvements and architecture

### 🎨 **Modern Web UI**
- **Dark Theme**: Beautiful dark mode interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Updates**: Socket.IO for instant chat responses
- **Drag & Drop**: Easy file upload with drag and drop support
- **Session Management**: Persistent sessions with automatic cleanup
- **Encrypted Credentials**: Secure local storage of GitHub tokens with password protection

## Prerequisites

- **Node.js** (v16 or higher)
- **Git** (for GitHub repository cloning)
- **Groq API Key** (get one from [Groq Console](https://console.groq.com/))

## Installation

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
   cp env.example .env
   ```
   
   Edit `.env` and add your Groq API key:
   ```env
   GROQ_API_KEY=gsk_your_actual_api_key_here
   PORT=3000
   ```

4. **Start the application**
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## Usage

### Local Code Analysis

1. **Prepare your code**: Zip your entire code folder
2. **Upload**: Drag and drop the ZIP file or click to browse
3. **Wait for analysis**: The system will analyze your code structure
4. **Start chatting**: Ask questions about your code, request fixes, or get suggestions

### GitHub Repository Analysis

1. **Get a GitHub Token**:
   - Go to [GitHub Settings > Tokens](https://github.com/settings/tokens)
   - Click "Generate new token (classic)"
   - Give it a name like "Birb Code Chat"
   - Select scopes: `repo` and `read:user`
   - Copy the generated token

2. **Analyze repository**:
   - Switch to the "GitHub Repository" tab
   - Enter the repository URL (e.g., `https://github.com/username/repo`)
   - Paste your GitHub token
   - Choose whether to save credentials securely (optional)
   - Click "Analyze Repository"

### Chat with AI

Once your code is analyzed, you can:

- **Ask specific questions**: "What are the main issues in my code?"
- **Request improvements**: "How can I improve the performance?"
- **Get refactoring suggestions**: "Suggest some refactoring improvements"
- **Security analysis**: "Are there any security vulnerabilities?"
- **Best practices**: "What are the best practices for this code?"

### Managing GitHub Credentials

The app can securely store your GitHub credentials locally:

- **Save Credentials**: When analyzing a repository, choose to save credentials with a password
- **Auto-load**: Credentials are automatically loaded when you return to the app
- **Settings Management**: Use the Settings modal to view, load, or clear stored credentials
- **Security**: All credentials are encrypted with AES-256 and your chosen password

## API Endpoints

### POST `/api/analyze-local`
Upload and analyze local code ZIP file.

**Request**: `multipart/form-data`
- `codeZip`: ZIP file containing code

**Response**:
```json
{
  "sessionId": "1234567890",
  "analysis": { /* analysis results */ },
  "message": "Code analyzed successfully"
}
```

### POST `/api/analyze-github`
Analyze GitHub repository.

**Request**:
```json
{
  "repoUrl": "https://github.com/username/repo",
  "githubToken": "ghp_xxxxxxxxxxxxxxxxxxxx"
}
```

### POST `/api/chat`
Chat with AI about analyzed code.

**Request**:
```json
{
  "sessionId": "1234567890",
  "message": "What are the main issues in my code?",
  "context": "Additional context (optional)"
}
```

### GET `/api/session/:sessionId`
Get session information.

## Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GROQ_API_KEY` | Your Groq API key | Yes |
| `PORT` | Server port (default: 3000) | No |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID | No |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth client secret | No |

### Supported File Types

The application analyzes these file types:
- **JavaScript/TypeScript**: `.js`, `.jsx`, `.ts`, `.tsx`
- **Python**: `.py`
- **Java**: `.java`
- **C/C++**: `.c`, `.cpp`
- **C#**: `.cs`
- **PHP**: `.php`
- **Ruby**: `.rb`
- **Go**: `.go`
- **Rust**: `.rs`
- **Swift**: `.swift`
- **Kotlin**: `.kt`
- **HTML/CSS**: `.html`, `.css`, `.scss`, `.sass`
- **Vue/Svelte**: `.vue`, `.svelte`
- **Configuration**: `.json`, `.yaml`, `.yml`, `.toml`
- **Documentation**: `.md`, `.txt`
- **Shell scripts**: `.sh`, `.bash`, `.zsh`

## Architecture

```
birb_code_chat/
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── utils/
│   ├── codeAnalyzer.js    # Code analysis logic
│   ├── groqClient.js      # Groq API integration
│   └── githubService.js   # GitHub API integration
├── public/
│   ├── index.html         # Main web interface
│   ├── styles.css         # Styling
│   └── app.js            # Frontend JavaScript
├── sessions/              # Temporary session storage
├── uploads/               # Temporary file uploads
└── README.md             # This file
```

## Security Considerations

- **GitHub Tokens**: Tokens can be optionally stored locally with AES-256 encryption and password protection
- **Encryption**: Uses Web Crypto API with PBKDF2 key derivation (100,000 iterations)
- **Local Storage**: All encrypted data is stored in browser localStorage, never sent to server
- **File Uploads**: Uploaded files are automatically cleaned up after 24 hours
- **API Keys**: Store your Groq API key securely in environment variables
- **Session Management**: Sessions are automatically cleaned up after 24 hours

## Troubleshooting

### Common Issues

1. **"Failed to analyze code"**
   - Ensure your ZIP file contains valid code files
   - Check that the file size is under 50MB
   - Verify your Groq API key is valid

2. **"Failed to clone repository"**
   - Verify your GitHub token has the correct permissions
   - Check that the repository URL is correct
   - Ensure the repository is accessible with your token

3. **"No response from LLM"**
   - Check your Groq API key is valid and has credits
   - Verify your internet connection
   - Try again in a few moments

### Debug Mode

Run with debug logging:
```bash
DEBUG=* npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

If you encounter any issues or have questions:

1. Check the troubleshooting section above
2. Review the help guide in the application
3. Open an issue on GitHub

## Roadmap

- [ ] Support for more programming languages
- [ ] Advanced code metrics and complexity analysis
- [ ] Integration with more LLM providers
- [ ] Team collaboration features
- [ ] Code diff analysis
- [ ] Automated fix suggestions
- [ ] Integration with CI/CD pipelines
