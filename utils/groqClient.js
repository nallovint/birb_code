const Groq = require('groq-sdk');

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * Chat with Groq LLM about code analysis
 * @param {Object} codeContext - Context containing code analysis and user message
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
    
    // Prepare the system prompt
    const systemPrompt = createSystemPrompt(analysis, messageType);
    
    // Prepare the user message with context
    const userMessage = createUserMessage(message, analysis, additionalContext);
    
    console.log('Making Groq API request...');
    // Make request to Groq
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
      model: "llama3-8b-8192", // Using Llama 3.1 8B model
      temperature: 0.7, // Higher temperature for more personality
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
         const systemPrompt = `You are an expert software architect and code analyst. Your task is to analyze a codebase and provide a comprehensive summary that includes:

1. **Project Overview**: A clear, concise description of what the project does based on the actual files and structure
2. **Main Functionality**: Break down the project into its core functional areas, with each area including:
   - Name of the functionality
   - Description of what it does
   - Key files involved in implementing this functionality
3. **Architecture & Structure**: Describe the overall architecture and code organization
4. **Key Technologies**: List the main technologies, frameworks, and tools used
5. **Development Notes**: Any important observations about code quality, patterns, or development approach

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
       "Please analyze this specific codebase and provide a comprehensive project summary. Focus on the actual files present and their specific purposes. Do not use generic descriptions - analyze the real project structure and provide accurate, project-specific information.",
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

module.exports = {
  chatWithLLM,
  getQuickReview,
  getSpecificSuggestions,
  generateProjectSummary
};
