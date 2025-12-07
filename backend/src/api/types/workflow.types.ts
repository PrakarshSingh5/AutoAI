/**
 * Generic Action Types for Workflow System
 * These define all possible actions across different services
 */

export type ActionType =
    | "trigger"      // Starts a workflow (e.g., "when email received")
    | "action"       // Performs an operation (e.g., "send email", "write to sheet")
    | "condition"    // Checks a condition (e.g., "if email contains...")
    | "transform";   // Transforms data (e.g., "extract text", "format date")

export type ServiceType =
    | "gmail"
    | "google_sheets"
    | "slack"
    | "webhook"
    | "sendgrid"
    | "calendar"
    | "drive";

/**
 * Generic Workflow Step
 * Works for any service type
 */
export interface WorkflowStep {
    id?: string;
    action: string;              // Human-readable action description
    service: string;             // Service name (e.g., "Gmail", "Google Sheets")
    type: ActionType;            // Type of action

    // Generic parameters that work across services
    params?: {
        // For Gmail
        to?: string;
        from?: string;
        subject?: string;
        body?: string;
        query?: string;            // For searching emails
        labelIds?: string[];       // For filtering emails

        // For Google Sheets
        spreadsheetId?: string;
        range?: string;            // e.g., "Sheet1!A1:D10"
        values?: any[][];          // 2D array for sheet data

        // For generic data
        data?: any;                // Any additional data

        // For conditions
        condition?: {
            field: string;
            operator: "equals" | "contains" | "greater_than" | "less_than";
            value: any;
        };
    };

    // Simple values array (backward compatible)
    values?: any[];

    // Metadata
    metadata?: {
        [key: string]: any;
    };
}

/**
 * Workflow Definition
 */
export interface Workflow {
    id?: string;
    name: string;
    description?: string;
    prompt?: string;             // Original user prompt
    steps: WorkflowStep[];
    config?: {
        spreadsheetId?: string;    // Default spreadsheet
        [key: string]: any;
    };
    status?: "active" | "paused" | "archived";
    createdAt?: Date;
    updatedAt?: Date;
}

/**
 * Execution Result
 */
export interface StepResult {
    success: boolean;
    stepIndex: number;
    action: string;
    service: string;
    data?: any;
    error?: string;
    timestamp: Date;
}

export interface WorkflowExecutionResult {
    status: "completed" | "failed" | "partial";
    workflowId?: string;
    results: StepResult[];
    failedStep?: number;
    error?: string;
    missingServices?: string[];
    message?: string;
    executionTime?: number;      // in milliseconds
}

/**
 * Service Action Registry
 * Defines what actions each service supports
 */
export interface ServiceAction {
    name: string;                // e.g., "send_email"
    displayName: string;         // e.g., "Send Email"
    service: ServiceType;
    type: ActionType;
    requiredParams: string[];    // Required parameter names
    optionalParams?: string[];   // Optional parameter names
    description: string;
}

/**
 * Action Registry - Define all supported actions
 */
export const ACTION_REGISTRY: ServiceAction[] = [
    // Gmail Actions
    {
        name: "send_email",
        displayName: "Send Email",
        service: "gmail",
        type: "action",
        requiredParams: ["to", "subject", "body"],
        optionalParams: ["from"],
        description: "Send an email via Gmail"
    },
    {
        name: "read_emails",
        displayName: "Read Emails",
        service: "gmail",
        type: "trigger",
        requiredParams: [],
        optionalParams: ["query", "labelIds", "maxResults"],
        description: "Read emails from Gmail inbox"
    },
    {
        name: "search_emails",
        displayName: "Search Emails",
        service: "gmail",
        type: "action",
        requiredParams: ["query"],
        optionalParams: ["maxResults"],
        description: "Search for emails matching a query"
    },

    // Google Sheets Actions
    {
        name: "append_row",
        displayName: "Append Row",
        service: "google_sheets",
        type: "action",
        requiredParams: ["spreadsheetId", "values"],
        optionalParams: ["range"],
        description: "Append a row to a Google Sheet"
    },
    {
        name: "read_sheet",
        displayName: "Read Sheet",
        service: "google_sheets",
        type: "trigger",
        requiredParams: ["spreadsheetId", "range"],
        optionalParams: [],
        description: "Read data from a Google Sheet"
    },
    {
        name: "update_cells",
        displayName: "Update Cells",
        service: "google_sheets",
        type: "action",
        requiredParams: ["spreadsheetId", "range", "values"],
        optionalParams: [],
        description: "Update specific cells in a Google Sheet"
    },
    {
        name: "clear_range",
        displayName: "Clear Range",
        service: "google_sheets",
        type: "action",
        requiredParams: ["spreadsheetId", "range"],
        optionalParams: [],
        description: "Clear a range of cells in a Google Sheet"
    }
];

/**
 * Helper function to find action definition
 */
export function findAction(actionName: string, service: ServiceType): ServiceAction | undefined {
    return ACTION_REGISTRY.find(
        a => a.name === actionName && a.service === service
    );
}

/**
 * Helper function to get all actions for a service
 */
export function getServiceActions(service: ServiceType): ServiceAction[] {
    return ACTION_REGISTRY.filter(a => a.service === service);
}
