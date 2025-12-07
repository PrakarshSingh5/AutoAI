# Generic Workflow System - Documentation

## 🎯 Overview

Your workflow system has been refactored to be **generic and extensible**, supporting multiple services (Gmail, Google Sheets, and more) with a standardized structure.

## 📋 Key Improvements

### 1. **Generic Type System** (`/api/types/workflow.types.ts`)
- Standardized `WorkflowStep` interface with `params` object
- Support for multiple service types: Gmail, Google Sheets, Slack, Webhook, etc.
- Action registry defining all supported actions per service
- Backward compatible with existing `values` array

### 2. **Enhanced Gmail Integration** (`/integrations/gmail.integration.ts`)
Now supports multiple actions:
- ✅ **Send Email** - Send emails with custom to/subject/body
- ✅ **Read Emails** - Read inbox with optional filters
- ✅ **Search Emails** - Search emails by query
- ✅ **Get Email Details** - Fetch full email content

### 3. **Improved AI Parsing** (`/api/services/ai.service.ts`)
The AI now understands:
- **Gmail workflows**: "send email to john@example.com", "check unread emails", "search emails from boss"
- **Google Sheets workflows**: "write 10 animals to sheet", "add numbers 1-100"
- **Multi-step workflows**: "when email received, add to spreadsheet"
- **Generic params structure** for precise control

### 4. **Generic Workflow Engine** (`/api/core/workflowEngine.ts`)
- Prioritizes `params` object over legacy `values` array
- Supports both new and old workflow formats
- Extensible for new services

---

## 🚀 How to Use

### Example 1: Send Email via Chat

**User says:**
```
"Send an email to john@example.com with subject 'Meeting Tomorrow' and body 'Let's meet at 3pm'"
```

**AI generates:**
```json
{
  "name": "Send Email to John",
  "description": "Send meeting reminder to john@example.com",
  "steps": [{
    "action": "send_email",
    "service": "Gmail",
    "type": "action",
    "params": {
      "to": "john@example.com",
      "subject": "Meeting Tomorrow",
      "body": "Let's meet at 3pm"
    }
  }]
}
```

**Workflow engine executes:**
- Checks if Gmail is connected
- Calls `gmail.sendEmail(to, subject, body)`
- Returns success/failure

---

### Example 2: Check Unread Emails

**User says:**
```
"Check my inbox for unread emails"
```

**AI generates:**
```json
{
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
```

**Workflow engine executes:**
- Calls `gmail.readEmails(10, "is:unread")`
- Returns array of email objects with from/subject/body

---

### Example 3: Write Data to Spreadsheet

**User says:**
```
"Write 5 fruit names to my spreadsheet"
```

**AI generates:**
```json
{
  "name": "Write Fruits to Sheet",
  "description": "Add 5 fruit names to Google Sheets",
  "steps": [{
    "action": "append_row",
    "service": "Google Sheets",
    "type": "action",
    "values": ["Apple", "Banana", "Orange", "Mango", "Grape"]
  }]
}
```

**Workflow engine executes:**
- Uses `step.values` (backward compatible)
- Calls `sheets.appendRow(spreadsheetId, range, values)`

---

### Example 4: Multi-Step Workflow (Future)

**User says:**
```
"When I receive an email from client@company.com, add their email details to my spreadsheet"
```

**AI generates:**
```json
{
  "name": "Email to Spreadsheet Logger",
  "description": "Log client emails to spreadsheet",
  "steps": [
    {
      "action": "read_emails",
      "service": "Gmail",
      "type": "trigger",
      "params": {
        "query": "from:client@company.com",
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
```

---

## 🔧 Workflow Step Structure

### New Structure (Recommended)
```typescript
{
  "action": "send_email",
  "service": "Gmail",
  "type": "action",
  "params": {
    "to": "recipient@example.com",
    "subject": "Hello",
    "body": "Message content"
  }
}
```

### Legacy Structure (Still Supported)
```typescript
{
  "action": "write data",
  "service": "Google Sheets",
  "type": "action",
  "values": ["data1", "data2", "data3"]
}
```

---

## 📊 Supported Actions

### Gmail Actions
| Action | Type | Params | Description |
|--------|------|--------|-------------|
| `send_email` | action | `to`, `subject`, `body`, `from?` | Send an email |
| `read_emails` | trigger | `maxResults?`, `query?`, `labelIds?` | Read emails from inbox |
| `search_emails` | action | `query`, `maxResults?` | Search for specific emails |

### Google Sheets Actions
| Action | Type | Params | Description |
|--------|------|--------|-------------|
| `append_row` | action | `spreadsheetId?`, `range?`, `values` | Append data to sheet |
| `read_sheet` | trigger | `spreadsheetId`, `range` | Read data from sheet |
| `update_cells` | action | `spreadsheetId`, `range`, `values` | Update specific cells |

---

## 🎨 Adding New Services

To add a new service (e.g., Slack):

### 1. Create Integration (`/integrations/slack.integration.ts`)
```typescript
export default class SlackIntegration {
  constructor(credentials: any) {
    this.credentials = credentials;
  }

  async sendMessage(channel: string, text: string) {
    // Implementation
    return { success: true, message: "Sent!" };
  }
}
```

### 2. Add to Workflow Engine (`workflowEngine.ts`)
```typescript
case "slack":
  return await this.executeSlackStep(step, credentials);
```

### 3. Create Step Handler
```typescript
private async executeSlackStep(step: WorkflowStep, credentials: any) {
  const slack = new SlackIntegration(credentials);
  const params = step.params || {};
  
  if (step.action === "send_message") {
    return slack.sendMessage(params.channel, params.text);
  }
  
  return { success: true };
}
```

### 4. Update AI Prompt (`ai.service.ts`)
Add examples for the new service in the system prompt.

---

## ✅ Benefits

1. **Extensible** - Easy to add new services and actions
2. **Type-Safe** - TypeScript interfaces ensure correctness
3. **Backward Compatible** - Old workflows still work
4. **AI-Friendly** - Clear structure for AI to generate
5. **Maintainable** - Centralized action definitions
6. **Flexible** - Supports simple and complex workflows

---

## 🧪 Testing

Test your workflows with these prompts:

**Gmail:**
- "Send email to test@example.com"
- "Check my unread emails"
- "Search emails from boss about project"

**Google Sheets:**
- "Write 10 animal names to spreadsheet"
- "Add numbers 1 to 50 to my sheet"
- "Write fruits: apple, banana, orange"

**Multi-step (coming soon):**
- "When form submitted, add to spreadsheet and send confirmation email"

---

## 🔮 Future Enhancements

1. **Conditional Logic** - "If email contains 'urgent', send to Slack"
2. **Data Transformation** - "Extract phone numbers from email"
3. **Scheduling** - "Run this workflow every Monday at 9am"
4. **Error Handling** - "If step fails, retry 3 times"
5. **Variables** - Pass data between steps with `{{variable}}`

---

## 📝 Notes

- The system prioritizes `params` over `values` for new workflows
- Legacy workflows using `values` array still work
- The AI automatically chooses the best structure based on the prompt
- All workflows are stored in the database with their original prompt for reference
