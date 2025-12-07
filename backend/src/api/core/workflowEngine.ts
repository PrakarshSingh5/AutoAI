import serviceManager, {
  WorkflowStep,
} from "../services/servicesManager.service";

import GmailIntegration from "../../integrations/gmail.integration";
// import SlackIntegration from "../integrations/slack.integration";
import GoogleSheetsIntegration from "../../integrations/googleSheets.integration";
import prisma from "../../database/prismaClient";
// import WebhookIntegration from "../integrations/webhook.integration";
// import SendGridIntegration from "../integrations/sendgrid.integration";

export interface WorkflowRecord {
  id: string;
  name: string;
  description?: string | null;
  // in DB it's Json; in old SQLite it was stringified
  steps: any; // will be parsed to WorkflowStep[]
  [key: string]: any;
}

export interface WorkflowExecutionResult {
  status: "completed" | "failed";
  results?: any[];
  failedStep?: number;
  error?: string;
  missingServices?: string[];
  message?: string;
}

export class WorkflowEngine {
  constructor() { }

  async getWorkflows() {
    return prisma.workflow.findMany({
      orderBy: { createdAt: "desc" },
      include: { executions: true }
    });
  }

  async createWorkflow(data: {
    name: string;
    description?: string;
    prompt?: string;
    steps: any;
    config?: any;
  }) {
    return prisma.workflow.create({
      data: {
        name: data.name,
        description: data.description,
        prompt: data.prompt,
        steps: data.steps,
        config: data.config,
        status: "active",
      },
    });
  }

  async getWorkflowById(id: string) {
    return prisma.workflow.findUnique({
      where: { id },
      include: { executions: true },
    });
  }

  async deleteWorkflow(id: string) {
    return prisma.workflow.delete({
      where: { id },
    });
  }

  async executeWorkflow(
    workflow: WorkflowRecord,
    _executionId: string,
    userId: string = "default_user"
  ): Promise<WorkflowExecutionResult> {
    console.log(`\n${"=".repeat(60)}`);
    console.log(`▶️  EXECUTING: ${workflow.name}`);
    console.log(`${"=".repeat(60)}`);

    const steps: WorkflowStep[] =
      typeof workflow.steps === "string"
        ? JSON.parse(workflow.steps)
        : (workflow.steps as WorkflowStep[]);

    const results: any[] = [];

    // 1) Check required services
    const requiredServices = serviceManager.getRequiredServices(steps);
    const missingServices: string[] = [];

    for (const serviceName of requiredServices) {
      const connected = await serviceManager.isServiceConnected(
        userId,
        serviceName
      );
      if (!connected) {
        missingServices.push(serviceName);
      }
    }

    if (missingServices.length > 0) {
      return {
        status: "failed",
        error: "Missing service connections",
        missingServices,
        message: `Please connect these services first: ${missingServices.join(
          ", "
        )}`,
      };
    }

    // 2) Execute each step sequentially
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      console.log(`\n📍 Step ${i + 1}/${steps.length}: ${step.action}`);
      console.log(`   Service: ${step.service}`);

      await this.delay(1000);

      const result = await this.executeStepWithIntegration(step, userId, workflow);
      results.push(result);

      if (result.success) {
        console.log(`   ✅ Success`);
      } else {
        console.log(`   ❌ Failed: ${result.error}`);

        return {
          status: "failed",
          results,
          failedStep: i + 1,
          error: result.error,
        };
      }
    }

    console.log(`\n${"=".repeat(60)}`);
    console.log(`✅ WORKFLOW COMPLETED`);
    console.log(`${"=".repeat(60)}\n`);

    return {
      status: "completed",
      results,
    };
  }

  private async executeStepWithIntegration(
    step: WorkflowStep,
    userId: string,
    workflow?: WorkflowRecord
  ): Promise<{ success: boolean;[key: string]: any }> {
    const serviceName = serviceManager.mapServiceNameToIntegration(step.service);

    if (!serviceName) {
      console.log(`   ⚠️  No integration available for: ${step.service}`);
      return {
        success: true,
        message: `${step.action} (simulated - no integration available)`,
      };
    }

    console.log(`   🔌 Getting credentials for: ${serviceName}`);
    const credentials = await serviceManager.getServiceCredentials(
      userId,
      serviceName
    );

    if (!credentials) {
      console.log(`   ❌ No credentials found for: ${serviceName}`);
      return {
        success: false,
        error: `Service ${serviceName} not connected`,
      };
    }

    console.log(`   ✅ Credentials found for: ${serviceName}`);

    try {
      switch (serviceName) {
        case "gmail":
          return await this.executeGmailStep(step, credentials);
        // case "slack":
        //   return await this.executeSlackStep(step, credentials);
        case "google_sheets":
          return await this.executeSheetsStep(step, credentials, workflow);
        // case "webhook":
        //   return await this.executeWebhookStep(step, credentials);
        // case "sendgrid":
        //   return await this.executeSendGridStep(step, credentials);
        default:
          return {
            success: true,
            message: `${step.action} executed (generic)`,
          };
      }
    } catch (error: any) {
      console.log(`   ❌ Error executing step: ${error.message}`);
      console.error(error);
      return {
        success: false,
        error: error.message || "Unknown error",
      };
    }
  }

  private async executeGmailStep(
    step: WorkflowStep,
    credentials: any
  ): Promise<{ success: boolean;[key: string]: any }> {
    const gmail = new GmailIntegration(credentials);

    const actionLower = step.action.toLowerCase();
    const params = step.params || {};

    console.log(`   📧 Gmail Action: ${step.action}`);
    console.log(`   📋 Params:`, params);

    // Send Email
    if (actionLower.includes("send") || actionLower === "send_email") {
      const to = params.to || "recipient@example.com";
      const subject = params.subject || "Automated Email";
      const body = params.body || "This email was sent by automation";
      const from = params.from;

      return gmail.sendEmail(to, subject, body, from);
    }

    // Read Emails
    if (actionLower.includes("read") || actionLower === "read_emails") {
      const maxResults = params.maxResults || 10;
      const query = params.query;
      const labelIds = params.labelIds;

      return gmail.readEmails(maxResults, query, labelIds);
    }

    // Search Emails
    if (actionLower.includes("search") || actionLower === "search_emails") {
      const query = params.query || "";
      const maxResults = params.maxResults || 10;

      return gmail.searchEmails(query, maxResults);
    }

    // Check/Trigger (legacy)
    if (actionLower.includes("check") || actionLower.includes("trigger")) {
      return gmail.checkNewEmails();
    }

    return {
      success: true,
      message: `Gmail action '${step.action}' completed (no specific handler)`
    };
  }

  // private async executeSlackStep(
  //   step: WorkflowStep,
  //   credentials: any
  // ): Promise<{ success: boolean; [key: string]: any }> {
  //   const slack = new SlackIntegration(credentials);
  //   return slack.sendMessage(`🤖 Automation triggered: ${step.action}`);
  // }

  private async executeSheetsStep(
    step: WorkflowStep,
    credentials: any,
    workflow?: WorkflowRecord
  ): Promise<{ success: boolean;[key: string]: any }> {
    const sheets = new GoogleSheetsIntegration(credentials);

    // Get params (new structure) or fallback to step-level properties
    const params = step.params || {};

    // Get spreadsheet ID from params, workflow config, or credentials
    const spreadsheetId =
      params.spreadsheetId ||
      (workflow?.config as any)?.spreadsheetId ||
      credentials.spreadsheet_id ||
      "your-sheet-id";

    const range = params.range || "Sheet1!A:Z";

    console.log(`   📊 Spreadsheet ID: ${spreadsheetId}`);
    console.log(`   📝 Action: ${step.action}`);
    console.log(`   📋 Params:`, params);

    const actionLower = step.action.toLowerCase();
    const promptLower = (workflow?.prompt || '').toLowerCase();

    // PRIORITY 1: Check if params.values exists (new structure)
    if (params.values && Array.isArray(params.values) && params.values.length > 0) {
      console.log(`   📝 Writing values from params (${params.values.length} rows)`);

      // params.values should be 2D array: [["row1col1", "row1col2"], ["row2col1", "row2col2"]]
      // If it's a 1D array, convert it
      const values2D = Array.isArray(params.values[0])
        ? params.values
        : [params.values]; // Wrap in array to make it 2D

      const result = await sheets.appendRow(spreadsheetId, range, values2D[0]);

      if (result.success) {
        return {
          ...result,
          message: `Successfully wrote data to spreadsheet`,
          rowsWritten: values2D.length
        };
      } else {
        return {
          success: false,
          error: `Failed to write values: ${JSON.stringify(result.error)}`
        };
      }
    }

    // PRIORITY 2: Check if step.values exists (backward compatible)
    if (step.values && Array.isArray(step.values) && step.values.length > 0) {
      console.log(`   📝 Writing values from step.values (${step.values.length} items):`, step.values);

      const result = await sheets.appendRow(
        spreadsheetId,
        range,
        step.values
      );

      if (result.success) {
        return {
          ...result,
          message: `Successfully wrote ${step.values.length} values to spreadsheet`,
          values: step.values
        };
      } else {
        return {
          success: false,
          error: `Failed to write values: ${JSON.stringify(result.error)}`,
          values: step.values
        };
      }
    }

    // PRIORITY 3: Detect if we need to write a sequence of numbers
    const isCountingWorkflow =
      actionLower.includes('count') ||
      actionLower.includes('number') ||
      actionLower.includes('loop') ||
      promptLower.includes('count') ||
      promptLower.includes('1 to 10') ||
      promptLower.includes('1-10');

    if (isCountingWorkflow) {
      console.log(`   🔢 Detected counting workflow`);

      // Extract the range from the prompt or use default 1-10
      let start = 1;
      let end = 10;

      // Try to extract numbers from prompt like "1 to 10" or "1-10" or "5 to 20"
      const rangeMatch = promptLower.match(/(\d+)\s*(?:to|-)\s*(\d+)/);
      if (rangeMatch) {
        start = parseInt(rangeMatch[1]);
        end = parseInt(rangeMatch[2]);
        console.log(`   📍 Extracted range: ${start} to ${end}`);
      }

      // Write each number as a separate row
      const results = [];
      for (let num = start; num <= end; num++) {
        console.log(`   ✍️  Writing number: ${num}`);
        const result = await sheets.appendRow(
          spreadsheetId,
          range, // Use the determined range
          [num]
        );
        results.push(result);

        if (!result.success) {
          return {
            success: false,
            error: `Failed to write number ${num}: ${JSON.stringify(result.error)}`,
            partialResults: results
          };
        }

        // Small delay to avoid rate limiting
        await this.delay(100);
      }

      return {
        success: true,
        message: `Successfully wrote numbers ${start} to ${end}`,
        rowsWritten: end - start + 1,
        results
      };
    }

    // PRIORITY 4: Default behavior - write step metadata (fallback)
    console.log(`   ⚠️  No specific data found, writing step metadata as fallback`);
    const result = await sheets.appendRow(
      spreadsheetId,
      "Sheet1!A:D", // Default range for metadata
      [step.action, step.service, new Date().toISOString()]
    );

    if (!result.success) {
      return {
        success: false,
        error: `Failed to write metadata: ${JSON.stringify(result.error)}`
      };
    }

    return result;
  }

  // private async executeWebhookStep(
  //   step: WorkflowStep,
  //   credentials: any
  // ): Promise<{ success: boolean; [key: string]: any }> {
  //   const webhook = new WebhookIntegration(credentials);

  //   return webhook.sendWebhook({
  //     event: "workflow_triggered",
  //     step: step.action,
  //     timestamp: new Date().toISOString(),
  //   });
  // }

  // private async executeSendGridStep(
  //   step: WorkflowStep,
  //   credentials: any
  // ): Promise<{ success: boolean; [key: string]: any }> {
  //   const sendgrid = new SendGridIntegration(credentials);

  //   return sendgrid.sendEmail(
  //     "recipient@example.com",
  //     "sender@example.com",
  //     "Automated Email",
  //     "<h1>This is automated</h1>",
  //     "This is automated"
  //   );
  // }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default new WorkflowEngine();
