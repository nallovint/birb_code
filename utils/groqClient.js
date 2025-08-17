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

module.exports = {
  chatWithLLM,
  getQuickReview,
  getSpecificSuggestions
};
