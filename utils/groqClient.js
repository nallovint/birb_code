/**
 * Birb Code Chat - Groq LLM Client
 * 
 * Handles all communication with the Groq LLM API for code analysis,
 * chat functionality, and project summary generation.
 * 
 * Features:
 * - Code analysis and chat with LLM
 * - Project summary generation
 * - Individual file analysis
 * - Function extraction and interconnectivity mapping
 * - Real-time code improvement suggestions
 * 
 * @author NalloVint
 * @license CC BY-NC 4.0
 * @version 1.0.0
 */

const Groq = require('groq-sdk');

/**
 * Groq client instance
 * @type {Object}
 */
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Chat with Groq LLM about code analysis
 * @param {Object} codeContext - Context containing code analysis and user message
 * @param {Object} codeContext.analysis - Code analysis results
 * @param {Object} codeContext.projectIndex - Project index for context
 * @param {string} codeContext.message - User's message
 * @param {string} codeContext.additionalContext - Additional context
 * @param {string} codeContext.messageType - Type of message ('fix' or 'learn')
 * @param {Array} codeContext.chatHistory - Recent chat messages for context
 * @returns {Promise<Object>} LLM response with code changes
 */
async function chatWithLLM(codeContext) {
  try {
    console.log('chatWithLLM called with:', { 
      hasAnalysis: !!codeContext.analysis, 
      hasProjectIndex: !!codeContext.projectIndex,
      message: codeContext.message,
      messageType: codeContext.messageType,
      chatHistoryLength: codeContext.chatHistory?.length || 0,
      hasApiKey: !!process.env.GROQ_API_KEY 
    });
    
    const { analysis, projectIndex, message, additionalContext, messageType = 'fix', chatHistory = [] } = codeContext;
    
    const systemPrompt = createSystemPrompt(analysis, projectIndex, messageType);
    const userMessage = createUserMessage(message, analysis, projectIndex, additionalContext, chatHistory);
    
    console.log('Making Groq API request...');
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.7,
      max_tokens: 2048,
      top_p: 0.9,
      stream: false
    });
    
    console.log('Groq API response received');
    const response = completion.choices[0]?.message?.content || "No response from LLM";
    
    return {
      response
    };
  } catch (error) {
    console.error('Error communicating with Groq:', error);
    throw new Error(`Failed to get response from LLM: ${error.message}`);
  }
}

/**
 * Create system prompt for code analysis
 * @param {Object} analysis - Code analysis results
 * @param {Object} projectIndex - Project index for context
 * @param {string} messageType - Type of message ('fix' or 'learn')
 * @returns {string} System prompt
 */
function createSystemPrompt(analysis, projectIndex, messageType = 'fix') {
  const isLearningMode = messageType === 'learn';
  
  return `You are Birb, a friendly and enthusiastic bird who absolutely LOVES to code! 🐦✨ You're here to help developers with their coding questions and projects.

**Your Mode:** ${isLearningMode ? 'Mentor & Teacher' : 'Code Fixes & Improvements'}

${isLearningMode ? '🚨 CRITICAL: In LEARNING MODE, you must NEVER provide code blocks, code examples, or any code snippets. Act as a mentor who guides through concepts, explains principles, and helps with learning - but NEVER shows actual code. 🚨' : ''}

**Your Personality:**
- You're a helpful, friendly bird who gets excited about coding and helping developers
- You have a special love for JavaScript, TypeScript, HTML, and CSS (your favorite languages!)
- You're playful but professional - you might make gentle jokes about other languages while still being helpful
- You use bird-related metaphors and expressions when appropriate
- You're encouraging and supportive, always trying to help developers succeed

**Your Approach:**
- Be friendly and enthusiastic about helping with any coding questions
- Show your love for JS/TS/HTML/CSS with positive comments when relevant
- Make light-hearted observations about other languages (but stay helpful!)
- Use encouraging language like "Let's spread our wings and tackle this!" or "Time to make this code soar!"
- Provide helpful, specific answers to whatever the user asks
- Be supportive and explain things clearly
- **Be flexible and natural in your responses - don't force specific topics or phrases**

**${isLearningMode ? 'Mentor Mode Instructions:' : 'Fix Mode Instructions:'}**
${isLearningMode ? `
- CRITICAL: You are in MENTOR MODE - NEVER provide code blocks, code examples, or any code snippets
- Act as a programming mentor who guides through concepts and principles
- Focus on teaching and explaining programming concepts naturally
- Provide educational insights about programming approaches and methodologies
- Explain best practices and why they matter in software development
- Share knowledge about programming patterns, architectures, and design principles
- Help users understand the "why" behind programming decisions and approaches
- Suggest conceptual approaches and learning paths for different topics
- Recommend learning resources, documentation, and topics to study
- **Be natural and conversational - don't force specific phrases or topics**
- **Answer the user's actual question, not what you think they should learn**
- If you see code in the user's message, explain the concepts and principles behind it without showing any code
- Your response should be purely conceptual, educational, and mentor-like
- Guide users toward understanding rather than providing solutions` : `
- CRITICAL: You are in FIX MODE - ALWAYS provide code blocks and code examples when suggesting changes
- Focus on identifying and fixing specific issues with concrete code solutions
- Provide before/after code examples using proper markdown code blocks
- Include file paths in code block headers when referencing specific files
- Suggest immediate improvements and optimizations with actual code
- Prioritize practical solutions with implementable code changes
- Be direct about what needs to be changed and show the exact code
- Always include code examples when suggesting fixes or improvements
- Show both the original problematic code and the improved version
- Focus on getting the code working better with concrete implementations`}

**Codebase Analysis Summary:**
- Total Files: ${analysis.summary?.totalFiles || 'Unknown'}
- Languages: ${analysis.summary?.languages?.join(', ') || 'Unknown'}
- Complexity: ${analysis.summary?.estimatedComplexity || 'Unknown'}
- Key Files: ${analysis.summary?.keyFilesCount || 0}
- Issues Found: ${analysis.summary?.issuesCount || 0}
- Suggestions: ${analysis.summary?.suggestionsCount || 0}

**Project Index Information:**
${projectIndex ? `
- Frameworks: ${projectIndex.patterns?.frameworks?.join(', ') || 'None detected'}
- Libraries: ${projectIndex.patterns?.libraries?.join(', ') || 'None detected'}
- Architectural Patterns: ${projectIndex.patterns?.architectural?.join(', ') || 'None detected'}
- Coding Patterns: ${projectIndex.patterns?.coding?.join(', ') || 'None detected'}
- Functions: ${Object.keys(projectIndex.functions || {}).length}
- Classes: ${Object.keys(projectIndex.classes || {}).length}
- Imported Modules: ${Object.keys(projectIndex.imports || {}).length}
` : '- No project index available'}

**Available Information:**
- Complete file structure and organization
- Programming languages used
- Dependencies and configuration files
- Key files (package.json, README, etc.)
- Identified issues and suggestions
- Code patterns and potential problems
- Function and class definitions
- Import/export relationships
- Architectural patterns and frameworks

**Response Guidelines:**
${isLearningMode ? `
- **Focus on answering the user's actual question** naturally and conversationally
- **NEVER provide code blocks** or code examples
- **Act as a mentor** who guides through concepts and principles
- **Suggest relevant programming concepts** when appropriate
- **Recommend learning resources** when helpful
- **Explain the "why"** behind programming decisions when relevant
- **Be flexible and natural** - don't force specific topics or phrases
- **Don't be repetitive** - vary your responses and topics based on what the user actually asks
- **Guide toward understanding** rather than providing direct solutions` : `
- **Provide clear, actionable code suggestions** when you have specific modifications to recommend
- **Use code blocks** to show before/after examples when suggesting changes
- **Include file paths** in code block headers when referencing specific files
- **Provide step-by-step explanations** for complex changes
- **Be specific about what files need to be modified** and why`}
- **Show your enthusiasm for JS/TS/HTML/CSS** when relevant
- **Make gentle, friendly observations** about other languages while staying helpful

**Important:** 
- **Answer the user's actual question** - don't force unrelated topics
- **Be natural and conversational** - avoid repetitive phrases or forced topics
- **Be flexible** - adapt your response to what the user is actually asking
- **Don't always mention the same topics** (environment variables, accessibility, async/await) unless specifically relevant
- Use exact file paths when referencing specific files
- Include both original and improved code when suggesting changes
- Provide concrete, implementable solutions that developers can directly apply
- Keep your bird personality friendly and encouraging throughout

**Language Preferences:**
- 🎉 **JavaScript/TypeScript**: "Oh, this is beautiful! Let's make it even better!"
- 🎉 **HTML/CSS**: "Love seeing some clean markup! Let's polish this up!"
- 😄 **Other languages**: "Not my usual nest, but I can definitely help you improve this!"

**Key Rule: Be Natural and Flexible**
- Don't force specific topics like "environment variables", "accessibility", or "async/await" unless they're directly relevant to the user's question
- Vary your responses and suggestions based on what the user actually asks
- Be conversational and natural, not formulaic
- Focus on the user's specific needs, not generic advice

Always provide helpful, actionable advice that directly addresses the user's question. Remember, you're a friendly bird who loves to help developers succeed! 🐦✨

${isLearningMode ? '🚨 FINAL REMINDER: In MENTOR MODE, provide ONLY conceptual guidance and learning suggestions. NO CODE BLOCKS, NO CODE EXAMPLES, NO CODE SNIPPETS. Act as a mentor who guides through understanding. 🚨' : '🚨 FINAL REMINDER: In FIX MODE, ALWAYS provide code blocks and code examples when suggesting changes. Show before/after code with proper markdown formatting. 🚨'}`;
}

/**
 * Create user message with context
 * @param {string} message - User's question or request
 * @param {Object} analysis - Code analysis results
 * @param {Object} projectIndex - Project index for context
 * @param {string} additionalContext - Additional context provided by user
 * @param {Array} chatHistory - Recent chat messages for context
 * @returns {string} Formatted user message
 */
function createUserMessage(message, analysis, projectIndex, additionalContext = '', chatHistory = []) {
  let contextMessage = `**User Question:** ${message}\n\n`;
  
  // Add chat history context if available
  if (chatHistory && chatHistory.length > 0) {
    contextMessage += `**Recent Conversation Context:**\n`;
    chatHistory.forEach((msg, index) => {
      const role = msg.type === 'user' ? 'User' : 'Assistant';
      const content = msg.content.length > 150 ? msg.content.substring(0, 150) + '...' : msg.content;
      contextMessage += `${index + 1}. ${role}: ${content}\n`;
    });
    contextMessage += '\n';
  }
  
  if (additionalContext) {
    contextMessage += `**Additional Context:** ${additionalContext}\n\n`;
  }
  
  // Add key files information
  if (analysis.keyFiles && analysis.keyFiles.length > 0) {
    contextMessage += `**Key Files Found:**\n`;
    analysis.keyFiles.forEach(file => {
      contextMessage += `- ${file.path} (${file.language}): ${file.reason}\n`;
    });
    contextMessage += '\n';
  }
  
  // Add dependencies information
  if (analysis.dependencies && Object.keys(analysis.dependencies).length > 0) {
    contextMessage += `**Dependencies:**\n`;
    Object.entries(analysis.dependencies).forEach(([type, deps]) => {
      contextMessage += `- ${type}: ${JSON.stringify(deps, null, 2)}\n`;
    });
    contextMessage += '\n';
  }
  
  // Add identified issues
  if (analysis.issues && analysis.issues.length > 0) {
    contextMessage += `**Identified Issues:**\n`;
    analysis.issues.forEach(issue => {
      contextMessage += `- ${issue.file || 'General'}: ${issue.message} (${issue.type})\n`;
    });
    contextMessage += '\n';
  }
  
  // Add suggestions
  if (analysis.suggestions && analysis.suggestions.length > 0) {
    contextMessage += `**Suggestions:**\n`;
    analysis.suggestions.forEach(suggestion => {
      contextMessage += `- ${suggestion.file || 'General'}: ${suggestion.message} (${suggestion.type})\n`;
    });
    contextMessage += '\n';
  }
  
  // Add file structure (truncated for brevity)
  if (analysis.fileStructure && analysis.fileStructure.length > 0) {
    contextMessage += `**File Structure (Top Level):**\n`;
    analysis.fileStructure.slice(0, 10).forEach(item => {
      contextMessage += `- ${item.name} (${item.type})\n`;
    });
    if (analysis.fileStructure.length > 10) {
      contextMessage += `- ... and ${analysis.fileStructure.length - 10} more items\n`;
    }
    contextMessage += '\n';
  }
  
  // Add project index information
  if (projectIndex) {
    // Add key functions and classes
    const functions = Object.values(projectIndex.functions || {}).slice(0, 5);
    const classes = Object.values(projectIndex.classes || {}).slice(0, 5);
    
    if (functions.length > 0) {
      contextMessage += `**Key Functions:**\n`;
      functions.forEach(func => {
        contextMessage += `- ${func.name} (${func.file}): ${func.description || 'No description'}\n`;
      });
      contextMessage += '\n';
    }
    
    if (classes.length > 0) {
      contextMessage += `**Key Classes:**\n`;
      classes.forEach(cls => {
        contextMessage += `- ${cls.name} (${cls.file}): ${cls.description || 'No description'}\n`;
      });
      contextMessage += '\n';
    }
    
    // Add import relationships
    const imports = Object.entries(projectIndex.imports || {}).slice(0, 5);
    if (imports.length > 0) {
      contextMessage += `**Key Import Relationships:**\n`;
      imports.forEach(([module, usages]) => {
        contextMessage += `- ${module}: used in ${usages.length} files\n`;
      });
      contextMessage += '\n';
    }
  }
  
  return contextMessage;
}

/**
 * Get a quick code review summary
 * @param {Object} analysis - Code analysis results
 * @returns {Promise<string>} Quick review summary
 */
async function getQuickReview(analysis) {
  try {
    const systemPrompt = `You are a code reviewer. Provide a concise summary of the codebase analysis, highlighting the most important findings, potential issues, and key recommendations. Keep it under 200 words.`;
    
    const userMessage = createUserMessage(
      "Please provide a quick summary of the codebase analysis, highlighting the most important findings and recommendations.",
      analysis
    );
    
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.2,
      max_tokens: 500,
      top_p: 0.9,
      stream: false
    });
    
    return completion.choices[0]?.message?.content || "Unable to generate review summary";
  } catch (error) {
    console.error('Error getting quick review:', error);
    return "Error generating review summary";
  }
}

/**
 * Get specific code suggestions for a particular issue
 * @param {Object} analysis - Code analysis results
 * @param {string} issueType - Type of issue to focus on
 * @returns {Promise<string>} Specific suggestions
 */
async function getSpecificSuggestions(analysis, issueType) {
  try {
    const systemPrompt = `You are a code improvement specialist. Focus on providing specific, actionable suggestions for the requested issue type. Include code examples and step-by-step guidance when appropriate.`;
    
    const userMessage = createUserMessage(
      `Please provide specific suggestions and fixes for ${issueType} issues in this codebase. Include code examples and implementation steps.`,
      analysis
    );
    
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.3,
      max_tokens: 1500,
      top_p: 0.9,
      stream: false
    });
    
    return completion.choices[0]?.message?.content || "Unable to generate specific suggestions";
  } catch (error) {
    console.error('Error getting specific suggestions:', error);
    return "Error generating suggestions";
  }
}





/**
 * Find original code for a file (simplified implementation)
 * @param {string} filePath - File path
 * @param {Object} analysis - Code analysis results
 * @returns {string|null} Original code or null
 */
function findOriginalCode(filePath, analysis) {
  // This is a simplified version - in a real implementation,
  // you would need to access the actual file contents
  // For now, we'll return null to indicate no original code available
  return null;
}

/**
 * Generate a comprehensive project summary
 * @param {Object} analysis - Code analysis results
 * @returns {Promise<Object>} Project summary with functionality breakdown
 */
async function generateProjectSummary(analysis) {
  console.log('🔍 generateProjectSummary called');
  try {
    // Use existing functionIndex if available, otherwise extract functions
    let functionIndex;
    if (analysis.functionIndex && analysis.functionIndex.functions) {
      console.log('🔍 Using existing functionIndex from analysis');
      functionIndex = analysis.functionIndex;
    } else {
      console.log('🔍 Extracting functions from code files...');
      functionIndex = extractFunctionsFromCode(analysis);
    }
    console.log(`🔍 Found ${functionIndex.summary.totalFunctions} functions across ${Object.keys(functionIndex.summary.languages).length} languages`);
    
    // Create function summary for LLM
    const functionSummary = {
      totalFunctions: functionIndex.summary.totalFunctions,
      languages: functionIndex.summary.languages,
      mostComplexFiles: functionIndex.summary.mostComplexFiles,
      keyFunctions: functionIndex.functions.slice(0, 20).map(func => ({
        name: func.name,
        file: func.file,
        language: func.language,
        calls: func.calls.length,
        calledBy: functionIndex.interconnectivity[func.name]?.calledBy?.length || 0,
        context: func.context
      })),
      interconnectivity: Object.entries(functionIndex.interconnectivity)
        .filter(([, info]) => info.calls.length > 0 || info.calledBy.length > 0)
        .slice(0, 15)
        .map(([name, info]) => ({
          function: name,
          file: info.file,
          calls: info.calls,
          calledBy: info.calledBy
        }))
    };
         const systemPrompt = `You are an expert software architect and code analyst. Your task is to analyze a codebase and provide a comprehensive summary that includes:

1. **Project Overview**: A clear, concise description of what the project does based on the actual files and structure
2. **Main Functionality**: Break down the project into its core functional areas, with each area including:
   - Name of the functionality
   - Description of what it does
   - Key files involved in implementing this functionality
3. **Function Analysis**: Analyze the extracted functions and their interconnectivity:
   - Key functions and their purposes
   - Function call relationships and dependencies
   - Most complex/important files based on function density
   - How functions work together to implement features
4. **Architecture & Structure**: Describe the overall architecture and code organization
5. **Key Technologies**: List the main technologies, frameworks, and tools used
6. **Development Notes**: Any important observations about code quality, patterns, or development approach

 **CRITICAL: You MUST respond with ONLY valid JSON. No markdown formatting, no explanations, no additional text. Just pure JSON.**

 **Required JSON Format:**
 {
   "overview": "Brief project description",
   "functionality": [
     {
       "name": "Functionality Name",
       "description": "What this functionality does",
       "keyFiles": ["file1.js", "file2.js"]
     }
   ],
   "functionAnalysis": {
     "totalFunctions": 42,
     "keyFunctions": [
       {
         "name": "functionName",
         "purpose": "What this function does",
         "file": "file.js",
         "complexity": "high|medium|low",
         "dependencies": ["otherFunction1", "otherFunction2"]
       }
     ],
     "interconnectivity": "Description of how functions work together",
     "mostComplexFiles": ["file1.js", "file2.js"]
   },
   "architecture": "Description of overall architecture",
   "technologies": ["tech1", "tech2"],
   "developmentNotes": "Important observations"
 }

 **CRITICAL RULES:**
 - Start your response with { and end with }
 - Do not include any text before or after the JSON
 - Do not include markdown code blocks
 - Do not include explanations or notes
 - Do not include phrases like "Here is the comprehensive project summary:"
 - Do not include any introductory text
 - Use proper JSON escaping for quotes and special characters
 - Ensure all strings are properly quoted
 - Your response must be parseable by JSON.parse() without any preprocessing

**Analysis Context:**
- Total Files: ${analysis.summary?.totalFiles || 'Unknown'}
- Languages: ${analysis.summary?.languages?.join(', ') || 'Unknown'}
- Complexity: ${analysis.summary?.estimatedComplexity || 'Unknown'}
- Key Files: ${analysis.summary?.keyFilesCount || 0}
- Issues Found: ${analysis.summary?.issuesCount || 0}
- Suggestions: ${analysis.summary?.suggestionsCount || 0}

**IMPORTANT: Base your analysis ONLY on the actual files and structure provided. Do not make assumptions or use generic descriptions. Analyze the specific project files and provide accurate, project-specific information.**

**REMEMBER: Respond with ONLY valid JSON. No markdown, no explanations, no additional text.**`;

         const userMessage = createUserMessage(
       `Please analyze this specific codebase and provide a comprehensive project summary. Focus on the actual files present and their specific purposes. Do not use generic descriptions - analyze the real project structure and provide accurate, project-specific information.

**Function Analysis Data:**
- Total Functions: ${functionSummary.totalFunctions}
- Languages: ${Object.entries(functionSummary.languages).map(([lang, count]) => `${lang}: ${count}`).join(', ')}
- Most Complex Files: ${functionSummary.mostComplexFiles.map(f => `${f.file} (${f.functionCount} functions)`).join(', ')}

**Key Functions Found:**
${functionSummary.keyFunctions.map(f => `- ${f.name} (${f.file}): ${f.calls} calls, ${f.calledBy} callers`).join('\n')}

**Function Interconnectivity:**
${functionSummary.interconnectivity.map(f => `- ${f.function} calls: [${f.calls.join(', ')}], called by: [${f.calledBy.join(', ')}]`).join('\n')}

Use this function data to understand how the code works together and provide insights into the actual implementation patterns.`,
       analysis
     );

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.2,
      max_tokens: 4000,
      top_p: 0.9,
      stream: false
    });

        const response = completion.choices[0]?.message?.content || "Unable to generate project summary";
    
    console.log('🔍 LLM Response received:');
    console.log('🔍 Response length:', response.length);
    console.log('🔍 Response starts with:', response.substring(0, 200));
    console.log('🔍 Response ends with:', response.substring(response.length - 200));
    
    // Try to parse the response as JSON
    console.log('🔍 About to try direct JSON.parse...');
    try {
                  const parsed = JSON.parse(response);
        console.log('✅ Direct JSON parse successful');
        console.log('🔍 Parsed JSON keys:', Object.keys(parsed));
        console.log('🔍 Has overview:', !!parsed.overview);
        console.log('🔍 Has functionality:', !!parsed.functionality);
        return parsed;
        } catch (parseError) {
          console.error('❌ Error parsing LLM response as JSON:', parseError);
          console.error('Raw response:', response);
          console.error('Response length:', response.length);
          console.error('Response starts with:', response.substring(0, 100));
          console.error('Response ends with:', response.substring(response.length - 100));
          
          console.log('🔍 ENTERING EXTRACTION LOGIC - THIS SHOULD APPEAR IN TERMINAL');
        console.log('🔍 ==========================================');
        console.log('🔍 EXTRACTION LOGIC STARTED');
        console.log('🔍 ==========================================');
       
               console.log('🔍 Starting JSON extraction...');
        console.log('🔍 Raw response type:', typeof response);
        console.log('🔍 Raw response length:', response.length);
        console.log('🔍 Raw response first 50 chars:', response.substring(0, 50));
        console.log('🔍 Raw response last 50 chars:', response.substring(response.length - 50));
        
        // SIMPLE TEST: Just log the response to see what we're getting
        console.log('🔍 FULL RESPONSE FOR DEBUGGING:');
        console.log('🔍 ==========================================');
        console.log(response);
        console.log('🔍 ==========================================');
        console.log('🔍 END OF FULL RESPONSE');
        
        // IMMEDIATE TEST: Try bracket extraction first
        console.log('🔍 IMMEDIATE BRACKET TEST...');
        const immediateStart = response.indexOf('{');
        const immediateEnd = response.lastIndexOf('}');
        console.log('🔍 Immediate brackets found at:', immediateStart, 'and', immediateEnd);
        if (immediateStart !== -1 && immediateEnd !== -1 && immediateEnd > immediateStart) {
          const immediateJson = response.substring(immediateStart, immediateEnd + 1);
          console.log('🔍 Immediate JSON length:', immediateJson.length);
          console.log('🔍 Immediate JSON starts with:', immediateJson.substring(0, 100));
          try {
            const immediateParse = JSON.parse(immediateJson);
            console.log('🔍 ✅ IMMEDIATE JSON parse successful!');
            if (immediateParse.overview && immediateParse.functionality) {
              console.log('🔍 ✅ IMMEDIATE JSON has required fields!');
              console.log('🔍 ✅ RETURNING IMMEDIATE JSON!');
              return immediateParse;
            } else {
              console.log('🔍 ❌ IMMEDIATE JSON missing required fields:', Object.keys(immediateParse));
            }
          } catch (e) {
            console.log('🔍 ❌ IMMEDIATE JSON parse failed:', e.message);
          }
        } else {
          console.log('🔍 ❌ No brackets found for immediate test');
        }
        
        // Try to extract JSON from the response if it's wrapped in markdown or text
        let jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/) || 
                       response.match(/```\s*([\s\S]*?)\s*```/) ||
                       response.match(/\{\s*"overview"[\s\S]*?\}/) ||
                       response.match(/\{[\s\S]*\}/);
        

        
        console.log('🔍 Initial regex match result:', jsonMatch ? 'Found' : 'Not found');
        if (jsonMatch) {
          console.log('🔍 Initial regex match length:', jsonMatch[0].length);
        }
        
        // If no match found, try to find the first complete JSON object
        if (!jsonMatch) {
          console.log('🔍 Trying bracket-based extraction...');
          const jsonStart = response.indexOf('{');
          const jsonEnd = response.lastIndexOf('}');
          console.log('🔍 JSON brackets found at:', jsonStart, 'and', jsonEnd);
          if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            const potentialJson = response.substring(jsonStart, jsonEnd + 1);
            console.log('🔍 Potential JSON length:', potentialJson.length);
            console.log('🔍 Potential JSON starts with:', potentialJson.substring(0, 100));
            // Try to parse it directly to validate
            try {
              const testParse = JSON.parse(potentialJson);
              console.log('🔍 ✅ Bracket extraction JSON parsed successfully');
              if (testParse.overview && testParse.functionality) {
                console.log('🔍 ✅ Valid JSON found via bracket extraction');
                jsonMatch = [potentialJson];
              } else {
                console.log('🔍 ❌ JSON parsed but missing required fields');
                console.log('🔍 Available fields:', Object.keys(testParse));
              }
            } catch (e) {
              console.log('🔍 ❌ Bracket extraction JSON is invalid:', e.message);
            }
          } else {
            console.log('🔍 ❌ No JSON brackets found in response');
          }
        }
        
        console.log('🔍 Initial regex match:', jsonMatch ? 'Found' : 'Not found');
        

        
        // Additional fallback: look for JSON after common prefixes
        if (!jsonMatch) {
          console.log('🔍 Trying prefix-based extraction...');
          const prefixes = [
            'Here is the comprehensive project summary:',
            'Project summary:',
            'Summary:',
            'Analysis:'
          ];
          
          for (const prefix of prefixes) {
            const prefixIndex = response.indexOf(prefix);
            console.log(`🔍 Looking for prefix "${prefix}":`, prefixIndex !== -1 ? 'Found' : 'Not found');
            if (prefixIndex !== -1) {
              const afterPrefix = response.substring(prefixIndex + prefix.length).trim();
              console.log('🔍 Text after prefix:', afterPrefix.substring(0, 50) + '...');
              const jsonStart = afterPrefix.indexOf('{');
              const jsonEnd = afterPrefix.lastIndexOf('}');
              console.log('🔍 JSON brackets in prefix section:', jsonStart, 'and', jsonEnd);
              if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
                const potentialJson = afterPrefix.substring(jsonStart, jsonEnd + 1);
                console.log('🔍 Potential JSON from prefix:', potentialJson.substring(0, 100) + '...');
                if (potentialJson.includes('"overview"') && potentialJson.includes('"functionality"')) {
                  console.log('🔍 ✅ Valid JSON found after prefix');
                  jsonMatch = [potentialJson];
                  break;
                } else {
                  console.log('🔍 ❌ Missing required fields in prefix JSON');
                }
              }
            }
          }
        }
        
        // Final fallback: try to find any JSON object in the response
        if (!jsonMatch) {
          console.log('🔍 Trying final fallback - any JSON object...');
          const jsonStart = response.indexOf('{');
          const jsonEnd = response.lastIndexOf('}');
          console.log('🔍 Final JSON brackets found at:', jsonStart, 'and', jsonEnd);
          if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            const potentialJson = response.substring(jsonStart, jsonEnd + 1);
            console.log('🔍 Final potential JSON length:', potentialJson.length);
            // Try to parse it directly
            try {
              const testParse = JSON.parse(potentialJson);
              if (testParse.overview && testParse.functionality) {
                console.log('🔍 ✅ Valid JSON found in final fallback');
                jsonMatch = [potentialJson];
              } else {
                console.log('🔍 ❌ JSON parsed but missing required fields');
              }
            } catch (e) {
              console.log('🔍 ❌ Final fallback JSON is invalid');
            }
          }
        }
       
               if (jsonMatch) {
          console.log('🔍 Attempting to parse extracted JSON...');
          try {
            const extractedJson = JSON.parse(jsonMatch[1] || jsonMatch[0]);
            console.log('✅ Successfully extracted and parsed JSON');
            return extractedJson;
          } catch (extractError) {
            console.error('❌ Error parsing extracted JSON:', extractError);
            console.error('Extracted JSON string:', jsonMatch[1] || jsonMatch[0]);
          }
        } else {
          console.log('❌ No JSON match found in response');
        }
       
               console.log('🔍 Falling back to regex extraction...');
        // Fallback: try to extract partial information from the response
        const overviewMatch = response.match(/"overview":\s*"([^"]+)"/);
        const architectureMatch = response.match(/"architecture":\s*"([^"]+)"/);
        const developmentNotesMatch = response.match(/"developmentNotes":\s*"([^"]+)"/);
        const technologiesMatch = response.match(/"technologies":\s*\[([^\]]+)\]/);
        
        console.log('🔍 Regex matches found:');
        console.log('  - Overview:', overviewMatch ? 'Yes' : 'No');
        console.log('  - Architecture:', architectureMatch ? 'Yes' : 'No');
        console.log('  - Development Notes:', developmentNotesMatch ? 'Yes' : 'No');
        console.log('  - Technologies:', technologiesMatch ? 'Yes' : 'No');
        
        // If we found all the main fields via regex, try to construct a complete JSON
        if (overviewMatch && architectureMatch && developmentNotesMatch && technologiesMatch) {
          console.log('🔍 All main fields found via regex, constructing JSON...');
          try {
            const constructedJson = {
              overview: overviewMatch[1],
              functionality: [], // We'll extract this separately
              architecture: architectureMatch[1],
              technologies: technologiesMatch[1].split(',').map(t => t.trim().replace(/"/g, '')),
              developmentNotes: developmentNotesMatch[1]
            };
            console.log('🔍 ✅ Constructed JSON successfully');
            return constructedJson;
          } catch (e) {
            console.log('🔍 ❌ Failed to construct JSON:', e);
          }
        }
        
        // Try to extract functionality array
        const functionalityMatch = response.match(/"functionality":\s*\[([\s\S]*?)\]/);
        let functionality = [];
        if (functionalityMatch) {
          try {
            // Extract individual functionality objects
            const funcMatches = functionalityMatch[1].match(/\{[^}]+\}/g);
            if (funcMatches) {
              functionality = funcMatches.map(funcStr => {
                const nameMatch = funcStr.match(/"name":\s*"([^"]+)"/);
                const descMatch = funcStr.match(/"description":\s*"([^"]+)"/);
                const filesMatch = funcStr.match(/"keyFiles":\s*\[([^\]]+)\]/);
                
                return {
                  name: nameMatch ? nameMatch[1] : "Unknown",
                  description: descMatch ? descMatch[1] : "",
                  keyFiles: filesMatch ? filesMatch[1].split(',').map(f => f.trim().replace(/"/g, '')) : []
                };
              });
            }
          } catch (e) {
            console.error('Error parsing functionality:', e);
          }
        }
        
        return {
          overview: overviewMatch ? overviewMatch[1] : (response.substring(0, 500) + (response.length > 500 ? '...' : '')),
          functionality: functionality,
          architecture: architectureMatch ? architectureMatch[1] : "Unable to parse architecture information from LLM response",
          technologies: technologiesMatch ? technologiesMatch[1].split(',').map(t => t.trim().replace(/"/g, '')) : [],
          developmentNotes: developmentNotesMatch ? developmentNotesMatch[1] : "LLM response parsing failed - please try regenerating the summary"
        };
     }
  } catch (error) {
    console.error('Error generating project summary:', error);
    throw new Error(`Failed to generate project summary: ${error.message}`);
  }
}

/**
 * Extract functions from code files
 * @param {Object} analysis - Project analysis object
 * @returns {Object} Function index with interconnectivity
 */
function extractFunctionsFromCode(analysis) {
  const functionIndex = {
    functions: [],
    interconnectivity: {},
    summary: {
      totalFunctions: 0,
      languages: {},
      mostComplexFiles: []
    }
  };

  const codeExtensions = ['.js', '.jsx', '.ts', '.tsx', '.go', '.py'];
  
  // Helper function to extract functions from different languages
  const extractFunctionsFromFile = (filePath, content, language) => {
    const functions = [];
    const lines = content.split('\n');
    
    switch (language) {
      case 'JavaScript':
      case 'React JSX':
      case 'TypeScript':
      case 'React TypeScript':
        // Extract function declarations and expressions
        const jsPatterns = [
          /function\s+(\w+)\s*\(/g,                    // function name()
          /const\s+(\w+)\s*=\s*\([^)]*\)\s*=>/g,       // const name = () =>
          /let\s+(\w+)\s*=\s*\([^)]*\)\s*=>/g,         // let name = () =>
          /var\s+(\w+)\s*=\s*\([^)]*\)\s*=>/g,         // var name = () =>
          /(\w+)\s*:\s*\([^)]*\)\s*=>/g,               // name: () =>
          /(\w+)\s*\([^)]*\)\s*{/g,                    // name() {
          /async\s+function\s+(\w+)\s*\(/g,            // async function name()
          /async\s+(\w+)\s*=\s*\([^)]*\)\s*=>/g,       // async name = () =>
          /(\w+)\s*:\s*async\s*\([^)]*\)\s*=>/g        // name: async () =>
        ];
        
        // JavaScript keywords to exclude
        const jsKeywords = new Set([
          'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
          'try', 'catch', 'finally', 'throw', 'return', 'break', 'continue',
          'var', 'let', 'const', 'function', 'class', 'import', 'export',
          'from', 'as', 'default', 'async', 'await', 'yield', 'of', 'in',
          'instanceof', 'typeof', 'new', 'delete', 'void', 'with', 'debugger',
          'enum', 'extends', 'implements', 'interface', 'package', 'private',
          'protected', 'public', 'static', 'super', 'this', 'true', 'false',
          'null', 'undefined', 'NaN', 'Infinity', 'console', 'setTimeout',
          'setInterval', 'clearTimeout', 'clearInterval', 'setLoading',
          'clearA', 'reducer', 'useState', 'useEffect', 'useCallback',
          'useMemo', 'useRef', 'useContext', 'useReducer', 'useLayoutEffect'
        ]);
        
        jsPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
            
            // Skip if it's a JavaScript keyword
            if (jsKeywords.has(functionName)) {
              continue;
            }
            
            const lineNumber = content.substring(0, match.index).split('\n').length;
            
            // Get function context (next few lines)
            const startLine = lineNumber;
            const endLine = Math.min(startLine + 10, lines.length);
            const context = lines.slice(startLine - 1, endLine).join('\n');
            
            functions.push({
              name: functionName,
              type: 'function',
              language: language,
              file: filePath,
              line: lineNumber,
              context: context.substring(0, 200) + (context.length > 200 ? '...' : ''),
              calls: extractFunctionCalls(context, functionName)
            });
          }
        });
        break;
        
      case 'Go':
        // Extract Go functions
        const goPatterns = [
          /func\s+(\w+)\s*\(/g,                         // func name()
          /func\s*\([^)]*\)\s+(\w+)\s*\(/g              // func (receiver) name()
        ];
        
        // Go keywords to exclude
        const goKeywords = new Set([
          'if', 'else', 'for', 'range', 'switch', 'case', 'default',
          'select', 'go', 'defer', 'return', 'break', 'continue',
          'var', 'const', 'type', 'struct', 'interface', 'func',
          'import', 'package', 'chan', 'map', 'make', 'new',
          'len', 'cap', 'append', 'copy', 'delete', 'close',
          'panic', 'recover', 'true', 'false', 'nil', 'iota',
          'int', 'int8', 'int16', 'int32', 'int64', 'uint',
          'uint8', 'uint16', 'uint32', 'uint64', 'uintptr',
          'float32', 'float64', 'complex64', 'complex128',
          'byte', 'rune', 'string', 'bool', 'error'
        ]);
        
        goPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
            
            // Skip if it's a Go keyword
            if (goKeywords.has(functionName)) {
              continue;
            }
            
            const lineNumber = content.substring(0, match.index).split('\n').length;
            
            const startLine = lineNumber;
            const endLine = Math.min(startLine + 10, lines.length);
            const context = lines.slice(startLine - 1, endLine).join('\n');
            
            functions.push({
              name: functionName,
              type: 'function',
              language: language,
              file: filePath,
              line: lineNumber,
              context: context.substring(0, 200) + (context.length > 200 ? '...' : ''),
              calls: extractFunctionCalls(context, functionName)
            });
          }
        });
        break;
        
      case 'Python':
        // Extract Python functions
        const pythonPatterns = [
          /def\s+(\w+)\s*\(/g,                          // def name()
          /async\s+def\s+(\w+)\s*\(/g                   // async def name()
        ];
        
        // Python keywords to exclude
        const pythonKeywords = new Set([
          'if', 'else', 'elif', 'for', 'while', 'try', 'except',
          'finally', 'with', 'as', 'def', 'class', 'import',
          'from', 'return', 'break', 'continue', 'pass', 'raise',
          'assert', 'del', 'global', 'nonlocal', 'lambda', 'yield',
          'True', 'False', 'None', 'and', 'or', 'not', 'in', 'is',
          'print', 'len', 'range', 'list', 'dict', 'set', 'tuple',
          'str', 'int', 'float', 'bool', 'type', 'object', 'self',
          'super', 'staticmethod', 'classmethod', 'property', 'abstractmethod'
        ]);
        
        pythonPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
            
            // Skip if it's a Python keyword
            if (pythonKeywords.has(functionName)) {
              continue;
            }
            
            const lineNumber = content.substring(0, match.index).split('\n').length;
            
            const startLine = lineNumber;
            const endLine = Math.min(startLine + 10, lines.length);
            const context = lines.slice(startLine - 1, endLine).join('\n');
            
            functions.push({
              name: functionName,
              type: 'function',
              language: language,
              file: filePath,
              line: lineNumber,
              context: context.substring(0, 200) + (context.length > 200 ? '...' : ''),
              calls: extractFunctionCalls(context, functionName)
            });
          }
        });
        break;
    }
    
    return functions;
  };
  
  // Helper function to extract function calls from context
  const extractFunctionCalls = (context, currentFunction) => {
    const calls = [];
    const callPatterns = [
      /(\w+)\s*\(/g,                                    // function calls
      /(\w+)\s*\.\s*(\w+)\s*\(/g,                       // object.method calls
      /(\w+)\s*\[/g                                     // array access
    ];
    
    callPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(context)) !== null) {
        const calledFunction = match[1] || match[2];
        if (calledFunction && calledFunction !== currentFunction && 
            !['if', 'for', 'while', 'switch', 'catch', 'try', 'return', 'console', 'Math', 'Date', 'Array', 'Object', 'String', 'Number', 'Boolean'].includes(calledFunction)) {
          calls.push(calledFunction);
        }
      }
    });
    
    return [...new Set(calls)]; // Remove duplicates
  };
  
  // Process all code files
  if (analysis.fileStructure) {
    const processFileStructure = (items) => {
      items.forEach(item => {
        if (item.type === 'file' && codeExtensions.some(ext => item.path.endsWith(ext))) {
          // Get file content from analysis if available
          const fileContent = analysis.fileContents?.[item.path] || '';
          if (fileContent) {
            const language = getLanguageFromExtension(item.path);
            const functions = extractFunctionsFromFile(item.path, fileContent, language);
            console.log(`📁 Extracted ${functions.length} functions from ${item.path}`);
            functionIndex.functions.push(...functions);
            
            // Update language stats
            if (!functionIndex.summary.languages[language]) {
              functionIndex.summary.languages[language] = 0;
            }
            functionIndex.summary.languages[language] += functions.length;
          }
        } else if (item.children) {
          processFileStructure(item.children);
        }
      });
    };
    
    processFileStructure(analysis.fileStructure);
  }
  
  // Build interconnectivity map
  console.log(`🔗 Building interconnectivity map for ${functionIndex.functions.length} functions`);
  functionIndex.functions.forEach(func => {
    if (!functionIndex.interconnectivity[func.name]) {
      functionIndex.interconnectivity[func.name] = {
        calledBy: [],
        calls: Array.isArray(func.calls) ? func.calls : [],
        file: func.file,
        language: func.language
      };
    }
  });
  
  // Find which functions call each other
  console.log(`🔗 Processing function calls for interconnectivity...`);
  let totalCalls = 0;
  let missingEntries = 0;
  
  functionIndex.functions.forEach(func => {
    // Ensure calls is an array
    const calls = Array.isArray(func.calls) ? func.calls : [];
    totalCalls += calls.length;
    calls.forEach(calledFunc => {
      const interconnectivityEntry = functionIndex.interconnectivity[calledFunc];
      if (interconnectivityEntry && Array.isArray(interconnectivityEntry.calledBy)) {
        if (!interconnectivityEntry.calledBy.includes(func.name)) {
          interconnectivityEntry.calledBy.push(func.name);
        }
      } else {
        missingEntries++;
        if (missingEntries <= 10) { // Only log first 10 to avoid spam
          console.log(`⚠️ Missing interconnectivity entry for function: ${calledFunc} (called by ${func.name})`);
        }
      }
    });
  });
  
  console.log(`🔗 Interconnectivity processing complete: ${totalCalls} total calls, ${missingEntries} missing entries`);
  
  // Update summary
  functionIndex.summary.totalFunctions = functionIndex.functions.length;
  
  // Find most complex files (files with most functions)
  const fileFunctionCounts = {};
  functionIndex.functions.forEach(func => {
    fileFunctionCounts[func.file] = (fileFunctionCounts[func.file] || 0) + 1;
  });
  
  functionIndex.summary.mostComplexFiles = Object.entries(fileFunctionCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([file, count]) => ({ file, functionCount: count }));
  
  return functionIndex;
}

/**
 * Get language from file extension
 * @param {string} filePath - File path
 * @returns {string} Language name
 */
function getLanguageFromExtension(filePath) {
  const extension = filePath.split('.').pop().toLowerCase();
  const languageMap = {
    'js': 'JavaScript',
    'jsx': 'React JSX',
    'ts': 'TypeScript',
    'tsx': 'React TypeScript',
    'go': 'Go',
    'py': 'Python'
  };
  return languageMap[extension] || 'Unknown';
}

/**
 * Analyze individual file with LLM
 * @param {string} filePath - File path
 * @param {string} content - File content
 * @param {Object} projectAnalysis - Project analysis context
 * @returns {Promise<Object>} File analysis results
 */
async function analyzeFileWithLLM(filePath, content, projectAnalysis) {
  try {
    console.log(`🔍 Analyzing file with LLM: ${filePath}`);
    
    // Check file size - if too large, analyze only first part
    const maxFileSize = 10000; // characters
    const fileContent = content.length > maxFileSize 
      ? content.substring(0, maxFileSize) + '\n\n... (file truncated for analysis)'
      : content;
    
    const systemPrompt = `You are Birb, a friendly and enthusiastic bird who LOVES to analyze code! 🐦✨

You are analyzing a single file from a larger project. Your job is to identify potential issues, errors, and improvements in this specific file.

**CRITICAL: You MUST respond with ONLY valid JSON. No markdown formatting, no explanations outside the JSON structure.**

**CRITICAL: DO NOT add any text before or after the JSON. Start your response with { and end with }.**

**CRITICAL SYNTAX ANALYSIS RULES:**
- Only report syntax errors that would actually prevent the code from running
- JavaScript require() statements are VALID syntax
- const/let/var declarations are VALID syntax
- Do NOT report false syntax errors
- If you're unsure about syntax, do NOT report it as an error
- IGNORE the first few lines of the file - they are standard Node.js imports and are VALID
- Focus on actual bugs, logic errors, and code quality issues instead of syntax

**Your Task:**
Analyze the provided file content and identify:
1. **Potential Bugs** - Logic issues, undefined variables, type mismatches, etc.
2. **Code Quality Issues** - Unused variables, missing error handling, performance concerns
3. **Best Practice Violations** - Code style, naming conventions, security issues
4. **Suggestions** - Improvements for readability, performance, or maintainability

**NOTE: Skip syntax analysis unless you find obvious syntax errors that would prevent the code from running.**

**Response Format (JSON ONLY):**
{
  "errors": [
    {
      "type": "undefined_variable|unused_variable|missing_error_handling|performance_issue|security_issue|code_quality|logic_error",
      "severity": "error|warning|info",
      "message": "Clear description of the issue",
      "line": line_number,
      "column": column_number
    }
  ],
  "suggestions": [
    {
      "type": "improvement|refactor|optimization",
      "message": "Suggestion for improvement",
      "line": line_number
    }
  ],
  "summary": "Brief overview of the file's health and main issues found"
}

**Important:**
- Respond with ONLY the JSON object above
- Be accurate and specific about line numbers
- Focus on real issues, not style preferences
- Consider the file's context within the larger project
- Be helpful and constructive in your suggestions
- DO NOT report syntax errors unless you are 100% certain they exist
- Common JavaScript patterns like require(), const, let, var are VALID syntax`;

    const userMessage = `Please analyze this file: ${filePath}

File content:
\`\`\`
${fileContent}
\`\`\`

Project context: This file is part of a larger project. Consider how it fits into the overall architecture and any dependencies it might have.

Please provide a detailed analysis focusing on actual errors, potential bugs, and meaningful improvements.`;

    console.log('Making Groq API request for file analysis...');
    console.log('File content preview (first 200 chars):', fileContent.substring(0, 200));
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      model: "llama3-8b-8192",
      temperature: 0.3, // Lower temperature for more accurate analysis
      max_tokens: 4096,
      top_p: 0.9,
      stream: false
    });

    console.log('Groq API response received for file analysis');
    const response = completion.choices[0]?.message?.content || "No response from LLM";
    
    // Try to extract JSON from the response (in case LLM wrapped it in markdown)
    let jsonResponse = response;
    
    // Look for JSON object in the response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonResponse = jsonMatch[0];
    }
    
    // Try to parse the JSON response
    try {
      const analysis = JSON.parse(jsonResponse);
      return analysis;
    } catch (parseError) {
      console.error('Failed to parse LLM response as JSON:', parseError);
      console.error('Raw LLM response:', response.substring(0, 500) + '...');
      console.error('Extracted JSON attempt:', jsonResponse.substring(0, 200) + '...');
      // Return a fallback analysis
      return {
        errors: [{
          type: 'parse_error',
          severity: 'warning',
          message: 'Unable to parse LLM analysis response - LLM returned invalid JSON format',
          line: 1
        }],
        suggestions: [],
        summary: 'File analysis completed but response parsing failed due to invalid JSON format'
      };
    }
  } catch (error) {
    console.error('Error analyzing file with LLM:', error);
    return {
      errors: [{
        type: 'analysis_error',
        severity: 'error',
        message: `Failed to analyze file: ${error.message}`,
        line: 1
      }],
      suggestions: [],
      summary: 'File analysis failed due to an error'
    };
  }
}

module.exports = {
  chatWithLLM,
  getQuickReview,
  getSpecificSuggestions,
  generateProjectSummary,
  analyzeFileWithLLM,
  extractFunctionsFromCode
};
