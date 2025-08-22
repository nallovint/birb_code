const fs = require('fs-extra');
const path = require('path');

// Import function extraction from groqClient
const { extractFunctionsFromCode } = require('./groqClient');

const CODE_EXTENSIONS = [
  '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cpp', '.c', '.cs', 
  '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.clj',
  '.html', '.css', '.scss', '.sass', '.vue', '.svelte', '.astro',
  '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
  '.md', '.txt', '.sh', '.bash', '.zsh', '.fish', '.ps1',
  '.glsl', '.vert', '.frag', '.tesc', '.tese', '.geom', '.comp',
  '.hlsl', '.fx', '.shader', '.wgsl'
];

const IGNORE_DIRS = [
  'node_modules', '.git', '.svn', '.hg', '.DS_Store', 'dist', 'build',
  'coverage', '.nyc_output', '.next', '.nuxt', '.cache', 'tmp',
  'vendor', '__pycache__', '.pytest_cache', '.mypy_cache'
];

const IGNORE_FILES = [
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml',
  '.gitignore', '.env', '.env.local', '.env.production'
];

/**
 * Analyze the structure of a codebase
 * @param {string} rootPath - Root directory to analyze
 * @param {Function} progressCallback - Optional callback for progress updates
 * @returns {Object} Analysis results
 */
async function analyzeCodeStructure(rootPath, progressCallback = null) {
  try {
      const analysis = {
    summary: {},
    fileStructure: [],
    languages: new Set(),
    dependencies: {},
    keyFiles: [],
    issues: [],
    suggestions: [],
    fileContents: {} 
  };

    // Stage 1: Get file structure
    if (progressCallback) {
      progressCallback('file_structure', 0, 1, 'Scanning file structure...');
    }
    analysis.fileStructure = await getFileStructure(rootPath);
    if (progressCallback) {
      progressCallback('file_structure', 1, 1, 'File structure scanned');
    }
    
    // Stage 2: Analyze files
    await analyzeFiles(rootPath, analysis, progressCallback);
    
    // Stage 3: Extract functions and build interconnectivity
    if (progressCallback) {
      progressCallback('function_extraction', 0, 1, 'Extracting functions and building dependency map...');
    }
    try {
      analysis.functionIndex = extractFunctionsFromCode(analysis);
      console.log(`🔗 Extracted ${analysis.functionIndex.summary.totalFunctions} functions with interconnectivity`);
    } catch (error) {
      console.error('❌ Error extracting functions:', error);
      analysis.functionIndex = { functions: [], interconnectivity: {}, summary: { totalFunctions: 0, languages: {}, mostComplexFiles: [] } };
    }
    if (progressCallback) {
      progressCallback('function_extraction', 1, 1, 'Function extraction complete');
    }
    
    // Stage 4: Generate summary
    if (progressCallback) {
      progressCallback('summary', 0, 1, 'Generating analysis summary...');
    }
    analysis.summary = generateSummary(analysis);
    if (progressCallback) {
      progressCallback('summary', 1, 1, 'Analysis complete');
    }
    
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
 * @param {Function} progressCallback - Optional callback for progress updates
 */
async function analyzeFiles(rootPath, analysis, progressCallback = null) {
  const files = await getAllFiles(rootPath);
  console.log(`🔍 Found ${files.length} files to analyze`);
  
  let processedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;
  
  // Filter files that need analysis
  const filesToAnalyze = files.filter(file => {
    const ext = path.extname(file).toLowerCase();
    return CODE_EXTENSIONS.includes(ext) || ext === '.json' || ext === '.md';
  });
  
  if (progressCallback) {
    progressCallback('file_analysis', 0, filesToAnalyze.length, `Starting analysis of ${filesToAnalyze.length} files...`);
  }
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    try {
      const ext = path.extname(file).toLowerCase();
      const relativePath = path.relative(rootPath, file);
      
      if (CODE_EXTENSIONS.includes(ext)) {
        if (progressCallback) {
          progressCallback('file_analysis', processedCount, filesToAnalyze.length, `Analyzing code file: ${relativePath}`);
        }
        console.log(`🔍 Analyzing code file: ${relativePath} (${ext})`);
        await analyzeCodeFile(file, relativePath, ext, analysis);
        processedCount++;
      } else if (ext === '.json') {
        if (progressCallback) {
          progressCallback('file_analysis', processedCount, filesToAnalyze.length, `Analyzing JSON file: ${relativePath}`);
        }
        console.log(`🔍 Analyzing JSON file: ${relativePath}`);
        await analyzeJsonFile(file, relativePath, analysis);
        processedCount++;
      } else if (ext === '.md') {
        if (progressCallback) {
          progressCallback('file_analysis', processedCount, filesToAnalyze.length, `Analyzing Markdown file: ${relativePath}`);
        }
        console.log(`🔍 Analyzing Markdown file: ${relativePath}`);
        await analyzeMarkdownFile(file, relativePath, analysis);
        processedCount++;
      } else {
        console.log(`🔍 Skipping file: ${relativePath} (${ext}) - not in CODE_EXTENSIONS`);
        skippedCount++;
      }
    } catch (error) {
      console.error(`❌ Error analyzing file ${file}:`, error);
      errorCount++;
      analysis.issues.push({
        type: 'file_analysis_error',
        file: path.relative(rootPath, file),
        error: error.message
      });
    }
  }
  
  if (progressCallback) {
    progressCallback('file_analysis', filesToAnalyze.length, filesToAnalyze.length, 'File analysis complete');
  }
  
  console.log(`📊 Analysis Summary:`);
  console.log(`  - Total files found: ${files.length}`);
  console.log(`  - Files processed: ${processedCount}`);
  console.log(`  - Files skipped: ${skippedCount}`);
  console.log(`  - Files with errors: ${errorCount}`);
  console.log(`  - Issues found: ${analysis.issues.length}`);
  console.log(`  - Suggestions found: ${analysis.suggestions.length}`);
  
  // Debug: Show some example issues
  if (analysis.issues.length > 0) {
    console.log(`  - Example issues:`, analysis.issues.slice(0, 3).map(issue => ({
      type: issue.type,
      severity: issue.severity,
      message: issue.message?.substring(0, 50) + '...',
      file: issue.file
    })));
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
        console.log(`🚫 Ignoring: ${item} (${stats.isDirectory() ? 'directory' : 'file'})`);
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
  const stats = await fs.stat(filePath);
  const fileSizeKB = Math.round(stats.size / 1024);
  
  // Skip very large files to avoid memory issues
  if (fileSizeKB > 1000) { // Skip files larger than 1MB
    console.log(`  ⚠️ Skipping large file: ${relativePath} (${fileSizeKB}KB)`);
    return;
  }
  
  const content = await fs.readFile(filePath, 'utf8');
  const language = getLanguageFromExtension(extension);
  
  // Store file content for function extraction
  analysis.fileContents[relativePath] = content;
  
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
    console.log(`  ✅ Found ${patterns.issues.length} issues in ${relativePath}`);
    analysis.issues.push(...patterns.issues.map(issue => ({
      ...issue,
      file: relativePath
    })));
  }
  
  if (patterns.suggestions.length > 0) {
    console.log(`  💡 Found ${patterns.suggestions.length} suggestions in ${relativePath}`);
    analysis.suggestions.push(...patterns.suggestions.map(suggestion => ({
      ...suggestion,
      file: relativePath
    })));
  }
  
  if (patterns.issues.length === 0 && patterns.suggestions.length === 0) {
    console.log(`  ⚪ No issues/suggestions found in ${relativePath}`);
  } else {
    console.log(`  📊 Summary for ${relativePath}: ${patterns.issues.length} issues, ${patterns.suggestions.length} suggestions`);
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
    '.ps1': 'PowerShell',
    // Shader files
    '.glsl': 'GLSL',
    '.vert': 'GLSL Vertex Shader',
    '.frag': 'GLSL Fragment Shader',
    '.tesc': 'GLSL Tessellation Control Shader',
    '.tese': 'GLSL Tessellation Evaluation Shader',
    '.geom': 'GLSL Geometry Shader',
    '.comp': 'GLSL Compute Shader',
    '.hlsl': 'HLSL',
    '.fx': 'HLSL Effect File',
    '.shader': 'Shader',
    '.wgsl': 'WGSL'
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
  
  // Check for hardcoded values (longer strings)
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

  // Check for hardcoded URLs and API endpoints
  const urlMatches = content.match(/['"`](https?:\/\/[^'"`]+)['"`]/g);
  if (urlMatches) {
    patterns.suggestions.push({
      type: 'hardcoded_url',
      message: `Found ${urlMatches.length} hardcoded URLs - consider using environment variables`,
      recommendedFix: {
        description: 'Extract URLs to environment variables for better configuration management',
        codeExample: `// Instead of:
const apiUrl = 'https://api.example.com/v1/users';

// Use environment variables:
const apiUrl = process.env.API_BASE_URL + '/v1/users';`,
        implementation: 'Move URLs to environment variables and use them in your code.'
      }
    });
  }

  // Check for hardcoded numbers that might be configuration values
  const configNumberMatches = content.match(/\b(port|timeout|delay|limit|max|min)\s*[:=]\s*(\d+)\b/gi);
  if (configNumberMatches) {
    patterns.suggestions.push({
      type: 'hardcoded_config',
      message: `Found ${configNumberMatches.length} hardcoded configuration values - consider using environment variables`,
      recommendedFix: {
        description: 'Extract configuration numbers to environment variables',
        codeExample: `// Instead of:
const port = 3000;
const timeout = 5000;

// Use environment variables:
const port = process.env.PORT || 3000;
const timeout = process.env.TIMEOUT || 5000;`,
        implementation: 'Move configuration numbers to environment variables with sensible defaults.'
      }
    });
  }

  // Check for potential performance issues
  const performanceIssues = [];
  
  // Check for nested loops (potential O(n²) complexity)
  const nestedLoopMatches = content.match(/(for|while|forEach|map|filter|reduce)\s*\([^)]*\)\s*\{[^}]*?(for|while|forEach|map|filter|reduce)\s*\(/g);
  if (nestedLoopMatches) {
    performanceIssues.push({
      type: 'nested_loops',
      count: nestedLoopMatches.length,
      message: 'Nested loops detected - potential performance bottleneck'
    });
  }

  // Check for large object/array literals
  const largeObjectMatches = content.match(/\{[^}]{500,}\}/g);
  if (largeObjectMatches) {
    performanceIssues.push({
      type: 'large_objects',
      count: largeObjectMatches.length,
      message: 'Large object literals detected - consider external data files'
    });
  }

  // Check for potential memory leaks
  const memoryLeakMatches = content.match(/(addEventListener|setInterval|setTimeout)\s*\([^)]*\)/g);
  if (memoryLeakMatches && !content.includes('removeEventListener') && !content.includes('clearInterval') && !content.includes('clearTimeout')) {
    performanceIssues.push({
      type: 'potential_memory_leaks',
      count: memoryLeakMatches.length,
      message: 'Event listeners/timeouts detected without cleanup - potential memory leak'
    });
  }

  // Add performance issues as suggestions
  performanceIssues.forEach(issue => {
    patterns.suggestions.push({
      type: issue.type,
      message: `${issue.message} (${issue.count} instances)`,
      recommendedFix: {
        description: `Address ${issue.type.replace(/_/g, ' ')} for better performance`,
        codeExample: getPerformanceFixExample(issue.type),
        implementation: getPerformanceFixImplementation(issue.type)
      }
    });
  });

  // Check for accessibility issues
  const accessibilityIssues = [];
  
  // Check for missing alt attributes on images
  const imgMatches = content.match(/<img[^>]*>/g);
  if (imgMatches) {
    const missingAlt = imgMatches.filter(img => !img.includes('alt='));
    if (missingAlt.length > 0) {
      accessibilityIssues.push({
        type: 'missing_alt_attributes',
        count: missingAlt.length,
        message: 'Images missing alt attributes - accessibility issue'
      });
    }
  }

  // Check for missing ARIA labels
  const interactiveElements = content.match(/<(button|input|select|textarea)[^>]*>/g);
  if (interactiveElements) {
    const missingAria = interactiveElements.filter(el => !el.includes('aria-') && !el.includes('id='));
    if (missingAria.length > 0) {
      accessibilityIssues.push({
        type: 'missing_aria_labels',
        count: missingAria.length,
        message: 'Interactive elements missing ARIA labels - accessibility issue'
      });
    }
  }

  // Add accessibility issues as suggestions
  accessibilityIssues.forEach(issue => {
    patterns.suggestions.push({
      type: issue.type,
      message: `${issue.message} (${issue.count} instances)`,
      recommendedFix: {
        description: `Improve accessibility by addressing ${issue.type.replace(/_/g, ' ')}`,
        codeExample: getAccessibilityFixExample(issue.type),
        implementation: getAccessibilityFixImplementation(issue.type)
      }
    });
  });
  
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
  
  // GLSL-specific patterns
  if (language.includes('GLSL') || language === 'HLSL' || language === 'WGSL') {
    // Check for missing precision qualifiers
    const hasPrecision = content.includes('precision');
    if (!hasPrecision) {
      patterns.suggestions.push({
        type: 'glsl_missing_precision',
        message: 'Missing precision qualifiers - recommended for better performance and compatibility',
        recommendedFix: {
          description: 'Add precision qualifiers to your shader for better performance and compatibility',
          codeExample: `// Add at the top of your shader:
precision mediump float;
precision mediump int;

// Or for high precision:
precision highp float;
precision highp int;`,
          implementation: 'Add precision qualifiers at the beginning of your shader. Use mediump for most cases, highp for high precision requirements, or lowp for better performance.'
        }
      });
    }

    // Check for unused variables
    const uniformMatches = content.match(/uniform\s+\w+\s+(\w+)/g);
    const attributeMatches = content.match(/attribute\s+\w+\s+(\w+)/g);
    const varyingMatches = content.match(/varying\s+\w+\s+(\w+)/g);
    
    if (uniformMatches || attributeMatches || varyingMatches) {
      patterns.suggestions.push({
        type: 'glsl_unused_variables',
        message: 'Check for unused uniform/attribute/varying variables - they can impact performance',
        recommendedFix: {
          description: 'Remove unused shader variables to improve performance',
          codeExample: `// Remove unused variables:
// uniform vec3 unusedColor; // Remove this if not used

// Keep only what you need:
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
attribute vec3 position;
varying vec2 vUv;`,
          implementation: 'Review all uniform, attribute, and varying declarations and remove any that are not actually used in the shader code.'
        }
      });
    }

    // Check for hardcoded magic numbers in shaders
    const magicNumberMatches = content.match(/\b\d+\.\d+\b/g);
    if (magicNumberMatches && magicNumberMatches.length > 5) {
      patterns.suggestions.push({
        type: 'glsl_magic_numbers',
        message: 'Found hardcoded magic numbers - consider using named constants',
        recommendedFix: {
          description: 'Replace magic numbers with named constants for better readability',
          codeExample: `// Instead of:
float brightness = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;

// Use named constants:
const float RED_WEIGHT = 0.299;
const float GREEN_WEIGHT = 0.587;
const float BLUE_WEIGHT = 0.114;
float brightness = color.r * RED_WEIGHT + color.g * GREEN_WEIGHT + color.b * BLUE_WEIGHT;`,
          implementation: 'Define constants at the top of your shader for any magic numbers. This makes the code more readable and maintainable.'
        }
      });
    }

    // Check for missing main function
    if (!content.includes('void main()')) {
      patterns.issues.push({
        type: 'glsl_missing_main',
        severity: 'error',
        message: 'Missing main() function - required for shader execution',
        recommendedFix: {
          description: 'Add a main() function to your shader',
          codeExample: `void main() {
    // Your shader logic here
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); // For fragment shaders
    // or
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); // For vertex shaders
}`,
          implementation: 'Every shader must have a main() function. Add it with the appropriate output assignments for your shader type.'
        }
      });
    }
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

// Helper functions for performance fixes
function getPerformanceFixExample(type) {
  switch (type) {
    case 'nested_loops':
      return `// Instead of nested loops:
for (let i = 0; i < array1.length; i++) {
  for (let j = 0; j < array2.length; j++) {
    // O(n²) complexity
  }
}

// Use more efficient approaches:
// 1. Use Map/Set for lookups
const set = new Set(array2);
for (let i = 0; i < array1.length; i++) {
  if (set.has(array1[i])) {
    // O(n) complexity
  }
}

// 2. Use flatMap for transformations
const result = array1.flatMap(item => 
  array2.filter(other => condition(item, other))
);`;
    
    case 'large_objects':
      return `// Instead of large inline objects:
const config = {
  // 500+ lines of configuration
};

// Use external files:
// config.js
export const config = {
  // Import from separate files
  ...import('./config/database.js'),
  ...import('./config/api.js')
};`;
    
    case 'potential_memory_leaks':
      return `// Instead of adding listeners without cleanup:
element.addEventListener('click', handler);

// Always clean up:
const handler = () => { /* ... */ };
element.addEventListener('click', handler);

// Clean up on component unmount:
useEffect(() => {
  return () => {
    element.removeEventListener('click', handler);
  };
}, []);`;
    
    default:
      return 'Review the code for potential performance improvements.';
  }
}

function getPerformanceFixImplementation(type) {
  switch (type) {
    case 'nested_loops':
      return 'Replace nested loops with more efficient data structures like Maps, Sets, or use built-in array methods like flatMap. Consider if the nested iteration is necessary or if it can be optimized.';
    
    case 'large_objects':
      return 'Move large object literals to separate files and import them. This improves maintainability and reduces bundle size.';
    
    case 'potential_memory_leaks':
      return 'Always clean up event listeners, intervals, and timeouts when components unmount or when they are no longer needed. Use useEffect cleanup functions in React.';
    
    default:
      return 'Review and optimize the code for better performance.';
  }
}

// Helper functions for accessibility fixes
function getAccessibilityFixExample(type) {
  switch (type) {
    case 'missing_alt_attributes':
      return `// Instead of:
<img src="image.jpg" />

// Add descriptive alt text:
<img src="image.jpg" alt="Description of the image" />

// For decorative images:
<img src="decoration.jpg" alt="" role="presentation" />`;
    
    case 'missing_aria_labels':
      return `// Instead of:
<button>Click me</button>
<input type="text" />

// Add proper labels:
<button aria-label="Close dialog">X</button>
<input type="text" aria-label="Search query" />

// Or use associated labels:
<label for="search">Search:</label>
<input type="text" id="search" />`;
    
    default:
      return 'Add appropriate accessibility attributes to improve user experience for screen readers and other assistive technologies.';
  }
}

function getAccessibilityFixImplementation(type) {
  switch (type) {
    case 'missing_alt_attributes':
      return 'Add descriptive alt text to all images. Use empty alt="" for decorative images. Ensure alt text conveys the same information as the image.';
    
    case 'missing_aria_labels':
      return 'Add aria-label, aria-labelledby, or associated label elements to all interactive elements. This helps screen readers understand the purpose of each element.';
    
    default:
      return 'Review and improve accessibility by adding appropriate ARIA attributes and labels.';
  }
}

/**
 * Create a comprehensive project index for chat context
 * @param {Object} analysis - Code analysis results
 * @returns {Object} Project index with structured context
 */
function createProjectIndex(analysis) {
  // Ensure analysis is an object
  if (!analysis || typeof analysis !== 'object') {
    console.log('createProjectIndex: Invalid analysis object, returning empty index');
    return {
      summary: {},
      files: {},
      functions: {},
      classes: {},
      imports: {},
      dependencies: {},
      issues: [],
      suggestions: [],
      structure: [],
      keyFiles: [],
      patterns: {},
      metadata: {
        totalFiles: 0,
        languages: [],
        complexity: 'Unknown',
        lastIndexed: new Date().toISOString()
      }
    };
  }

  const index = {
    summary: analysis.summary || {},
    files: {},
    functions: {},
    classes: {},
    imports: {},
    dependencies: analysis.dependencies || {},
    issues: analysis.issues || [],
    suggestions: analysis.suggestions || [],
    structure: analysis.fileStructure || [],
    keyFiles: analysis.keyFiles || [],
    patterns: {},
    metadata: {
      totalFiles: analysis.summary?.totalFiles || 0,
      languages: analysis.summary?.languages || [],
      complexity: analysis.summary?.estimatedComplexity || 'Unknown',
      lastIndexed: new Date().toISOString()
    }
  };

  // Index files by content and structure
  if (analysis.files && Array.isArray(analysis.files)) {
    analysis.files.forEach(file => {
      if (!file || !file.path) {
        console.log('createProjectIndex: Skipping file without path');
        return;
      }

      try {
        index.files[file.path] = {
          path: file.path,
          language: file.language || 'unknown',
          size: file.size || 0,
          lines: file.lines || 0,
          functions: file.functions || [],
          classes: file.classes || [],
          imports: file.imports || [],
          exports: file.exports || [],
          dependencies: file.dependencies || [],
          issues: file.issues || [],
          suggestions: file.suggestions || []
        };

        // Index functions
        if (file.functions && Array.isArray(file.functions)) {
          file.functions.forEach(func => {
            if (func && func.name) {
              const funcKey = `${file.path}:${func.name}`;
              index.functions[funcKey] = {
                ...func,
                file: file.path,
                language: file.language || 'unknown'
              };
            }
          });
        }

        // Index classes
        if (file.classes && Array.isArray(file.classes)) {
          file.classes.forEach(cls => {
            if (cls && cls.name) {
              const classKey = `${file.path}:${cls.name}`;
              index.classes[classKey] = {
                ...cls,
                file: file.path,
                language: file.language || 'unknown'
              };
            }
          });
        }

        // Index imports
        if (file.imports && Array.isArray(file.imports)) {
          file.imports.forEach(imp => {
            if (imp && imp.module) {
              if (!index.imports[imp.module]) {
                index.imports[imp.module] = [];
              }
              index.imports[imp.module].push({
                file: file.path,
                import: imp
              });
            }
          });
        }
      } catch (error) {
        console.log(`createProjectIndex: Error processing file ${file.path}:`, error.message);
      }
    });
  }

  // Identify patterns
  index.patterns = identifyCodePatterns(analysis);

  return index;
}

/**
 * Identify common code patterns in the project
 * @param {Object} analysis - Code analysis results
 * @returns {Object} Identified patterns
 */
function identifyCodePatterns(analysis) {
  // Ensure analysis is an object
  if (!analysis || typeof analysis !== 'object') {
    console.log('identifyCodePatterns: Invalid analysis object, returning empty patterns');
    return {
      frameworks: [],
      libraries: [],
      architectural: [],
      coding: []
    };
  }

  const patterns = {
    frameworks: [],
    libraries: [],
    architectural: [],
    coding: []
  };

  // Detect frameworks and libraries
  if (analysis.dependencies && typeof analysis.dependencies === 'object') {
    const deps = analysis.dependencies;
    
    try {
      // Frontend frameworks
      if (deps.dependencies?.react) patterns.frameworks.push('React');
      if (deps.dependencies?.vue) patterns.frameworks.push('Vue');
      if (deps.dependencies?.angular) patterns.frameworks.push('Angular');
      if (deps.dependencies?.svelte) patterns.frameworks.push('Svelte');
      
      // Backend frameworks
      if (deps.dependencies?.express) patterns.frameworks.push('Express.js');
      if (deps.dependencies?.fastify) patterns.frameworks.push('Fastify');
      if (deps.dependencies?.koa) patterns.frameworks.push('Koa');
      if (deps.dependencies?.next) patterns.frameworks.push('Next.js');
      if (deps.dependencies?.nuxt) patterns.frameworks.push('Nuxt.js');
      
      // UI libraries
      if (deps.dependencies?.tailwindcss) patterns.libraries.push('Tailwind CSS');
      if (deps.dependencies?.bootstrap) patterns.libraries.push('Bootstrap');
      if (deps.dependencies?.material) patterns.libraries.push('Material-UI');
      if (deps.dependencies?.chakra) patterns.libraries.push('Chakra UI');
      
      // State management
      if (deps.dependencies?.redux) patterns.libraries.push('Redux');
      if (deps.dependencies?.zustand) patterns.libraries.push('Zustand');
      if (deps.dependencies?.recoil) patterns.libraries.push('Recoil');
    } catch (error) {
      console.log('identifyCodePatterns: Error processing dependencies:', error.message);
    }
  }

  // Detect architectural patterns
  if (analysis.fileStructure && Array.isArray(analysis.fileStructure)) {
    const structure = analysis.fileStructure;
    
    try {
      // Check for common folder structures
      if (structure.some(item => item && item.name === 'components' && item.type === 'directory')) {
        patterns.architectural.push('Component-based architecture');
      }
      if (structure.some(item => item && item.name === 'pages' && item.type === 'directory')) {
        patterns.architectural.push('Page-based routing');
      }
      if (structure.some(item => item && item.name === 'api' && item.type === 'directory')) {
        patterns.architectural.push('API routes');
      }
      if (structure.some(item => item && item.name === 'utils' && item.type === 'directory')) {
        patterns.architectural.push('Utility functions');
      }
      if (structure.some(item => item && item.name === 'hooks' && item.type === 'directory')) {
        patterns.architectural.push('Custom hooks');
      }
    } catch (error) {
      console.log('identifyCodePatterns: Error processing file structure:', error.message);
    }
  }

  // Detect coding patterns
  if (analysis.files && Array.isArray(analysis.files)) {
    const files = analysis.files;
    let hasAsyncAwait = false;
    let hasPromises = false;
    let hasClasses = false;
    let hasFunctions = false;
    
    try {
      files.forEach(file => {
        if (file && file.content && typeof file.content === 'string') {
          if (file.content.includes('async') && file.content.includes('await')) {
            hasAsyncAwait = true;
          }
          if (file.content.includes('Promise')) {
            hasPromises = true;
          }
          if (file.content.includes('class ')) {
            hasClasses = true;
          }
          if (file.content.includes('function ') || file.content.includes('=>')) {
            hasFunctions = true;
          }
        }
      });

      if (hasAsyncAwait) patterns.coding.push('Async/await pattern');
      if (hasPromises) patterns.coding.push('Promise-based code');
      if (hasClasses) patterns.coding.push('Class-based components');
      if (hasFunctions) patterns.coding.push('Functional programming');
    } catch (error) {
      console.log('identifyCodePatterns: Error processing coding patterns:', error.message);
    }
  }

  return patterns;
}

module.exports = {
  analyzeCodeStructure,
  createProjectIndex,
  identifyCodePatterns
};
