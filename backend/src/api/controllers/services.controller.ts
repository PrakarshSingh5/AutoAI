import { Request, Response } from "express";

import serviceManager from "../services/servicesManager.service";

export const getAvailableServices = async (_req: Request, res: Response) => {
  const data = await serviceManager.getAvailableServices();
  res.json(data);
};

export const getConnectedServices = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const data = await serviceManager.getUserServices(userId);

  const sanitized = data.map((s) => ({
    id: s.id,
    service_name: s.service_name,
    status: s.status,
    connected_at: s.connected_at,
  }));

  res.json(sanitized);
};

export const connectService = async (req: Request, res: Response) => {
  const { serviceName, credentials, config } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const result = await serviceManager.connectService(
    userId,
    serviceName,
    credentials,
    config
  );

  res.json(result);
};

export const disconnectService = async (req: Request, res: Response) => {
  const { serviceName } = req.params;
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  await serviceManager.disconnectService(userId, serviceName);

  res.json({ success: true });
};
