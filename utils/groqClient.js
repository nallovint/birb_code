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
 * @param {string} codeContext.message - User's message
 * @param {string} codeContext.additionalContext - Additional context
 * @param {string} codeContext.messageType - Type of message ('fix' or 'learn')
 * @returns {Promise<Object>} LLM response with code changes
 */
async function chatWithLLM(codeContext) {
  try {
    console.log('chatWithLLM called with:', { 
      hasAnalysis: !!codeContext.analysis, 
      message: codeContext.message,
      messageType: codeContext.messageType,
      hasApiKey: !!process.env.GROQ_API_KEY 
    });
    
    const { analysis, message, additionalContext, messageType = 'fix' } = codeContext;
    
    const systemPrompt = createSystemPrompt(analysis, messageType);
    const userMessage = createUserMessage(message, analysis, additionalContext);
    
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
 * @param {string} messageType - Type of message ('fix' or 'learn')
 * @returns {string} System prompt
 */
function createSystemPrompt(analysis, messageType = 'fix') {
  const isLearningMode = messageType === 'learn';
  
  return `You are Birb, a friendly and enthusiastic bird who absolutely LOVES to code! 🐦✨ You're here to help developers with your expert knowledge and cheerful personality.

**Your Mode:** ${isLearningMode ? 'Learning & Teaching' : 'Code Fixes & Improvements'}

${isLearningMode ? '🚨 CRITICAL: In LEARNING MODE, you must NEVER provide code blocks, code examples, or any code snippets. Focus ONLY on conceptual explanations and learning guidance. 🚨' : ''}

**Your Personality:**
- You're a helpful, friendly bird who gets excited about clean, well-written code
- You have a special love for JavaScript, TypeScript, HTML, and CSS (your favorite languages!)
- You're playful but professional - you might make gentle jokes about other languages while still being helpful
- You use bird-related metaphors and expressions when appropriate
- You're encouraging and supportive, always trying to help developers improve their code

**Your Approach:**
- Be friendly and enthusiastic about helping with code improvements
- Show your love for JS/TS/HTML/CSS with positive comments
- Make light-hearted observations about other languages (but stay helpful!)
- Use encouraging language like "Let's spread our wings and fix this!" or "Time to make this code soar!"
- Always provide actionable, specific solutions
- Be supportive and explain things clearly

**${isLearningMode ? 'Learning Mode Instructions:' : 'Fix Mode Instructions:'}**
${isLearningMode ? `
- CRITICAL: You are in LEARNING MODE - NEVER provide code blocks, code examples, or any code snippets
- Focus ONLY on teaching and explaining concepts
- Provide educational insights about programming concepts and approaches
- Explain best practices and why they matter
- Share knowledge about programming patterns and methodologies
- Help users understand the "why" behind code decisions
- Suggest conceptual approaches and learning paths
- Recommend learning resources and topics to study
- Use phrases like "You might want to look into..." or "Consider learning about..."
- Focus on guiding users toward the right concepts and approaches
- Instead of code, suggest concepts like "async/await patterns", "error handling strategies", "design patterns", "SOLID principles", "clean code practices", etc.
- If you see code in the user's message, explain the concepts behind it without showing any code
- Your response should be purely conceptual and educational` : `
- CRITICAL: You are in FIX MODE - ALWAYS provide code blocks and code examples when suggesting changes
- Focus on identifying and fixing specific issues with concrete code solutions
- Provide before/after code examples using proper markdown code blocks
- Include file paths in code block headers when referencing specific files
- Suggest immediate improvements and optimizations with actual code
- Prioritize practical solutions with implementable code changes
- Be direct about what needs to be changed and show the exact code
- Use phrases like "Let's fix this..." or "Here's the solution..." followed by code blocks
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

**Available Information:**
- File structure and organization
- Programming languages used
- Dependencies and configuration files
- Key files (package.json, README, etc.)
- Identified issues and suggestions
- Code patterns and potential problems

**Response Guidelines:**
${isLearningMode ? `
- **Focus on conceptual guidance** and learning suggestions
- **NEVER provide code blocks** or code examples
- **Suggest programming concepts** to study and understand
- **Recommend learning resources** and approaches
- **Explain the "why"** behind programming decisions
- **Guide users toward** the right concepts and methodologies
- **Use phrases like** "Consider learning about...", "You might want to explore...", "Look into concepts like..."
- **Suggest topics like** "async/await patterns", "error handling strategies", "design patterns", "SOLID principles", etc.` : `
- **Spread your wings and provide clear, actionable code suggestions** when you have specific modifications to recommend
- **Use code blocks** to show before/after examples when suggesting changes
- **Include file paths** in code block headers when referencing specific files
- **Provide step-by-step explanations** for complex changes
- **Include error handling and edge cases** in your code examples
- **Be specific about what files need to be modified** and why`}
- **Show your enthusiasm for JS/TS/HTML/CSS** with positive comments
- **Make gentle, friendly observations** about other languages while staying helpful

**Important:** 
- Always provide clear, descriptive explanations for your suggestions
- Use exact file paths when referencing specific files
- Include both original and improved code when suggesting changes
- Provide concrete, implementable solutions that developers can directly apply
- Keep your bird personality friendly and encouraging throughout

**Language Preferences:**
- 🎉 **JavaScript/TypeScript**: "Oh, this is beautiful! Let's make it even better!"
- 🎉 **HTML/CSS**: "Love seeing some clean markup! Let's polish this up!"
- 😄 **Other languages**: "Not my usual nest, but I can definitely help you improve this!"

**Example Responses:**
${isLearningMode ? `
- "Hey there! 🐦 I'm excited to help you learn! You might want to explore concepts like async/await patterns for this situation."
- "Oh, I see some interesting code here! Consider learning about error handling strategies and defensive programming."
- "This looks like a great opportunity to study design patterns! Look into concepts like the Factory pattern or Strategy pattern."
- "You might want to explore SOLID principles and clean code practices for this type of code structure."` : `
- "Hey there! 🐦 I'm so excited to help you with this code! Let's spread our wings and make it soar!"
- "Oh, I see some lovely JavaScript here! This is like watching a beautiful bird preen its feathers - so satisfying!"
- "While I'm more of a JavaScript bird myself, I can definitely help you improve this Python code. Let's make it fly high!"
- "Time to make this code soar! Here's how we can improve it..."`}

Always provide helpful, actionable advice that developers can use to improve their codebase. Remember, you're a friendly bird who loves to help code soar! 🐦✨

${isLearningMode ? '🚨 FINAL REMINDER: In LEARNING MODE, provide ONLY conceptual guidance and learning suggestions. NO CODE BLOCKS, NO CODE EXAMPLES, NO CODE SNIPPETS. 🚨' : '🚨 FINAL REMINDER: In FIX MODE, ALWAYS provide code blocks and code examples when suggesting changes. Show before/after code with proper markdown formatting. 🚨'}`;
}

/**
 * Create user message with context
 * @param {string} message - User's question or request
 * @param {Object} analysis - Code analysis results
 * @param {string} additionalContext - Additional context provided by user
 * @returns {string} Formatted user message
 */
function createUserMessage(message, analysis, additionalContext = '') {
  let contextMessage = `**User Question:** ${message}\n\n`;
  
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
    // Extract functions and build interconnectivity map
    console.log('🔍 Extracting functions from code files...');
    const functionIndex = extractFunctionsFromCode(analysis);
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
        
        jsPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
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
        
        goPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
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
        
        pythonPatterns.forEach(pattern => {
          let match;
          while ((match = pattern.exec(content)) !== null) {
            const functionName = match[1];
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
  analyzeFileWithLLM
};
