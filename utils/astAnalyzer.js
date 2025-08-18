const fs = require('fs-extra');
const path = require('path');

// AST parsing libraries for different languages
let babelParser, babelTraverse, typescriptParser, pythonAst, treeSitter, treeSitterGo;

// Lazy load AST libraries to avoid startup overhead
async function loadASTLibraries() {
  if (!babelParser) {
    try {
      const babel = await import('@babel/parser');
      const traverse = await import('@babel/traverse');
      babelParser = babel.parse;
      babelTraverse = traverse.default;
    } catch (error) {
      console.warn('Babel parser not available for JavaScript/TypeScript AST analysis');
    }
  }
  
  if (!typescriptParser) {
    try {
      const ts = await import('typescript');
      typescriptParser = ts;
    } catch (error) {
      console.warn('TypeScript parser not available for TypeScript AST analysis');
    }
  }
  
  if (!pythonAst) {
    try {
      const ast = await import('ast');
      pythonAst = ast;
    } catch (error) {
      console.warn('Python AST parser not available for Python AST analysis');
    }
  }
  
  if (!treeSitter) {
    try {
      const Parser = await import('tree-sitter');
      treeSitter = Parser;
    } catch (error) {
      console.warn('Tree-sitter parser not available for Go AST analysis');
    }
  }
  
  if (!treeSitterGo) {
    try {
      const goGrammar = await import('tree-sitter-go');
      treeSitterGo = goGrammar;
    } catch (error) {
      console.warn('Tree-sitter Go grammar not available for Go AST analysis');
    }
  }
}

/**
 * Analyze code using AST for deeper bug detection
 * @param {string} filePath - File path
 * @param {string} content - File content
 * @param {string} language - Programming language
 * @param {Function} progressCallback - Optional callback for progress updates
 * @returns {Array} Array of AST-detected issues
 */
async function analyzeWithAST(filePath, content, language, progressCallback = null) {
  await loadASTLibraries();
  
  const issues = [];
  
  try {
    if (progressCallback) {
      progressCallback('ast_analysis', 0, 1, `Starting AST analysis for ${language} file...`);
    }
    
    switch (language) {
      case 'JavaScript':
      case 'React JSX':
        issues.push(...await analyzeJavaScriptAST(content, filePath));
        break;
      case 'TypeScript':
      case 'React TypeScript':
        issues.push(...await analyzeTypeScriptAST(content, filePath));
        break;
      case 'Python':
        issues.push(...await analyzePythonAST(content, filePath));
        break;
      case 'Go':
        issues.push(...await analyzeGoAST(content, filePath));
        break;
      default:
        // Fall back to regex-based analysis for unsupported languages
        issues.push(...analyzeWithRegex(content, language));
    }
    
    if (progressCallback) {
      progressCallback('ast_analysis', 1, 1, `AST analysis complete for ${language} file`);
    }
  } catch (error) {
    issues.push({
      type: 'ast_parse_error',
      severity: 'error',
      message: `Failed to parse ${language} code: ${error.message}`,
      file: filePath,
      line: 1
    });
  }
  
  return issues;
}

/**
 * Analyze JavaScript/JSX code with AST
 */
async function analyzeJavaScriptAST(content, filePath) {
  const issues = [];
  
  if (!babelParser || !babelTraverse) {
    return issues;
  }
  
  try {
    const ast = babelParser(content, {
      sourceType: 'module',
      plugins: ['jsx', 'decorators-legacy'],
      errorRecovery: true
    });
    
    const scope = new Map();
    const imports = new Set();
    const exports = new Set();
    
    babelTraverse(ast, {
      // Track variable declarations
      VariableDeclarator(path) {
        const name = path.node.id.name;
        if (name) {
          scope.set(name, {
            declared: true,
            used: false,
            line: path.node.loc?.start?.line
          });
        }
      },
      
      // Track function declarations
      FunctionDeclaration(path) {
        const name = path.node.id?.name;
        if (name) {
          scope.set(name, {
            declared: true,
            used: false,
            line: path.node.loc?.start?.line
          });
        }
      },
      
      // Track imports
      ImportDeclaration(path) {
        path.node.specifiers.forEach(specifier => {
          if (specifier.type === 'ImportSpecifier') {
            imports.add(specifier.imported.name);
          }
        });
      },
      
      // Track exports
      ExportNamedDeclaration(path) {
        if (path.node.declaration) {
          const name = path.node.declaration.id?.name;
          if (name) {
            exports.add(name);
          }
        }
      },
      
      // Check for undefined variables
      Identifier(path) {
        const name = path.node.name;
        
        // Skip if it's a property access
        if (path.parent.type === 'MemberExpression' && path.parent.property === path.node) {
          return;
        }
        
        // Skip if it's a function parameter
        if (path.parent.type === 'FunctionDeclaration' || path.parent.type === 'FunctionExpression') {
          return;
        }
        
        // Check if variable is declared
        if (!scope.has(name) && !imports.has(name) && !exports.has(name)) {
          // Check if it's a global (window, console, etc.)
          const globals = ['window', 'document', 'console', 'Math', 'Date', 'Array', 'Object', 'String', 'Number', 'Boolean', 'Promise', 'fetch', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval'];
          if (!globals.includes(name)) {
            issues.push({
              type: 'undefined_variable',
              severity: 'error',
              message: `Undefined variable: ${name}`,
              file: filePath,
              line: path.node.loc?.start?.line,
              column: path.node.loc?.start?.column
            });
          }
        } else if (scope.has(name)) {
          // Mark as used
          const varInfo = scope.get(name);
          varInfo.used = true;
        }
      },
      
      // Check for unused variables
      'Program:exit'() {
        scope.forEach((info, name) => {
          if (info.declared && !info.used && !exports.has(name)) {
            issues.push({
              type: 'unused_variable',
              severity: 'warning',
              message: `Unused variable: ${name}`,
              file: filePath,
              line: info.line
            });
          }
        });
      },
      
      // Check for potential null reference errors
      MemberExpression(path) {
        if (path.node.object.type === 'Identifier') {
          const objName = path.node.object.name;
          const propName = path.node.property.name;
          
          // Check for common null reference patterns
          if (objName === 'props' && propName) {
            issues.push({
              type: 'potential_null_reference',
              severity: 'warning',
              message: `Potential null reference: ${objName}.${propName} - consider adding null check`,
              file: filePath,
              line: path.node.loc?.start?.line
            });
          }
        }
      },
      
      // Check for missing return statements
      FunctionDeclaration(path) {
        const hasReturn = path.traverse({
          ReturnStatement() {
            return true;
          }
        });
        
        if (!hasReturn && path.node.body.type === 'BlockStatement') {
          issues.push({
            type: 'missing_return',
            severity: 'warning',
            message: `Function '${path.node.id?.name || 'anonymous'}' may be missing return statement`,
            file: filePath,
            line: path.node.loc?.start?.line
          });
        }
      }
    });
    
  } catch (error) {
    issues.push({
      type: 'syntax_error',
      severity: 'error',
      message: `JavaScript syntax error: ${error.message}`,
      file: filePath,
      line: 1
    });
  }
  
  return issues;
}

/**
 * Analyze TypeScript code with AST
 */
async function analyzeTypeScriptAST(content, filePath) {
  const issues = [];
  
  if (!typescriptParser) {
    return issues;
  }
  
  try {
    const result = typescriptParser.transpileModule(content, {
      compilerOptions: {
        target: typescriptParser.ScriptTarget.ES2020,
        module: typescriptParser.ModuleKind.ESNext,
        jsx: typescriptParser.JsxEmit.React,
        strict: true,
        noImplicitAny: true,
        noImplicitReturns: true,
        noUnusedLocals: true,
        noUnusedParameters: true
      }
    });
    
    // Check for TypeScript compilation errors
    if (result.diagnostics && result.diagnostics.length > 0) {
      result.diagnostics.forEach(diagnostic => {
        issues.push({
          type: 'typescript_error',
          severity: 'error',
          message: diagnostic.messageText,
          file: filePath,
          line: diagnostic.start ? Math.floor(diagnostic.start / 100) : 1
        });
      });
    }
    
    // Also run JavaScript analysis for additional checks
    issues.push(...await analyzeJavaScriptAST(content, filePath));
    
  } catch (error) {
    issues.push({
      type: 'typescript_parse_error',
      severity: 'error',
      message: `TypeScript parse error: ${error.message}`,
      file: filePath,
      line: 1
    });
  }
  
  return issues;
}

/**
 * Analyze Python code with AST
 */
async function analyzePythonAST(content, filePath) {
  const issues = [];
  
  if (!pythonAst) {
    return issues;
  }
  
  try {
    const tree = pythonAst.parse(content);
    
    // Simple Python AST analysis
    // This would need to be expanded with more sophisticated checks
    
    // Check for undefined variables (basic check)
    const definedVars = new Set();
    const usedVars = new Set();
    
    // This is a simplified example - real implementation would be more complex
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      // Check for variable assignments
      const assignmentMatch = line.match(/^\s*(\w+)\s*=/);
      if (assignmentMatch) {
        definedVars.add(assignmentMatch[1]);
      }
      
      // Check for variable usage
      const varMatch = line.match(/\b(\w+)\b/g);
      if (varMatch) {
        varMatch.forEach(varName => {
          if (!['def', 'class', 'import', 'from', 'if', 'else', 'elif', 'for', 'while', 'try', 'except', 'finally', 'with', 'as', 'in', 'is', 'not', 'and', 'or', 'True', 'False', 'None', 'self'].includes(varName)) {
            usedVars.add(varName);
          }
        });
      }
    });
    
    // Check for undefined variables
    usedVars.forEach(varName => {
      if (!definedVars.has(varName)) {
        issues.push({
          type: 'undefined_variable',
          severity: 'error',
          message: `Undefined variable: ${varName}`,
          file: filePath,
          line: 1 // Would need more sophisticated line detection
        });
      }
    });
    
  } catch (error) {
    issues.push({
      type: 'python_syntax_error',
      severity: 'error',
      message: `Python syntax error: ${error.message}`,
      file: filePath,
      line: 1
    });
  }
  
  return issues;
}

/**
 * Fallback regex-based analysis for unsupported languages
 */
function analyzeWithRegex(content, language) {
  const issues = [];
  
  // Common patterns that indicate potential bugs
  const patterns = [
    {
      regex: /\bundefined\b/g,
      type: 'undefined_usage',
      severity: 'warning',
      message: 'Usage of undefined - consider using null or proper initialization'
    },
    {
      regex: /\bnull\b/g,
      type: 'null_usage',
      severity: 'info',
      message: 'Usage of null - consider if this is necessary'
    },
    {
      regex: /==\s*null|\s*null\s*==/g,
      type: 'loose_equality',
      severity: 'warning',
      message: 'Loose equality with null - consider using strict equality (===)'
    },
    {
      regex: /console\.(log|warn|error|debug)/g,
      type: 'console_usage',
      severity: 'info',
      message: 'Console statement found - consider removing for production'
    }
  ];
  
  patterns.forEach(pattern => {
    const matches = content.match(pattern.regex);
    if (matches) {
      issues.push({
        type: pattern.type,
        severity: pattern.severity,
        message: pattern.message,
        file: 'unknown',
        line: 1
      });
    }
  });
  
  return issues;
}

/**
 * Analyze Go code with AST
 */
async function analyzeGoAST(content, filePath) {
  const issues = [];
  
  if (!treeSitter || !treeSitterGo) {
    return issues;
  }
  
  try {
    const parser = new treeSitter.Parser();
    parser.setLanguage(treeSitterGo);
    
    const tree = parser.parse(content);
    const rootNode = tree.rootNode;
    
    // Track variables and functions
    const declaredVars = new Map();
    const declaredFuncs = new Map();
    const usedVars = new Set();
    const imports = new Set();
    
    // Traverse the AST
    const traverse = (node) => {
      // Track imports
      if (node.type === 'import_declaration') {
        const importPath = node.children.find(child => child.type === 'interpreted_string_literal');
        if (importPath) {
          imports.add(importPath.text.replace(/"/g, ''));
        }
      }
      
      // Track variable declarations
      if (node.type === 'var_declaration' || node.type === 'short_var_declaration') {
        node.children.forEach(child => {
          if (child.type === 'identifier') {
            declaredVars.set(child.text, {
              name: child.text,
              line: child.startPosition.row + 1,
              used: false
            });
          }
        });
      }
      
      // Track function declarations
      if (node.type === 'function_declaration') {
        const funcName = node.children.find(child => child.type === 'identifier');
        if (funcName) {
          declaredFuncs.set(funcName.text, {
            name: funcName.text,
            line: funcName.startPosition.row + 1,
            used: false
          });
        }
      }
      
      // Track variable usage
      if (node.type === 'identifier') {
        const varName = node.text;
        
        // Skip if it's a function call or method call
        const parent = node.parent;
        if (parent && (parent.type === 'call_expression' || parent.type === 'method_call')) {
          return;
        }
        
        // Skip if it's a type declaration
        if (parent && parent.type === 'type_declaration') {
          return;
        }
        
        // Skip built-in functions and types
        const builtins = [
          'append', 'cap', 'close', 'complex', 'copy', 'delete', 'imag', 'len',
          'make', 'new', 'panic', 'print', 'println', 'real', 'recover',
          'bool', 'byte', 'complex128', 'complex64', 'error', 'float32', 'float64',
          'int', 'int8', 'int16', 'int32', 'int64', 'rune', 'string', 'uint',
          'uint8', 'uint16', 'uint32', 'uint64', 'uintptr'
        ];
        
        if (builtins.includes(varName)) {
          return;
        }
        
        usedVars.add(varName);
        
        // Check if variable is declared
        if (!declaredVars.has(varName) && !declaredFuncs.has(varName) && !imports.has(varName)) {
          issues.push({
            type: 'undefined_variable',
            severity: 'error',
            message: `Undefined variable: ${varName}`,
            file: filePath,
            line: node.startPosition.row + 1,
            column: node.startPosition.column + 1
          });
        } else if (declaredVars.has(varName)) {
          // Mark as used
          const varInfo = declaredVars.get(varName);
          varInfo.used = true;
        }
      }
      
      // Recursively traverse children
      node.children.forEach(traverse);
    };
    
    traverse(rootNode);
    
    // Check for unused variables
    declaredVars.forEach((varInfo, varName) => {
      if (!varInfo.used) {
        issues.push({
          type: 'unused_variable',
          severity: 'warning',
          message: `Unused variable: ${varName}`,
          file: filePath,
          line: varInfo.line
        });
      }
    });
    
    // Check for unused functions (excluding main)
    declaredFuncs.forEach((funcInfo, funcName) => {
      if (!funcInfo.used && funcName !== 'main') {
        issues.push({
          type: 'unused_function',
          severity: 'warning',
          message: `Unused function: ${funcName}`,
          file: filePath,
          line: funcInfo.line
        });
      }
    });
    
    // Check for common Go-specific issues
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      // Check for potential nil pointer dereference
      if (line.includes('.') && (line.includes('nil') || line.includes('null'))) {
        issues.push({
          type: 'potential_nil_dereference',
          severity: 'warning',
          message: 'Potential nil pointer dereference - consider adding nil check',
          file: filePath,
          line: index + 1
        });
      }
      
      // Check for unused imports (basic check)
      if (line.trim().startsWith('import') && !line.includes('_')) {
        const importMatch = line.match(/import\s+"([^"]+)"/);
        if (importMatch) {
          const importPath = importMatch[1];
          // This is a simplified check - would need more sophisticated analysis
          if (!content.includes(importPath.split('/').pop())) {
            issues.push({
              type: 'unused_import',
              severity: 'warning',
              message: `Potentially unused import: ${importPath}`,
              file: filePath,
              line: index + 1
            });
          }
        }
      }
      
      // Check for error handling
      if (line.includes('err') && line.includes('=') && !line.includes('if err != nil')) {
        issues.push({
          type: 'missing_error_handling',
          severity: 'warning',
          message: 'Error variable assigned but not checked - consider adding error handling',
          file: filePath,
          line: index + 1
        });
      }
    });
    
  } catch (error) {
    issues.push({
      type: 'go_syntax_error',
      severity: 'error',
      message: `Go syntax error: ${error.message}`,
      file: filePath,
      line: 1
    });
  }
  
  return issues;
}

module.exports = {
  analyzeWithAST
};
