import { GoogleGenerativeAI } from "@google/generative-ai";

export class AIService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);

    // FIXED: Use correct model name without "models/" prefix
    this.model = this.genAI.getGenerativeModel({
      model: "gemini-2.5-pro",
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048, // Increased from 1024 to prevent truncation
      },
    });
  }

  async parseWorkflow(prompt: string) {
    try {
      console.log(`\n🤖 Parsing workflow with Gemini AI...`);
      console.log(`Prompt: "${prompt}"`);

      const systemPrompt = `You are a workflow automation expert.
Analyze this request and return ONLY valid JSON (no markdown, no backticks, no explanation).

SUPPORTED SERVICES:
1. Gmail - send emails, read inbox, search emails
2. Google Sheets - append rows, read data, update cells
3. Slack - send messages (coming soon)
4. Webhook - HTTP requests (coming soon)

JSON STRUCTURE:
{
  "name": "descriptive workflow name",
  "description": "what this workflow does",
  "steps": [
    {
      "action": "action_name",
      "service": "Gmail|Google Sheets|Slack|Webhook",
      "type": "trigger|action|condition",
      "params": {
        // Gmail params
        "to": "email@example.com",
        "subject": "Email subject",
        "body": "Email body",
        "query": "search query",
        "maxResults": 10,
        
        // Google Sheets params
        "spreadsheetId": "optional-id",
        "range": "Sheet1!A:Z",
        "values": [["data", "to", "write"]]
      },
      "values": ["simple", "array", "for", "backward", "compatibility"]
    }
  ]
}

CRITICAL RULES:
1. Use "params" object for structured data (Gmail, Sheets with specific params)
2. Use "values" array for simple data lists (backward compatible)
3. Extract ACTUAL data when user specifies it (animal names, fruits, etc.)
4. Service names: "Gmail", "Google Sheets", "Slack", "Webhook"
5. Action types: "trigger" (starts workflow), "action" (performs task), "condition" (checks)

GMAIL EXAMPLES:

Input: "send email to john@example.com saying hello"
Output: {
  "name": "Send Email to John",
  "description": "Send a hello email to john@example.com",
  "steps": [{
    "action": "send_email",
    "service": "Gmail",
    "type": "action",
    "params": {
      "to": "john@example.com",
      "subject": "Hello",
      "body": "Hello! This is an automated message."
    }
  }]
}

Input: "check my inbox for unread emails"
Output: {
  "name": "Check Unread Emails",
  "description": "Read unread emails from inbox",
  "steps": [{
    "action": "read_emails",
    "service": "Gmail",
    "type": "trigger",
    "params": {
      "query": "is:unread",
      "maxResults": 10
    }
  }]
}

Input: "search emails from boss about project"
Output: {
  "name": "Search Project Emails",
  "description": "Find emails from boss about project",
  "steps": [{
    "action": "search_emails",
    "service": "Gmail",
    "type": "action",
    "params": {
      "query": "from:boss project",
      "maxResults": 20
    }
  }]
}

GOOGLE SHEETS EXAMPLES:

Input: "write 10 animal names to spreadsheet"
Output: {
  "name": "Write Animal Names",
  "description": "Write 10 animal names to Google Sheets",
  "steps": [{
    "action": "append_row",
    "service": "Google Sheets",
    "type": "action",
    "values": ["Lion", "Tiger", "Bear", "Elephant", "Giraffe", "Zebra", "Monkey", "Kangaroo", "Penguin", "Dolphin"]
  }]
}

Input: "add numbers 1 to 100 to sheet"
Output: {
  "name": "Add Numbers to Sheet",
  "description": "Add numbers 1 to 100",
  "steps": [{
    "action": "add numbers 1 to 100",
    "service": "Google Sheets",
    "type": "action"
  }]
}

Input: "write fruits: apple, banana, orange to column A"
Output: {
  "name": "Write Fruits",
  "description": "Write fruit names to spreadsheet",
  "steps": [{
    "action": "append_row",
    "service": "Google Sheets",
    "type": "action",
    "params": {
      "range": "Sheet1!A:A",
      "values": [["apple"], ["banana"], ["orange"]]
    }
  }]
}

MULTI-STEP WORKFLOW EXAMPLE:

Input: "when I receive an email from client, add their email to spreadsheet"
Output: {
  "name": "Email to Spreadsheet",
  "description": "Log client emails to spreadsheet",
  "steps": [
    {
      "action": "read_emails",
      "service": "Gmail",
      "type": "trigger",
      "params": {
        "query": "from:client",
        "maxResults": 1
      }
    },
    {
      "action": "append_row",
      "service": "Google Sheets",
      "type": "action",
      "params": {
        "range": "Sheet1!A:C",
        "values": [["{{email.from}}", "{{email.subject}}", "{{email.date}}"]]
      }
    }
  ]
}

User request: "${prompt}"

Return ONLY the JSON object:`;

      const result = await this.model.generateContent(systemPrompt);

      // Check if response exists
      if (!result || !result.response) {
        console.error("❌ AI Service Error: No response from model");
        return this.fallbackParse(prompt);
      }

      const response = result.response;
      console.log(`📝 AI Response (raw): ${response.text()} \n ${JSON.stringify(response)}`);

      // Check if the response was blocked
      if (response.promptFeedback?.blockReason) {
        console.error("❌ AI Service Error: Content blocked -", response.promptFeedback.blockReason);
        return this.fallbackParse(prompt);
      }

      // Check if candidates exist
      if (!response.candidates || response.candidates.length === 0) {
        console.error("❌ AI Service Error: No candidates in response");
        return this.fallbackParse(prompt);
      }

      // Check if the first candidate has content
      const candidate = response.candidates[0];
      console.log(`Candidate: ${JSON.stringify(candidate)}`);
      // console.log(`Candidate content: ${candidate.content}`);
      if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
        console.error("❌ AI Service Error: No content in candidate");
        return this.fallbackParse(prompt);
      }

      // Extract text safely
      let text = "";
      try {
        text = response.text();
      } catch (textError: any) {
        console.error("❌ AI Service Error: Could not extract text -", textError.message);
        // Try to manually extract from parts
        const part = candidate.content.parts[0];
        if (part && 'text' in part) {
          text = part.text || "";
        }
      }

      if (!text || text.trim() === "") {
        console.error("❌ AI Service Error: Empty response text");
        return this.fallbackParse(prompt);
      }

      console.log(`📝 AI Response (raw): ${text.substring(0, 200)}...`);

      // Clean and parse JSON from response
      const jsonText = text
        .replace(/```json\n?|\n?```/g, "")
        .replace(/```\n?|\n?```/g, "")
        .trim();

      const parsed = JSON.parse(jsonText);

      console.log(`✅ Successfully parsed workflow: "${parsed.name}"`);
      console.log(`   Steps: ${parsed.steps.length}`);

      return parsed;
    } catch (error: any) {
      console.error("❌ AI Service Error:", error.message);

      // Don't log full error object in production, just key details
      if (error.status) {
        console.error(`   Status: ${error.status} - ${error.statusText}`);
      }

      console.log("⚠️  Using fallback parser instead");
      return this.fallbackParse(prompt);
    }
  }

  private fallbackParse(prompt: string) {
    const lowerPrompt = prompt.toLowerCase();

    console.log(`\n🔄 Using intelligent fallback parser...`);

    // Google Sheets / Spreadsheet workflows
    if (lowerPrompt.includes('sheet') || lowerPrompt.includes('spreadsheet')) {

      // Detect animal names
      if (lowerPrompt.includes('animal')) {
        const animals = ["Lion", "Tiger", "Bear", "Elephant", "Giraffe", "Zebra", "Monkey", "Kangaroo", "Penguin", "Dolphin"];
        const count = parseInt(lowerPrompt.match(/(\d+)/)?.[1] || "10");

        return {
          name: `Write Animal Names to Spreadsheet`,
          description: `Write ${count} animal names to Google Sheets`,
          steps: [
            {
              action: "write_row",
              service: "Google Sheets",
              type: "action",
              values: animals.slice(0, count)
            }
          ]
        };
      }

      // Detect fruit names
      if (lowerPrompt.includes('fruit')) {
        const fruits = ["Apple", "Banana", "Orange", "Mango", "Grape", "Strawberry", "Pineapple", "Watermelon", "Peach", "Cherry"];
        const count = parseInt(lowerPrompt.match(/(\d+)/)?.[1] || "10");

        return {
          name: `Write Fruit Names to Spreadsheet`,
          description: `Write ${count} fruit names to Google Sheets`,
          steps: [
            {
              action: "write_row",
              service: "Google Sheets",
              type: "action",
              values: fruits.slice(0, count)
            }
          ]
        };
      }

      // Detect if adding numbers
      if (lowerPrompt.includes('number')) {
        const match = prompt.match(/(\d+)\s*(?:to|-)\s*(\d+)/);
        const range = match ? `${match[1]} to ${match[2]}` : "data";

        return {
          name: `Add Numbers to Spreadsheet`,
          description: `Automatically add numbers ${range} to Google Sheets`,
          steps: [
            { action: `add numbers ${range}`, service: "Google Sheets", type: "action" }
          ]
        };
      }

      // General spreadsheet workflow
      return {
        name: "Data to Google Sheets",
        description: "Save data to Google Sheets automatically",
        steps: [
          { action: "Insert: Row in Sheet", service: "Google Sheets", type: "action" }
        ]
      };
    }

    // Form / Contact workflows
    if (lowerPrompt.includes('form') || lowerPrompt.includes('contact')) {
      return {
        name: "Form to Database Automation",
        description: "Save form submissions automatically",
        steps: [
          { action: "Trigger: Form Submitted", service: "Webhook", type: "trigger" },
          { action: "Validate: Form Data", service: "Validator", type: "action" },
          { action: "Extract: Contact Info", service: "Data Parser", type: "action" },
          { action: "Insert: Database Record", service: "Database", type: "action" }
        ]
      };
    }

    // Email workflows
    if (lowerPrompt.includes('email')) {
      if (lowerPrompt.includes('slack')) {
        return {
          name: "Email to Slack Notification",
          description: "Send Slack notification when email received",
          steps: [
            { action: "Trigger: New Email", service: "Gmail", type: "trigger" },
            { action: "Extract: Email Content", service: "Parser", type: "action" },
            { action: "Send: Slack Message", service: "Slack", type: "action" }
          ]
        };
      }

      return {
        name: "Email Automation",
        description: "Automated email handling",
        steps: [
          { action: "Trigger: Email Event", service: "Gmail", type: "trigger" },
          { action: "Process: Email Data", service: "Processor", type: "action" },
          { action: "Execute: Action", service: "System", type: "action" }
        ]
      };
    }

    // Slack workflows
    if (lowerPrompt.includes('slack')) {
      return {
        name: "Slack Notification Automation",
        description: "Send automated Slack messages",
        steps: [
          { action: "Trigger: Event Detected", service: "Webhook", type: "trigger" },
          { action: "Format: Message", service: "Message Formatter", type: "action" },
          { action: "Post: Slack Message", service: "Slack", type: "action" }
        ]
      };
    }

    // Generic fallback
    console.log(`⚠️  No specific pattern matched, using generic workflow`);
    return {
      name: "Custom Automation",
      description: prompt,
      steps: [
        { action: "Trigger: Event Detected", service: "System", type: "trigger" },
        { action: "Process: Data", service: "Processor", type: "action" },
        { action: "Execute: Action", service: "System", type: "action" }
      ]
    };
  }

  // async chat(message: string, history: { role: string; content: string }[]) {
  //   try {
  //     const chat = this.model.startChat({
  //       history: history.map(msg => ({
  //         role: msg.role === 'user' ? 'user' : 'model',
  //         parts: [{ text: msg.content }],
  //       })),
  //     });

  //     const result = await chat.sendMessage(message);
  //     const response = await result.response;
  //     const text = response.text();

  //     return text;
  //   } catch (error: any) {
  //     console.error("❌ AI Chat Error:", error.message);
  //     throw new Error("Failed to generate chat response");
  //   }
  // }

  async generateConversationTitle(firstMessage: string): Promise<string> {
    try {
      const prompt = `Generate a short, descriptive title (3-5 words max) for a conversation that starts with this message: "${firstMessage}"

Rules:
- Maximum 5 words
- Be specific and descriptive
- No quotes or special characters
- Capitalize properly
- Examples: "Python Data Analysis Help", "React Component Design", "Budget Planning Tips"

Return ONLY the title, nothing else.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response;
      let title = response.text().trim();

      // Remove quotes if present
      title = title.replace(/^["']|["']$/g, '');

      // Limit to 50 characters max
      if (title.length > 50) {
        title = title.substring(0, 47) + '...';
      }

      return title || "New Conversation";
    } catch (error: any) {
      console.error("❌ Title Generation Error:", error.message);
      // Fallback: use first few words of the message
      const words = firstMessage.split(' ').slice(0, 4).join(' ');
      return words.length > 50 ? words.substring(0, 47) + '...' : words;
    }
  }

  async *generateStream(prompt: string) {
    const cleanPrompt = `
You must respond in plain text only.
No markdown, no headings, no ###, no **bold**, no explanations.
User request: ${prompt}
`;
    const streamResult = await this.model.generateContentStream({
      contents: [{ role: "user", parts: [{ text: cleanPrompt }] }],
    });
    for await (const chunk of streamResult.stream) {
      const token = chunk.text()
      if (token) {
        yield token
      }
    }
  }

  async classifyIntent(userMessage: string) {
    const prompt = `
    Decide the intent of this user message.

    ONLY return one word from this list:
    - chat     (normal AI conversation)
    - workflow (user is asking to perform an actionable automation)
    - both     (first chat, then automation)
    - unknown  (cannot decide)

    User message: "${userMessage}"
  `;

    const result = await this.model.generateContent(prompt);
    return result.response.text().trim().toLowerCase();
  }

}

export default AIService;