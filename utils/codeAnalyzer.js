const fs = require('fs-extra');
const path = require('path');

// File extensions to analyze
const CODE_EXTENSIONS = [
  '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', 
  '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.clj',
  '.html', '.css', '.scss', '.sass', '.vue', '.svelte', '.astro',
  '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
  '.md', '.txt', '.sh', '.bash', '.zsh', '.fish', '.ps1',
  // Shader files
  '.glsl', '.vert', '.frag', '.tesc', '.tese', '.geom', '.comp',
  '.hlsl', '.fx', '.shader', '.wgsl'
];

// Directories to ignore
const IGNORE_DIRS = [
  'node_modules', '.git', '.svn', '.hg', '.DS_Store', 'dist', 'build',
  'coverage', '.nyc_output', '.next', '.nuxt', '.cache', 'tmp',
  'vendor', '__pycache__', '.pytest_cache', '.mypy_cache'
];

// Files to ignore
const IGNORE_FILES = [
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
  '.gitignore', '.env', '.env.local', '.env.production'
];

/**
 * Analyze the structure of a codebase
 * @param {string} rootPath - Root directory to analyze
 * @returns {Object} Analysis results
 */
async function analyzeCodeStructure(rootPath) {
  try {
    const analysis = {
      summary: {},
      fileStructure: [],
      languages: new Set(),
      dependencies: {},
      keyFiles: [],
      issues: [],
      suggestions: []
    };

    // Get file structure
    analysis.fileStructure = await getFileStructure(rootPath);
    
    // Analyze files
    await analyzeFiles(rootPath, analysis);
    
    // Generate summary
    analysis.summary = generateSummary(analysis);
    
    // Convert Set to Array for JSON serialization
    analysis.languages = Array.from(analysis.languages);
    
    return analysis;
  } catch (error) {
    console.error('Error analyzing code structure:', error);
    throw error;
  }
}

/**
 * Get the file structure recursively
 * @param {string} dirPath - Directory path
 * @param {string} relativePath - Relative path for display
 * @returns {Array} File structure array
 */
async function getFileStructure(dirPath, relativePath = '') {
  const structure = [];
  
  try {
    const items = await fs.readdir(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const relativeItemPath = path.join(relativePath, item);
      const stats = await fs.stat(fullPath);
      
      // Skip ignored directories and files
      if (shouldIgnore(item, fullPath, stats.isDirectory())) {
        continue;
      }
      
      if (stats.isDirectory()) {
        const children = await getFileStructure(fullPath, relativeItemPath);
        structure.push({
          name: item,
          type: 'directory',
          path: relativeItemPath,
          children: children
        });
      } else {
        const ext = path.extname(item).toLowerCase();
        structure.push({
          name: item,
          type: 'file',
          path: relativeItemPath,
          extension: ext,
          size: stats.size
        });
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error);
  }
  
  return structure;
}

/**
 * Check if a file or directory should be ignored
 * @param {string} name - File/directory name
 * @param {string} fullPath - Full path
 * @param {boolean} isDirectory - Whether it's a directory
 * @returns {boolean} Whether to ignore
 */
function shouldIgnore(name, fullPath, isDirectory) {
  if (isDirectory) {
    return IGNORE_DIRS.includes(name) || name.startsWith('.');
  } else {
    return IGNORE_FILES.includes(name) || name.startsWith('.');
  }
}

/**
 * Analyze individual files for content and patterns
 * @param {string} rootPath - Root directory
 * @param {Object} analysis - Analysis object to populate
 */
async function analyzeFiles(rootPath, analysis) {
  const files = await getAllFiles(rootPath);
  
  for (const file of files) {
    try {
      const ext = path.extname(file).toLowerCase();
      const relativePath = path.relative(rootPath, file);
      
      if (CODE_EXTENSIONS.includes(ext)) {
        await analyzeCodeFile(file, relativePath, ext, analysis);
      } else if (ext === '.json') {
        await analyzeJsonFile(file, relativePath, analysis);
      } else if (ext === '.md') {
        await analyzeMarkdownFile(file, relativePath, analysis);
      }
    } catch (error) {
      console.error(`Error analyzing file ${file}:`, error);
      analysis.issues.push({
        type: 'file_analysis_error',
        file: path.relative(rootPath, file),
        error: error.message
      });
    }
  }
}

/**
 * Get all files recursively
 * @param {string} dirPath - Directory path
 * @returns {Array} Array of file paths
 */
async function getAllFiles(dirPath) {
  const files = [];
  
  try {
    const items = await fs.readdir(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stats = await fs.stat(fullPath);
      
      if (shouldIgnore(item, fullPath, stats.isDirectory())) {
        continue;
      }
      
      if (stats.isDirectory()) {
        const subFiles = await getAllFiles(fullPath);
        files.push(...subFiles);
      } else {
        files.push(fullPath);
      }
    }
  } catch (error) {
    console.error(`Error reading directory ${dirPath}:`, error);
  }
  
  return files;
}

/**
 * Analyze a code file
 * @param {string} filePath - File path
 * @param {string} relativePath - Relative path
 * @param {string} extension - File extension
 * @param {Object} analysis - Analysis object
 */
async function analyzeCodeFile(filePath, relativePath, extension, analysis) {
  const content = await fs.readFile(filePath, 'utf8');
  const language = getLanguageFromExtension(extension);
  
  analysis.languages.add(language);
  
  // Detect key files
  if (isKeyFile(relativePath, content)) {
    analysis.keyFiles.push({
      path: relativePath,
      language: language,
      reason: getKeyFileReason(relativePath)
    });
  }
  
  // Analyze content patterns
  const patterns = analyzeCodePatterns(content, language);
  if (patterns.issues.length > 0) {
    analysis.issues.push(...patterns.issues.map(issue => ({
      ...issue,
      file: relativePath
    })));
  }
  
  if (patterns.suggestions.length > 0) {
    analysis.suggestions.push(...patterns.suggestions.map(suggestion => ({
      ...suggestion,
      file: relativePath
    })));
  }
}

/**
 * Analyze a JSON file
 * @param {string} filePath - File path
 * @param {string} relativePath - Relative path
 * @param {Object} analysis - Analysis object
 */
async function analyzeJsonFile(filePath, relativePath, analysis) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(content);
    
    // Check for package.json
    if (relativePath === 'package.json') {
      analysis.dependencies.npm = {
        dependencies: data.dependencies || {},
        devDependencies: data.devDependencies || {},
        scripts: data.scripts || {},
        name: data.name,
        version: data.version
      };
    }
    
    // Check for other config files
    if (relativePath.includes('tsconfig.json')) {
      analysis.dependencies.typescript = data;
    }
    
    if (relativePath.includes('.eslintrc')) {
      analysis.dependencies.eslint = data;
    }
    
  } catch (error) {
    analysis.issues.push({
      type: 'json_parse_error',
      file: relativePath,
      error: error.message
    });
  }
}

/**
 * Analyze a Markdown file
 * @param {string} filePath - File path
 * @param {string} relativePath - Relative path
 * @param {Object} analysis - Analysis object
 */
async function analyzeMarkdownFile(filePath, relativePath, analysis) {
  const content = await fs.readFile(filePath, 'utf8');
  
  // Check for README files
  if (relativePath.toLowerCase().includes('readme')) {
    analysis.keyFiles.push({
      path: relativePath,
      language: 'markdown',
      reason: 'README file'
    });
  }
}

/**
 * Get language from file extension
 * @param {string} extension - File extension
 * @returns {string} Language name
 */
function getLanguageFromExtension(extension) {
  const languageMap = {
    '.js': 'JavaScript',
    '.jsx': 'React JSX',
    '.ts': 'TypeScript',
    '.tsx': 'React TypeScript',
    '.py': 'Python',
    '.java': 'Java',
    '.cpp': 'C++',
    '.c': 'C',
    '.cs': 'C#',
    '.php': 'PHP',
    '.rb': 'Ruby',
    '.go': 'Go',
    '.rs': 'Rust',
    '.swift': 'Swift',
    '.kt': 'Kotlin',
    '.scala': 'Scala',
    '.clj': 'Clojure',
    '.html': 'HTML',
    '.css': 'CSS',
    '.scss': 'SCSS',
    '.sass': 'Sass',
    '.vue': 'Vue',
    '.svelte': 'Svelte',
    '.astro': 'Astro',
    '.json': 'JSON',
    '.yaml': 'YAML',
    '.yml': 'YAML',
    '.toml': 'TOML',
    '.md': 'Markdown',
    '.sh': 'Shell',
    '.bash': 'Bash',
    '.zsh': 'Zsh',
    '.fish': 'Fish',
    '.ps1': 'PowerShell'
  };
  
  return languageMap[extension] || 'Unknown';
}

/**
 * Check if a file is a key file
 * @param {string} relativePath - Relative path
 * @param {string} content - File content
 * @returns {boolean} Whether it's a key file
 */
function isKeyFile(relativePath, content) {
  const keyPatterns = [
    /package\.json$/,
    /requirements\.txt$/,
    /pom\.xml$/,
    /build\.gradle$/,
    /Cargo\.toml$/,
    /go\.mod$/,
    /composer\.json$/,
    /Gemfile$/,
    /Dockerfile$/,
    /docker-compose\.yml$/,
    /\.env$/,
    /README\.md$/i,
    /LICENSE$/i,
    /tsconfig\.json$/,
    /webpack\.config\.js$/,
    /vite\.config\.js$/,
    /next\.config\.js$/,
    /tailwind\.config\.js$/,
    /\.eslintrc/,
    /\.prettierrc/
  ];
  
  return keyPatterns.some(pattern => pattern.test(relativePath));
}

/**
 * Get reason why a file is considered key
 * @param {string} relativePath - Relative path
 * @returns {string} Reason
 */
function getKeyFileReason(relativePath) {
  if (relativePath === 'package.json') return 'Node.js package configuration';
  if (relativePath === 'requirements.txt') return 'Python dependencies';
  if (relativePath === 'pom.xml') return 'Maven configuration';
  if (relativePath === 'build.gradle') return 'Gradle configuration';
  if (relativePath === 'Cargo.toml') return 'Rust package configuration';
  if (relativePath === 'go.mod') return 'Go module configuration';
  if (relativePath === 'composer.json') return 'PHP Composer configuration';
  if (relativePath === 'Gemfile') return 'Ruby dependencies';
  if (relativePath === 'Dockerfile') return 'Docker configuration';
  if (relativePath.includes('README')) return 'Documentation';
  if (relativePath.includes('LICENSE')) return 'License information';
  if (relativePath.includes('tsconfig')) return 'TypeScript configuration';
  if (relativePath.includes('webpack.config')) return 'Webpack configuration';
  if (relativePath.includes('vite.config')) return 'Vite configuration';
  if (relativePath.includes('next.config')) return 'Next.js configuration';
  if (relativePath.includes('tailwind.config')) return 'Tailwind CSS configuration';
  if (relativePath.includes('.eslintrc')) return 'ESLint configuration';
  if (relativePath.includes('.prettierrc')) return 'Prettier configuration';
  
  return 'Configuration or documentation file';
}

/**
 * Analyze code patterns for issues and suggestions
 * @param {string} content - File content
 * @param {string} language - Programming language
 * @returns {Object} Patterns analysis
 */
function analyzeCodePatterns(content, language) {
  const patterns = {
    issues: [],
    suggestions: []
  };
  
  // Common patterns to check
  const lines = content.split('\n');
  
  // Check for TODO comments
  const todoMatches = content.match(/TODO|FIXME|HACK|XXX/gi);
  if (todoMatches) {
    patterns.issues.push({
      type: 'todo_comment',
      severity: 'info',
      message: `Found ${todoMatches.length} TODO/FIXME comments`,
      recommendedFix: {
        description: 'Replace TODO comments with actual implementation or create proper issue tracking',
        codeExample: `// Instead of:
// TODO: Implement error handling

// Do this:
try {
  // Your code here
} catch (error) {
  console.error('Error occurred:', error);
  // Handle the error appropriately
}`,
        implementation: 'Review each TODO comment and either implement the missing functionality or create a proper issue in your project management system.'
      }
    });
  }
  
  // Check for console.log statements (potential debugging code)
  const consoleMatches = content.match(/console\.(log|warn|error|debug)/g);
  if (consoleMatches) {
    patterns.suggestions.push({
      type: 'console_statement',
      message: `Found ${consoleMatches.length} console statements - consider removing for production`,
      recommendedFix: {
        description: 'Replace console statements with proper logging or remove for production',
        codeExample: `// Instead of:
console.log('User data:', userData);

// Use a proper logging library:
import logger from './logger';
logger.info('User data retrieved', { userId: userData.id });

// Or for debugging, use environment-based logging:
if (process.env.NODE_ENV === 'development') {
  console.log('Debug info:', debugData);
}`,
        implementation: 'Install a logging library like winston or pino and replace console statements with proper logging calls. Use environment variables to control debug output.'
      }
    });
  }
  
  // Check for hardcoded values
  const hardcodedMatches = content.match(/['"`][^'"`]{20,}['"`]/g);
  if (hardcodedMatches) {
    patterns.suggestions.push({
      type: 'hardcoded_value',
      message: `Found ${hardcodedMatches.length} potentially hardcoded values - consider using environment variables`,
      recommendedFix: {
        description: 'Extract hardcoded values to environment variables or configuration files',
        codeExample: `// Instead of:
const apiUrl = 'https://api.example.com/v1/users';

// Use environment variables:
const apiUrl = process.env.API_URL || 'https://api.example.com/v1/users';

// Or create a config file:
// config.js
export const config = {
  apiUrl: process.env.API_URL,
  databaseUrl: process.env.DATABASE_URL,
  port: process.env.PORT || 3000
};`,
        implementation: 'Create a .env file for environment variables and use a library like dotenv to load them. Move configuration values to a dedicated config file.'
      }
    });
  }
  
  // Check for long functions (more than 50 lines)
  let functionLines = 0;
  let inFunction = false;
  let functionStart = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*')) {
      if (trimmed.includes('function') || trimmed.includes('=>') || trimmed.includes('class')) {
        inFunction = true;
        functionLines = 0;
        functionStart = i;
      } else if (inFunction) {
        functionLines++;
        if (functionLines > 50) {
          patterns.suggestions.push({
            type: 'long_function',
            message: 'Function appears to be longer than 50 lines - consider breaking it down',
            recommendedFix: {
              description: 'Break down long functions into smaller, more focused functions',
              codeExample: `// Instead of one long function:
function processUserData(userData) {
  // 60+ lines of code doing multiple things
}

// Break it down:
function validateUserData(userData) {
  // Validation logic
}

function transformUserData(userData) {
  // Transformation logic
}

function saveUserData(userData) {
  // Save logic
}

function processUserData(userData) {
  const validated = validateUserData(userData);
  const transformed = transformUserData(validated);
  return saveUserData(transformed);
}`,
              implementation: 'Identify distinct responsibilities within the long function and extract them into separate functions. Each function should have a single responsibility.'
            }
          });
          inFunction = false;
        }
      }
    }
  }
  
  // Check for missing error handling
  const hasTryCatch = content.includes('try') && content.includes('catch');
  const hasAsyncAwait = content.includes('async') || content.includes('await');
  const hasPromise = content.includes('Promise') || content.includes('.then(');
  
  if ((hasAsyncAwait || hasPromise) && !hasTryCatch) {
    patterns.issues.push({
      type: 'missing_error_handling',
      severity: 'warning',
      message: 'Async operations found without proper error handling',
      recommendedFix: {
        description: 'Add proper error handling for async operations',
        codeExample: `// Instead of:
async function fetchData() {
  const response = await fetch('/api/data');
  return response.json();
}

// Add error handling:
async function fetchData() {
  try {
    const response = await fetch('/api/data');
    if (!response.ok) {
      throw new Error(\`HTTP error! status: \${response.status}\`);
    }
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch data:', error);
    throw error; // Re-throw or handle appropriately
  }
}`,
        implementation: 'Wrap async operations in try-catch blocks and handle errors appropriately. Consider using error boundaries in React applications.'
      }
    });
  }
  
  // Check for potential security issues
  const evalMatches = content.match(/eval\s*\(/g);
  if (evalMatches) {
    patterns.issues.push({
      type: 'security_risk',
      severity: 'high',
      message: 'Found eval() usage - potential security risk',
      recommendedFix: {
        description: 'Replace eval() with safer alternatives',
        codeExample: `// Instead of:
eval(userInput);

// Use safer alternatives:
// For JSON parsing:
const data = JSON.parse(userInput);

// For dynamic property access:
const value = obj[propertyName];

// For function calls:
const func = window[functionName];
if (typeof func === 'function') {
  func();
}`,
        implementation: 'Replace eval() with specific, safer alternatives based on your use case. Never execute user input directly.'
      }
    });
  }
  
  return patterns;
}

/**
 * Generate summary from analysis
 * @param {Object} analysis - Analysis object
 * @returns {Object} Summary
 */
function generateSummary(analysis) {
  const totalFiles = countFiles(analysis.fileStructure);
  const totalDirectories = countDirectories(analysis.fileStructure);
  
  return {
    totalFiles,
    totalDirectories,
    languages: Array.from(analysis.languages),
    hasDependencies: Object.keys(analysis.dependencies).length > 0,
    keyFilesCount: analysis.keyFiles.length,
    issuesCount: analysis.issues.length,
    suggestionsCount: analysis.suggestions.length,
    estimatedComplexity: estimateComplexity(analysis)
  };
}

/**
 * Count files in structure
 * @param {Array} structure - File structure
 * @returns {number} File count
 */
function countFiles(structure) {
  let count = 0;
  for (const item of structure) {
    if (item.type === 'file') {
      count++;
    } else if (item.children) {
      count += countFiles(item.children);
    }
  }
  return count;
}

/**
 * Count directories in structure
 * @param {Array} structure - File structure
 * @returns {number} Directory count
 */
function countDirectories(structure) {
  let count = 0;
  for (const item of structure) {
    if (item.type === 'directory') {
      count++;
      if (item.children) {
        count += countDirectories(item.children);
      }
    }
  }
  return count;
}

/**
 * Estimate code complexity
 * @param {Object} analysis - Analysis object
 * @returns {string} Complexity level
 */
function estimateComplexity(analysis) {
  const totalFiles = analysis.summary.totalFiles;
  const languages = analysis.languages.size;
  const dependencies = Object.keys(analysis.dependencies).length;
  
  if (totalFiles < 10 && languages <= 2 && dependencies <= 2) {
    return 'Simple';
  } else if (totalFiles < 50 && languages <= 3 && dependencies <= 5) {
    return 'Moderate';
  } else if (totalFiles < 200 && languages <= 5 && dependencies <= 10) {
    return 'Complex';
  } else {
    return 'Very Complex';
  }
}

module.exports = {
  analyzeCodeStructure
};
