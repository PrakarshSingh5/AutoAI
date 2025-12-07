import { Request, Response } from "express";
import AIService from "../services/ai.service";
import WorkflowEngine from "../core/workflowEngine";
import serviceManager from "../services/servicesManager.service";

const aiService = new AIService(process.env.GEMINI_API_KEY || "");

export const getWorkflows = async (_req: Request, res: Response) => {
  const workflows = await WorkflowEngine.getWorkflows();
  res.json(workflows);
};

export const createWorkflow = async (req: Request, res: Response) => {
  const { prompt, config } = req.body;

  if (!prompt) {
    res.status(400).json({ error: "Prompt is required" });
    return;
  }

  // Parse the workflow using AI
  const parsed = await aiService.parseWorkflow(prompt);

  // Save to database
  const workflow = await WorkflowEngine.createWorkflow({
    name: parsed.name,
    description: parsed.description,
    prompt,
    steps: parsed.steps,
    config: config || {}, // Store spreadsheet ID and other config
  });

  res.json(workflow);
};

export const parseWorkflow = async (req: Request, res: Response) => {
  const { prompt } = req.body;
  const parsed = await aiService.parseWorkflow(prompt);
  res.json(parsed);
};

export const checkRequirements = async (req: Request, res: Response) => {
  const { steps } = req.body;

  const required = serviceManager.getRequiredServices(steps);

  const status = await Promise.all(
    required.map(async (serviceName) => ({
      serviceName,
      connected: await serviceManager.isServiceConnected(
        "default_user",
        serviceName
      ),
    }))
  );

  res.json({
    required: status,
    allConnected: status.every((s) => s.connected),
  });
};

export const executeWorkflow = async (req: Request, res: Response) => {
  const { workflowId } = req.params;
  const userId = req.user?.id || "default_user";

  // Fetch the workflow from database
  const workflow = await WorkflowEngine.getWorkflowById(workflowId);

  if (!workflow) {
    res.status(404).json({ error: "Workflow not found" });
    return;
  }

  const result = await WorkflowEngine.executeWorkflow(
    workflow,
    `exec_${Date.now()}`,
    userId
  );

  res.json(result);
};

export const deleteWorkflow = async (req: Request, res: Response) => {
  const { workflowId } = req.params;

  await WorkflowEngine.deleteWorkflow(workflowId);

  res.json({ success: true });
};
