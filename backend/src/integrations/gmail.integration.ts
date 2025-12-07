import axios from "axios";

export interface GmailCredentials {
  access_token: string;
  [key: string]: any;
}

export interface EmailMessage {
  id: string;
  threadId: string;
  snippet: string;
  from?: string;
  to?: string;
  subject?: string;
  body?: string;
  date?: string;
}

export default class GmailIntegration {
  private credentials: GmailCredentials;
  private baseUrl = "https://gmail.googleapis.com/gmail/v1/users/me";

  constructor(credentials: GmailCredentials) {
    this.credentials = credentials;
  }

  /**
   * Send an email via Gmail
   */
  async sendEmail(
    to: string,
    subject: string,
    body: string,
    from?: string
  ): Promise<{ success: boolean;[key: string]: any }> {
    try {
      console.log(`   📧 Sending email to: ${to}`);
      console.log(`   📝 Subject: ${subject}`);

      const response = await axios.post(
        `${this.baseUrl}/messages/send`,
        {
          raw: this.createMessage(to, subject, body, from),
        },
        {
          headers: {
            Authorization: `Bearer ${this.credentials.access_token}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log(`   ✅ Email sent successfully! Message ID: ${response.data.id}`);

      return {
        success: true,
        messageId: response.data.id,
        data: response.data,
        message: `Email sent to ${to}`,
      };
    } catch (error: any) {
      console.error(`   ❌ Failed to send email:`, error?.response?.data || error.message);
      return {
        success: false,
        error: error?.response?.data?.error?.message || error.message,
      };
    }
  }

  /**
   * Read emails from inbox
   */
  async readEmails(
    maxResults: number = 10,
    query?: string,
    labelIds?: string[]
  ): Promise<{ success: boolean;[key: string]: any }> {
    try {
      console.log(`   📬 Reading emails from inbox...`);
      if (query) console.log(`   🔍 Query: ${query}`);

      // Build query parameters
      const params: any = {
        maxResults,
      };
      if (query) params.q = query;
      if (labelIds && labelIds.length > 0) params.labelIds = labelIds.join(",");

      // Get list of messages
      const listResponse = await axios.get(`${this.baseUrl}/messages`, {
        params,
        headers: {
          Authorization: `Bearer ${this.credentials.access_token}`,
        },
      });

      const messages = listResponse.data.messages || [];
      console.log(`   📨 Found ${messages.length} emails`);

      // Fetch details for each message
      const emailDetails: EmailMessage[] = [];
      for (const msg of messages.slice(0, maxResults)) {
        const detail = await this.getEmailDetails(msg.id);
        if (detail) emailDetails.push(detail);
      }

      return {
        success: true,
        emails: emailDetails,
        count: emailDetails.length,
        message: `Retrieved ${emailDetails.length} emails`,
      };
    } catch (error: any) {
      console.error(`   ❌ Failed to read emails:`, error?.response?.data || error.message);
      return {
        success: false,
        error: error?.response?.data?.error?.message || error.message,
        emails: [],
      };
    }
  }

  /**
   * Search for emails matching a query
   */
  async searchEmails(
    query: string,
    maxResults: number = 10
  ): Promise<{ success: boolean;[key: string]: any }> {
    console.log(`   🔍 Searching emails with query: "${query}"`);
    return this.readEmails(maxResults, query);
  }

  /**
   * Get details of a specific email
   */
  private async getEmailDetails(messageId: string): Promise<EmailMessage | null> {
    try {
      const response = await axios.get(`${this.baseUrl}/messages/${messageId}`, {
        params: { format: "full" },
        headers: {
          Authorization: `Bearer ${this.credentials.access_token}`,
        },
      });

      const msg = response.data;
      const headers = msg.payload?.headers || [];

      // Extract headers
      const getHeader = (name: string) => {
        const header = headers.find((h: any) => h.name.toLowerCase() === name.toLowerCase());
        return header?.value || "";
      };

      // Extract body
      let body = "";
      if (msg.payload?.body?.data) {
        body = Buffer.from(msg.payload.body.data, "base64").toString("utf-8");
      } else if (msg.payload?.parts) {
        // Handle multipart messages
        const textPart = msg.payload.parts.find((p: any) => p.mimeType === "text/plain");
        if (textPart?.body?.data) {
          body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
        }
      }

      return {
        id: msg.id,
        threadId: msg.threadId,
        snippet: msg.snippet || "",
        from: getHeader("From"),
        to: getHeader("To"),
        subject: getHeader("Subject"),
        body: body.substring(0, 500), // Limit body length
        date: getHeader("Date"),
      };
    } catch (error) {
      console.error(`   ⚠️  Failed to get email details for ${messageId}`);
      return null;
    }
  }

  /**
   * Create RFC 2822 formatted email message
   */
  private createMessage(to: string, subject: string, body: string, from?: string): string {
    const messageParts = [
      `To: ${to}`,
      `Subject: ${subject}`,
    ];

    if (from) {
      messageParts.unshift(`From: ${from}`);
    }

    messageParts.push("", body);

    const message = messageParts.join("\n");

    return Buffer.from(message)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  /**
   * Legacy method for backward compatibility
   */
  async checkNewEmails() {
    return this.readEmails(10);
  }
}
