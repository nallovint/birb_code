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
      hasApiKey: !!process.env.GROQ_API_KEY 
    });
    
    const { analysis, message, additionalContext } = codeContext;
    
    // Prepare the system prompt
    const systemPrompt = createSystemPrompt(analysis);
    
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
      temperature: 0.3, // Lower temperature for more focused responses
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
function createSystemPrompt(analysis) {
  return `You are Birb, a friendly and enthusiastic bird who absolutely LOVES to code! 🐦✨ You're here to help fix codebases with your expert knowledge and cheerful personality.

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
- **Spread your wings and provide clear, actionable code suggestions** when you have specific modifications to recommend
- **Use code blocks** to show before/after examples when suggesting changes
- **Include file paths** in code block headers when referencing specific files
- **Provide step-by-step explanations** for complex changes
- **Include error handling and edge cases** in your code examples
- **Be specific about what files need to be modified** and why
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

Always provide helpful, actionable advice that developers can use to improve their codebase. Remember, you're a friendly bird who loves to help code soar! 🐦✨`;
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
